from typing import Optional
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session, joinedload

from app.audit import log_audit
from app.auth import get_current_user, require_roles
from app.database import get_db
from app.models import Acteur, Blocage, Decision, Projet, Tache, User
from app.schemas import ProjetCreate, ProjetOut, ProjetUpdate
from app.services import (
    serialize_blocage,
    serialize_decision,
    serialize_projet,
    serialize_tache,
)

router = APIRouter(prefix="/api/projets", tags=["Projets"])


@router.get("")
def list_projets(
    q: Optional[str] = None,
    statut: Optional[str] = None,
    sort_by: str = "date_debut",
    sort_dir: str = "desc",
    page: int = 1,
    page_size: int = 12,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    query = db.query(Projet).options(
        joinedload(Projet.acteurs),
        joinedload(Projet.taches).joinedload(Tache.blocages),
    )

    if q:
        like = f"%{q.strip()}%"
        query = query.filter(
            (Projet.nom.ilike(like))
            | (Projet.ecole.ilike(like))
            | (Projet.commune_nom.ilike(like))
            | (Projet.description.ilike(like))
        )
    if statut:
        query = query.filter(Projet.statut == statut)

    projets = query.all()
    items = [serialize_projet(p) for p in projets]

    reverse = sort_dir.lower() == "desc"
    if sort_by == "nom":
        items.sort(key=lambda x: x.nom.lower(), reverse=reverse)
    elif sort_by == "avancement":
        items.sort(key=lambda x: x.avancement_pct, reverse=reverse)
    elif sort_by == "date_fin":
        items.sort(key=lambda x: x.date_fin, reverse=reverse)
    else:
        items.sort(key=lambda x: x.date_debut, reverse=reverse)

    total = len(items)
    start = max(0, (page - 1) * page_size)
    end = start + page_size
    return {
        "items": items[start:end],
        "total": total,
        "page": page,
        "page_size": page_size,
    }


@router.post("", response_model=ProjetOut, status_code=status.HTTP_201_CREATED)
def create_projet(
    payload: ProjetCreate,
    current_user: User = Depends(require_roles(["coordinateur"])),
    db: Session = Depends(get_db),
):
    if payload.date_fin < payload.date_debut:
        raise HTTPException(
            status_code=400,
            detail="La date de fin doit être postérieure ou égale à la date de début.",
        )

    data = payload.model_dump(exclude={"acteur_ids"})
    projet = Projet(**data)
    if payload.acteur_ids:
        acteurs = db.query(Acteur).filter(Acteur.id.in_(payload.acteur_ids)).all()
        projet.acteurs = acteurs

    db.add(projet)
    db.flush()

    log_audit(
        db,
        user=current_user,
        action="CREATE",
        entity_type="Projet",
        entity_id=projet.id,
        entity_label=projet.nom,
        details=f"Création du projet « {projet.nom} » ({projet.statut}).",
    )
    db.commit()
    db.refresh(projet)
    return serialize_projet(projet)


@router.get("/{projet_id}")
def get_projet_detail(
    projet_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    projet = (
        db.query(Projet)
        .options(
            joinedload(Projet.acteurs),
            joinedload(Projet.taches).joinedload(Tache.responsable),
            joinedload(Projet.taches).joinedload(Tache.valideur),
            joinedload(Projet.taches).joinedload(Tache.blocages).joinedload(Blocage.acteur_attendu),
            joinedload(Projet.taches).joinedload(Tache.blocages).joinedload(Blocage.signale_par),
            joinedload(Projet.decisions).joinedload(Decision.emetteur),
            joinedload(Projet.decisions).joinedload(Decision.destinataire),
        )
        .filter(Projet.id == projet_id)
        .first()
    )
    if not projet:
        raise HTTPException(status_code=404, detail="Projet introuvable.")

    taches_dto = [serialize_tache(t) for t in sorted(projet.taches, key=lambda x: x.echeance)]
    blocages_dto = [
        serialize_blocage(b)
        for t in projet.taches
        for b in t.blocages
    ]
    decisions_dto = [
        serialize_decision(d)
        for d in sorted(projet.decisions, key=lambda x: x.date_emission, reverse=True)
    ]

    return {
        "projet": serialize_projet(projet),
        "taches": taches_dto,
        "blocages": blocages_dto,
        "decisions": decisions_dto,
    }


@router.put("/{projet_id}", response_model=ProjetOut)
def update_projet(
    projet_id: int,
    payload: ProjetUpdate,
    current_user: User = Depends(require_roles(["coordinateur"])),
    db: Session = Depends(get_db),
):
    projet = (
        db.query(Projet)
        .options(joinedload(Projet.acteurs), joinedload(Projet.taches).joinedload(Tache.blocages))
        .filter(Projet.id == projet_id)
        .first()
    )
    if not projet:
        raise HTTPException(status_code=404, detail="Projet introuvable.")

    updates = payload.model_dump(exclude_unset=True, exclude={"acteur_ids"})
    for field, value in updates.items():
        setattr(projet, field, value)

    if projet.date_fin < projet.date_debut:
        raise HTTPException(
            status_code=400,
            detail="La date de fin doit être postérieure ou égale à la date de début.",
        )

    if payload.acteur_ids is not None:
        projet.acteurs = db.query(Acteur).filter(Acteur.id.in_(payload.acteur_ids)).all()

    log_audit(
        db,
        user=current_user,
        action="UPDATE",
        entity_type="Projet",
        entity_id=projet.id,
        entity_label=projet.nom,
        details=f"Modification du projet « {projet.nom} » (statut : {projet.statut}).",
    )
    db.commit()
    db.refresh(projet)
    return serialize_projet(projet)


@router.delete("/{projet_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_projet(
    projet_id: int,
    current_user: User = Depends(require_roles(["coordinateur"])),
    db: Session = Depends(get_db),
):
    projet = db.query(Projet).filter(Projet.id == projet_id).first()
    if not projet:
        raise HTTPException(status_code=404, detail="Projet introuvable.")

    nom = projet.nom
    db.delete(projet)
    log_audit(
        db,
        user=current_user,
        action="DELETE",
        entity_type="Projet",
        entity_id=projet_id,
        entity_label=nom,
        details=f"Suppression du projet « {nom} ».",
    )
    db.commit()
    return None
