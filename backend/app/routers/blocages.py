from datetime import datetime, timezone
from typing import Optional
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session, joinedload

from app.audit import log_audit
from app.auth import get_current_user
from app.database import get_db
from app.models import Acteur, Blocage, Tache, User
from app.schemas import BlocageCreate, BlocageOut, BlocageResolveRequest, BlocageUpdate
from app.services import serialize_blocage

router = APIRouter(prefix="/api/blocages", tags=["Blocages"])


def _load_blocage(db: Session, blocage_id: int) -> Optional[Blocage]:
    return (
        db.query(Blocage)
        .options(
            joinedload(Blocage.tache).joinedload(Tache.projet),
            joinedload(Blocage.signale_par),
            joinedload(Blocage.acteur_attendu),
        )
        .filter(Blocage.id == blocage_id)
        .first()
    )


@router.get("", response_model=list[BlocageOut])
def list_blocages(
    statut: Optional[str] = None,
    acteur_attendu_id: Optional[int] = None,
    priorite: Optional[str] = None,
    tache_id: Optional[int] = None,
    ancien_uniquement: Optional[bool] = None,
    q: Optional[str] = None,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    query = db.query(Blocage).options(
        joinedload(Blocage.tache).joinedload(Tache.projet),
        joinedload(Blocage.signale_par),
        joinedload(Blocage.acteur_attendu),
    )
    if statut:
        query = query.filter(Blocage.statut == statut)
    if acteur_attendu_id is not None:
        query = query.filter(Blocage.acteur_attendu_id == acteur_attendu_id)
    if priorite:
        query = query.filter(Blocage.priorite == priorite)
    if tache_id is not None:
        query = query.filter(Blocage.tache_id == tache_id)
    if q:
        like = f"%{q.strip()}%"
        query = query.filter(
            (Blocage.description.ilike(like)) | (Blocage.action_attendue.ilike(like))
        )

    blocages = query.order_by(Blocage.date_ouverture.desc()).all()
    items = [serialize_blocage(b) for b in blocages]
    if ancien_uniquement is True:
        items = [b for b in items if b.est_ancien]
    return items


@router.post("", response_model=BlocageOut, status_code=status.HTTP_201_CREATED)
def create_blocage(
    payload: BlocageCreate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """Tout acteur peut signaler un blocage en désignant l'acteur attendu."""
    tache = db.query(Tache).filter(Tache.id == payload.tache_id).first()
    if not tache:
        raise HTTPException(status_code=404, detail="Tâche concernée introuvable.")

    acteur_attendu = db.query(Acteur).filter(Acteur.id == payload.acteur_attendu_id).first()
    if not acteur_attendu:
        raise HTTPException(status_code=404, detail="Acteur attendu introuvable.")

    signale_par_id = payload.signale_par_id or current_user.actor_id
    blocage = Blocage(
        description=payload.description,
        tache_id=payload.tache_id,
        signale_par_id=signale_par_id,
        acteur_attendu_id=payload.acteur_attendu_id,
        action_attendue=payload.action_attendue,
        priorite=payload.priorite,
        statut="Ouvert",
    )
    db.add(blocage)
    db.flush()

    log_audit(
        db,
        user=current_user,
        action="CREATE",
        entity_type="Blocage",
        entity_id=blocage.id,
        entity_label=f"Blocage #{blocage.id} – {tache.titre}",
        details=f"Signalement d'un blocage ({blocage.priorite}) ; acteur attendu : {acteur_attendu.nom}.",
    )
    db.commit()
    return serialize_blocage(_load_blocage(db, blocage.id))


@router.put("/{blocage_id}", response_model=BlocageOut)
def update_blocage(
    blocage_id: int,
    payload: BlocageUpdate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    blocage = _load_blocage(db, blocage_id)
    if not blocage:
        raise HTTPException(status_code=404, detail="Blocage introuvable.")

    for field, value in payload.model_dump(exclude_unset=True).items():
        setattr(blocage, field, value)

    log_audit(
        db,
        user=current_user,
        action="UPDATE",
        entity_type="Blocage",
        entity_id=blocage.id,
        entity_label=f"Blocage #{blocage.id}",
        details="Mise à jour des informations du blocage.",
    )
    db.commit()
    return serialize_blocage(_load_blocage(db, blocage.id))


@router.post("/{blocage_id}/resoudre", response_model=BlocageOut)
def resolve_blocage(
    blocage_id: int,
    payload: BlocageResolveRequest = BlocageResolveRequest(),
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """Résout un blocage (autorisé pour le coordinateur ou l'acteur attendu)."""
    blocage = _load_blocage(db, blocage_id)
    if not blocage:
        raise HTTPException(status_code=404, detail="Blocage introuvable.")

    if blocage.statut == "Résolu":
        raise HTTPException(status_code=400, detail="Ce blocage est déjà résolu.")

    is_expected_actor = (
        (current_user.actor_id is not None and current_user.actor_id == blocage.acteur_attendu_id)
        or (blocage.acteur_attendu and current_user.role == blocage.acteur_attendu.type)
    )
    if current_user.role != "coordinateur" and not is_expected_actor:
        raise HTTPException(
            status_code=403,
            detail="Seul l'acteur attendu ou le coordinateur peut clôturer ce blocage.",
        )

    blocage.statut = "Résolu"
    blocage.date_resolution = datetime.now(timezone.utc)
    if payload.commentaire_resolution:
        blocage.commentaire_resolution = payload.commentaire_resolution

    serialized = serialize_blocage(blocage)
    log_audit(
        db,
        user=current_user,
        action="RESOLVE",
        entity_type="Blocage",
        entity_id=blocage.id,
        entity_label=f"Blocage #{blocage.id} – {serialized.tache_titre}",
        details=f"Blocage résolu en {serialized.delai_jours} jours. {payload.commentaire_resolution or ''}".strip(),
    )
    db.commit()
    return serialize_blocage(_load_blocage(db, blocage.id))
