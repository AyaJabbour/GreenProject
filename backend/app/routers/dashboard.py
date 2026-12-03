from datetime import date
from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session, joinedload

from app.auth import get_current_user
from app.database import get_db
from app.models import Blocage, Decision, Projet, Tache, User
from app.schemas import AlertItem
from app.services import (
    compute_alerts,
    compute_analytics,
    serialize_blocage,
    serialize_decision,
    serialize_tache,
)

router = APIRouter(prefix="/api", tags=["Tableau de bord, Analytique & Alertes"])


@router.get("/dashboard")
def get_dashboard(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """Retourne tous les KPI, graphiques, tâches urgentes, derniers blocages, décisions et alertes."""
    today = date.today()
    projets = db.query(Projet).all()
    taches = (
        db.query(Tache)
        .options(
            joinedload(Tache.projet),
            joinedload(Tache.responsable),
            joinedload(Tache.valideur),
            joinedload(Tache.blocages),
        )
        .order_by(Tache.echeance.asc())
        .all()
    )
    blocages = (
        db.query(Blocage)
        .options(
            joinedload(Blocage.tache).joinedload(Tache.projet),
            joinedload(Blocage.signale_par),
            joinedload(Blocage.acteur_attendu),
        )
        .order_by(Blocage.date_ouverture.desc())
        .all()
    )
    decisions = (
        db.query(Decision)
        .options(
            joinedload(Decision.projet),
            joinedload(Decision.tache),
            joinedload(Decision.emetteur),
            joinedload(Decision.destinataire),
        )
        .order_by(Decision.date_emission.desc())
        .all()
    )

    taches_dto = [serialize_tache(t) for t in taches]
    kpis = {
        "total_projets": len(projets),
        "total_taches": len(taches),
        "taches_terminees": sum(1 for t in taches if t.statut == "Terminée"),
        "taches_en_cours": sum(1 for t in taches if t.statut == "En cours"),
        "taches_en_retard": sum(1 for t in taches_dto if t.est_en_retard),
        "taches_sans_responsable": sum(1 for t in taches_dto if t.sans_responsable),
        "taches_ambigues": sum(1 for t in taches if t.est_ambigue),
        "blocages_ouverts": sum(1 for b in blocages if b.statut == "Ouvert"),
        "decisions_en_attente": sum(1 for d in decisions if d.statut_reception == "En attente"),
    }

    # Tâches urgentes : en retard, ambiguës, sans responsable ou échéance <= 7 jours
    taches_urgentes = [
        t
        for t in taches_dto
        if t.est_en_retard
        or t.est_ambigue
        or t.sans_responsable
        or (t.statut != "Terminée" and (t.echeance - today).days <= 7)
    ][:8]

    # Calendrier des échéances (tâches triées par date d'échéance)
    echeances_calendrier = [
        {
            "id": t.id,
            "titre": t.titre,
            "projet_id": t.projet_id,
            "projet_nom": t.projet_nom,
            "echeance": t.echeance.isoformat(),
            "statut": t.statut,
            "est_jalon": t.est_jalon,
            "est_en_retard": t.est_en_retard,
            "sans_responsable": t.sans_responsable,
            "responsable_nom": t.responsable_nom,
        }
        for t in taches_dto
    ]

    analytics = compute_analytics(db)
    alerts = compute_alerts(db)

    return {
        "kpis": kpis,
        "indicateurs": analytics["indicateurs"],
        "charts": analytics["charts"],
        "taches_urgentes": taches_urgentes,
        "derniers_blocages": [serialize_blocage(b) for b in blocages[:6]],
        "dernieres_decisions": [serialize_decision(d) for d in decisions[:6]],
        "echeances_calendrier": echeances_calendrier,
        "alertes": alerts[:10],
        "total_alertes": len(alerts),
    }


@router.get("/analytics")
def get_analytics(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """Retourne les 3 indicateurs de performance et les séries temporelles calculées en base."""
    return compute_analytics(db)


@router.get("/alerts", response_model=list[AlertItem])
def get_alerts(
    category: str | None = None,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """Centre de notifications : retourne toutes les alertes actives détectées."""
    alerts = compute_alerts(db)
    if category:
        alerts = [a for a in alerts if a.category == category]
    return alerts
