from datetime import date, datetime, timezone
from typing import Optional
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session, joinedload

from app.audit import log_audit
from app.auth import get_current_user, require_roles
from app.database import get_db
from app.models import Acteur, Blocage, Projet, Tache, User
from app.schemas import TacheArbitrageRequest, TacheCreate, TacheOut, TacheUpdate
from app.services import serialize_tache

router = APIRouter(prefix="/api/taches", tags=["Tâches"])


def _load_tache(db: Session, tache_id: int) -> Optional[Tache]:
    return (
        db.query(Tache)
        .options(
            joinedload(Tache.projet),
            joinedload(Tache.responsable),
            joinedload(Tache.valideur),
            joinedload(Tache.blocages),
        )
        .filter(Tache.id == tache_id)
        .first()
    )


@router.get("", response_model=list[TacheOut])
def list_taches(
    projet_id: Optional[int] = None,
    responsable_id: Optional[int] = None,
    statut: Optional[str] = None,
    sans_responsable: Optional[bool] = None,
    en_retard: Optional[bool] = None,
    est_ambigue: Optional[bool] = None,
    est_jalon: Optional[bool] = None,
    echeance_avant: Optional[date] = None,
    q: Optional[str] = None,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    query = db.query(Tache).options(
        joinedload(Tache.projet),
        joinedload(Tache.responsable),
        joinedload(Tache.valideur),
        joinedload(Tache.blocages),
    )

    if projet_id is not None:
        query = query.filter(Tache.projet_id == projet_id)
    if responsable_id is not None:
        query = query.filter(Tache.responsable_id == responsable_id)
    if statut:
        query = query.filter(Tache.statut == statut)
    if sans_responsable is True:
        query = query.filter(Tache.responsable_id.is_(None))
    if est_ambigue is True:
        query = query.filter(Tache.est_ambigue.is_(True))
    if est_jalon is True:
        query = query.filter(Tache.est_jalon.is_(True))
    if echeance_avant is not None:
        query = query.filter(Tache.echeance <= echeance_avant)
    if q:
        like = f"%{q.strip()}%"
        query = query.filter((Tache.titre.ilike(like)) | (Tache.description.ilike(like)))

    taches = query.order_by(Tache.echeance.asc()).all()
    items = [serialize_tache(t) for t in taches]

    if en_retard is True:
        items = [t for t in items if t.est_en_retard]
    return items


@router.post("", response_model=TacheOut, status_code=status.HTTP_201_CREATED)
def create_tache(
    payload: TacheCreate,
    current_user: User = Depends(require_roles(["coordinateur"])),
    db: Session = Depends(get_db),
):
    projet = db.query(Projet).filter(Projet.id == payload.projet_id).first()
    if not projet:
        raise HTTPException(status_code=404, detail="Projet associé introuvable.")

    if payload.responsable_id is not None:
        if not db.query(Acteur).filter(Acteur.id == payload.responsable_id).first():
            raise HTTPException(status_code=404, detail="Acteur responsable introuvable.")
    if payload.valideur_id is not None:
        if not db.query(Acteur).filter(Acteur.id == payload.valideur_id).first():
            raise HTTPException(status_code=404, detail="Acteur valideur introuvable.")

    tache = Tache(**payload.model_dump())
    if tache.statut == "Terminée":
        tache.date_completion = date.today()
    db.add(tache)
    db.flush()

    log_audit(
        db,
        user=current_user,
        action="CREATE",
        entity_type="Tâche",
        entity_id=tache.id,
        entity_label=tache.titre,
        details=f"Création de la tâche « {tache.titre} » (échéance {tache.echeance}, responsable_id={tache.responsable_id}).",
    )
    db.commit()
    return serialize_tache(_load_tache(db, tache.id))


@router.get("/{tache_id}", response_model=TacheOut)
def get_tache(
    tache_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    tache = _load_tache(db, tache_id)
    if not tache:
        raise HTTPException(status_code=404, detail="Tâche introuvable.")
    return serialize_tache(tache)


@router.put("/{tache_id}", response_model=TacheOut)
def update_tache(
    tache_id: int,
    payload: TacheUpdate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    tache = _load_tache(db, tache_id)
    if not tache:
        raise HTTPException(status_code=404, detail="Tâche introuvable.")

    updates = payload.model_dump(exclude_unset=True)
    # Les acteurs non coordinateurs ne peuvent mettre à jour que le statut (cas d'usage « Mettre à jour une tâche »)
    if current_user.role != "coordinateur":
        restricted_fields = set(updates.keys()) - {"statut"}
        if restricted_fields:
            raise HTTPException(
                status_code=403,
                detail="Seul le coordinateur peut réaffecter les responsables, valideurs ou échéances. Vous pouvez mettre à jour le statut.",
            )

    old_statut = tache.statut
    for field, value in updates.items():
        setattr(tache, field, value)

    if "statut" in updates:
        if tache.statut == "Terminée":
            tache.date_completion = tache.date_completion or date.today()
        else:
            tache.date_completion = None

    # Si un responsable unique est assigné explicitement sans est_ambigue=True, on peut garder trace
    log_audit(
        db,
        user=current_user,
        action="UPDATE",
        entity_type="Tâche",
        entity_id=tache.id,
        entity_label=tache.titre,
        details=f"Mise à jour de la tâche « {tache.titre} » (statut: {old_statut} -> {tache.statut}, responsable_id={tache.responsable_id}).",
    )
    db.commit()
    return serialize_tache(_load_tache(db, tache.id))


@router.post("/{tache_id}/arbitrer", response_model=TacheOut)
def arbitrer_tache_ambigue(
    tache_id: int,
    payload: TacheArbitrageRequest,
    current_user: User = Depends(require_roles(["coordinateur"])),
    db: Session = Depends(get_db),
):
    """
    Arbitrage par le coordinateur (Scénario 1) :
    Désigne un responsable unique, lève le drapeau d'ambiguïté et résout les blocages d'ambiguïté ouverts si applicable.
    """
    tache = _load_tache(db, tache_id)
    if not tache:
        raise HTTPException(status_code=404, detail="Tâche introuvable.")

    responsable = db.query(Acteur).filter(Acteur.id == payload.responsable_id).first()
    if not responsable:
        raise HTTPException(status_code=404, detail="Acteur responsable introuvable.")

    tache.responsable_id = responsable.id
    if payload.valideur_id is not None:
        tache.valideur_id = payload.valideur_id
    tache.est_ambigue = False
    tache.acteurs_en_conflit = None
    tache.note_ambiguite = payload.note_arbitrage or f"Arbitré par le coordinateur : responsable unique = {responsable.nom}."

    # Résoudre automatiquement les blocages ouverts liés à l'ambiguïté sur cette tâche
    now = datetime.now(timezone.utc)
    for blocage in tache.blocages:
        if blocage.statut == "Ouvert":
            blocage.statut = "Résolu"
            blocage.date_resolution = now
            blocage.commentaire_resolution = (
                payload.note_arbitrage
                or f"Responsabilité unique attribuée à {responsable.nom} suite à arbitrage du coordinateur."
            )

    log_audit(
        db,
        user=current_user,
        action="ASSIGN",
        entity_type="Tâche",
        entity_id=tache.id,
        entity_label=tache.titre,
        details=f"Arbitrage du coordinateur : responsable unique désigné -> {responsable.nom}. Ambiguïté levée.",
    )
    db.commit()
    return serialize_tache(_load_tache(db, tache.id))


@router.delete("/{tache_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_tache(
    tache_id: int,
    current_user: User = Depends(require_roles(["coordinateur"])),
    db: Session = Depends(get_db),
):
    tache = db.query(Tache).filter(Tache.id == tache_id).first()
    if not tache:
        raise HTTPException(status_code=404, detail="Tâche introuvable.")

    titre = tache.titre
    db.delete(tache)
    log_audit(
        db,
        user=current_user,
        action="DELETE",
        entity_type="Tâche",
        entity_id=tache_id,
        entity_label=titre,
        details=f"Suppression de la tâche « {titre} ».",
    )
    db.commit()
    return None
