from datetime import datetime, timezone
from typing import Optional
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session, joinedload

from app.audit import log_audit
from app.auth import get_current_user
from app.database import get_db
from app.models import Acteur, Decision, Projet, Tache, User
from app.schemas import DecisionCreate, DecisionOut, DecisionUpdate
from app.services import serialize_decision

router = APIRouter(prefix="/api/decisions", tags=["Décisions"])


def _load_decision(db: Session, decision_id: int) -> Optional[Decision]:
    return (
        db.query(Decision)
        .options(
            joinedload(Decision.projet),
            joinedload(Decision.tache),
            joinedload(Decision.emetteur),
            joinedload(Decision.destinataire),
        )
        .filter(Decision.id == decision_id)
        .first()
    )


@router.get("", response_model=list[DecisionOut])
def list_decisions(
    projet_id: Optional[int] = None,
    statut_reception: Optional[str] = None,
    emetteur_id: Optional[int] = None,
    destinataire_id: Optional[int] = None,
    q: Optional[str] = None,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    query = db.query(Decision).options(
        joinedload(Decision.projet),
        joinedload(Decision.tache),
        joinedload(Decision.emetteur),
        joinedload(Decision.destinataire),
    )
    if projet_id is not None:
        query = query.filter(Decision.projet_id == projet_id)
    if statut_reception:
        query = query.filter(Decision.statut_reception == statut_reception)
    if emetteur_id is not None:
        query = query.filter(Decision.emetteur_id == emetteur_id)
    if destinataire_id is not None:
        query = query.filter(Decision.destinataire_id == destinataire_id)
    if q:
        like = f"%{q.strip()}%"
        query = query.filter((Decision.objet.ilike(like)) | (Decision.contenu.ilike(like)))

    decisions = query.order_by(Decision.date_emission.desc()).all()
    return [serialize_decision(d) for d in decisions]


@router.post("", response_model=DecisionOut, status_code=status.HTTP_201_CREATED)
def create_decision(
    payload: DecisionCreate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    if not db.query(Projet).filter(Projet.id == payload.projet_id).first():
        raise HTTPException(status_code=404, detail="Projet concerné introuvable.")
    if payload.tache_id is not None:
        if not db.query(Tache).filter(Tache.id == payload.tache_id).first():
            raise HTTPException(status_code=404, detail="Tâche associée introuvable.")
    emetteur = db.query(Acteur).filter(Acteur.id == payload.emetteur_id).first()
    destinataire = db.query(Acteur).filter(Acteur.id == payload.destinataire_id).first()
    if not emetteur or not destinataire:
        raise HTTPException(status_code=404, detail="Émetteur ou destinataire introuvable.")

    decision = Decision(
        **payload.model_dump(),
        statut_reception="En attente",
    )
    db.add(decision)
    db.flush()

    log_audit(
        db,
        user=current_user,
        action="CREATE",
        entity_type="Décision",
        entity_id=decision.id,
        entity_label=decision.objet,
        details=f"Décision émise par {emetteur.nom} vers {destinataire.nom}.",
    )
    db.commit()
    return serialize_decision(_load_decision(db, decision.id))


@router.post("/{decision_id}/accuser-reception", response_model=DecisionOut)
def acknowledge_decision(
    decision_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """Accuse réception d'une décision (destinataire ou coordinateur)."""
    decision = _load_decision(db, decision_id)
    if not decision:
        raise HTTPException(status_code=404, detail="Décision introuvable.")

    if decision.statut_reception == "Reçue":
        raise HTTPException(status_code=400, detail="Cette décision a déjà fait l'objet d'un accusé de réception.")

    is_recipient = (
        (current_user.actor_id is not None and current_user.actor_id == decision.destinataire_id)
        or (decision.destinataire and current_user.role == decision.destinataire.type)
    )
    if current_user.role != "coordinateur" and not is_recipient:
        raise HTTPException(
            status_code=403,
            detail="Seul le destinataire désigné ou le coordinateur peut accuser réception de cette décision.",
        )

    decision.statut_reception = "Reçue"
    decision.date_reception = datetime.now(timezone.utc)

    log_audit(
        db,
        user=current_user,
        action="ACKNOWLEDGE",
        entity_type="Décision",
        entity_id=decision.id,
        entity_label=decision.objet,
        details=f"Accusé de réception enregistré pour {decision.destinataire.nom if decision.destinataire else 'destinataire'}.",
    )
    db.commit()
    return serialize_decision(_load_decision(db, decision.id))


@router.put("/{decision_id}", response_model=DecisionOut)
def update_decision(
    decision_id: int,
    payload: DecisionUpdate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    decision = _load_decision(db, decision_id)
    if not decision:
        raise HTTPException(status_code=404, detail="Décision introuvable.")

    for field, value in payload.model_dump(exclude_unset=True).items():
        setattr(decision, field, value)

    log_audit(
        db,
        user=current_user,
        action="UPDATE",
        entity_type="Décision",
        entity_id=decision.id,
        entity_label=decision.objet,
        details="Mise à jour de la décision.",
    )
    db.commit()
    return serialize_decision(_load_decision(db, decision.id))
