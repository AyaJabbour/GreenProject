from typing import Optional
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session, joinedload

from app.audit import log_audit
from app.auth import get_current_user, require_roles
from app.database import get_db
from app.models import Acteur, Blocage, Tache, User
from app.schemas import ActeurCreate, ActeurOut, ActeurUpdate
from app.services import serialize_acteur, serialize_blocage, serialize_tache

router = APIRouter(prefix="/api/acteurs", tags=["Acteurs (Parties prenantes)"])


@router.get("", response_model=list[ActeurOut])
def list_acteurs(
    type_acteur: Optional[str] = None,
    q: Optional[str] = None,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    query = db.query(Acteur).options(
        joinedload(Acteur.taches_responsable),
        joinedload(Acteur.blocages_attendus),
    )
    if type_acteur:
        query = query.filter(Acteur.type == type_acteur)
    if q:
        like = f"%{q.strip()}%"
        query = query.filter(
            (Acteur.nom.ilike(like))
            | (Acteur.organisation.ilike(like))
            | (Acteur.contact.ilike(like))
        )
    acteurs = query.order_by(Acteur.id).all()
    return [serialize_acteur(a) for a in acteurs]


@router.post("", response_model=ActeurOut, status_code=status.HTTP_201_CREATED)
def create_acteur(
    payload: ActeurCreate,
    current_user: User = Depends(require_roles(["coordinateur", "financeur"])),
    db: Session = Depends(get_db),
):
    acteur = Acteur(**payload.model_dump())
    db.add(acteur)
    db.flush()

    log_audit(
        db,
        user=current_user,
        action="CREATE",
        entity_type="Acteur",
        entity_id=acteur.id,
        entity_label=acteur.nom,
        details=f"Ajout de l'acteur {acteur.nom} ({acteur.type} - {acteur.organisation}).",
    )
    db.commit()
    db.refresh(acteur)
    return serialize_acteur(acteur)


@router.get("/{acteur_id}")
def get_acteur_detail(
    acteur_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    acteur = (
        db.query(Acteur)
        .options(
            joinedload(Acteur.taches_responsable).joinedload(Tache.projet),
            joinedload(Acteur.taches_responsable).joinedload(Tache.blocages),
            joinedload(Acteur.taches_responsable).joinedload(Tache.valideur),
            joinedload(Acteur.blocages_attendus).joinedload(Blocage.tache).joinedload(Tache.projet),
            joinedload(Acteur.blocages_attendus).joinedload(Blocage.signale_par),
        )
        .filter(Acteur.id == acteur_id)
        .first()
    )
    if not acteur:
        raise HTTPException(status_code=404, detail="Acteur introuvable.")

    return {
        "acteur": serialize_acteur(acteur),
        "taches": [serialize_tache(t) for t in acteur.taches_responsable],
        "blocages": [serialize_blocage(b) for b in acteur.blocages_attendus],
    }


@router.put("/{acteur_id}", response_model=ActeurOut)
def update_acteur(
    acteur_id: int,
    payload: ActeurUpdate,
    current_user: User = Depends(require_roles(["coordinateur", "financeur"])),
    db: Session = Depends(get_db),
):
    acteur = (
        db.query(Acteur)
        .options(
            joinedload(Acteur.taches_responsable),
            joinedload(Acteur.blocages_attendus),
        )
        .filter(Acteur.id == acteur_id)
        .first()
    )
    if not acteur:
        raise HTTPException(status_code=404, detail="Acteur introuvable.")

    for field, value in payload.model_dump(exclude_unset=True).items():
        setattr(acteur, field, value)

    log_audit(
        db,
        user=current_user,
        action="UPDATE",
        entity_type="Acteur",
        entity_id=acteur.id,
        entity_label=acteur.nom,
        details=f"Mise à jour des informations de l'acteur {acteur.nom}.",
    )
    db.commit()
    db.refresh(acteur)
    return serialize_acteur(acteur)
