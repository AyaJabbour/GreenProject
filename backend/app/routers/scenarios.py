from datetime import date, datetime, timedelta, timezone
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session, joinedload

from app.audit import log_audit
from app.auth import get_current_user, require_roles
from app.database import get_db
from app.models import Acteur, Blocage, Decision, Projet, Tache, User
from app.seed import seed_demo_data
from app.services import compute_analytics

router = APIRouter(prefix="/api/scenarios", tags=["Scénarios de conflit (Section 13)"])


@router.get("")
def get_scenarios_status(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """
    Évalue en temps réel l'état des 3 situations de conflit obligatoires du cahier des charges
    à partir des données réelles de PostgreSQL.
    """
    today = date.today()

    # Scénario 1 : Deux acteurs pensent que l'autre doit envoyer un document (tâche ambiguë)
    taches_ambigues = (
        db.query(Tache)
        .options(joinedload(Tache.projet), joinedload(Tache.responsable))
        .filter(Tache.est_ambigue.is_(True))
        .all()
    )
    scenario_1 = {
        "numero": 1,
        "titre": "Conflit 1 — Ambiguïté de responsabilité (Commune ↔ Entreprise)",
        "source_entretien": "Entretien 2 (Commune)",
        "description": "Deux acteurs pensent que l'autre doit envoyer un document : la commune attend le renvoi par l'entreprise, l'entreprise attend la réclamation de la commune.",
        "comportement_attendu": "La tâche est signalée comme ambiguë ; le coordinateur doit désigner un responsable unique.",
        "etat": "conflit_actif" if taches_ambigues else "resolu",
        "nb_cas_actifs": len(taches_ambigues),
        "elements": [
            {
                "id": t.id,
                "titre": t.titre,
                "projet_nom": t.projet.nom if t.projet else None,
                "acteurs_en_conflit": t.acteurs_en_conflit,
                "responsable_nom": t.responsable.nom if t.responsable else None,
            }
            for t in taches_ambigues
        ],
    }

    # Scénario 2 : Une tâche ne possède aucun responsable
    taches_sans_resp = (
        db.query(Tache)
        .options(joinedload(Tache.projet))
        .filter(Tache.responsable_id.is_(None))
        .all()
    )
    scenario_2 = {
        "numero": 2,
        "titre": "Conflit 2 — Tâche sans responsable désigné",
        "source_entretien": "Entretien 3 (Entreprise)",
        "description": "Une tâche ne possède aucun responsable attribué (ex. qui doit relancer la commune n'est écrit nulle part).",
        "comportement_attendu": "Alerte immédiate dans le tableau de bord ; la tâche est comptabilisée dans les tâches sans responsable et baisse l'indicateur 1 (< 100 %).",
        "etat": "conflit_actif" if taches_sans_resp else "resolu",
        "nb_cas_actifs": len(taches_sans_resp),
        "elements": [
            {
                "id": t.id,
                "titre": t.titre,
                "projet_nom": t.projet.nom if t.projet else None,
                "echeance": t.echeance.isoformat(),
            }
            for t in taches_sans_resp
        ],
    }

    # Scénario 3 : Une décision est prise mais jamais transmise et l'échéance est dépassée
    decisions_en_attente = (
        db.query(Decision)
        .options(
            joinedload(Decision.projet),
            joinedload(Decision.tache),
            joinedload(Decision.emetteur),
            joinedload(Decision.destinataire),
        )
        .filter(Decision.statut_reception == "En attente")
        .all()
    )
    taches_en_retard = (
        db.query(Tache)
        .options(joinedload(Tache.projet), joinedload(Tache.responsable))
        .filter(Tache.statut != "Terminée", Tache.echeance < today)
        .all()
    )
    conflit_3_elements = []
    for d in decisions_en_attente:
        if d.tache and d.tache.statut != "Terminée" and d.tache.echeance < today:
            conflit_3_elements.append(
                {
                    "decision_id": d.id,
                    "decision_objet": d.objet,
                    "emetteur_nom": d.emetteur.nom if d.emetteur else None,
                    "destinataire_nom": d.destinataire.nom if d.destinataire else None,
                    "tache_id": d.tache.id,
                    "tache_titre": d.tache.titre,
                    "echeance": d.tache.echeance.isoformat(),
                    "projet_nom": d.projet.nom if d.projet else None,
                }
            )

    scenario_3 = {
        "numero": 3,
        "titre": "Conflit 3 — Décision non transmise et échéance dépassée",
        "source_entretien": "Entretien 4 (Distributeur)",
        "description": "Une décision a été prise par la commune mais jamais transmise/réceptionnée par le distributeur ; la date de raccordement est dépassée.",
        "comportement_attendu": "Alerte de décision sans accusé de réception + alerte de tâche en retard sur le tableau de bord.",
        "etat": "conflit_actif" if conflit_3_elements else "resolu",
        "nb_cas_actifs": len(conflit_3_elements),
        "nb_decisions_en_attente": len(decisions_en_attente),
        "nb_taches_en_retard": len(taches_en_retard),
        "elements": conflit_3_elements,
    }

    analytics = compute_analytics(db)
    return {
        "scenarios": [scenario_1, scenario_2, scenario_3],
        "indicateurs": analytics["indicateurs"],
    }


@router.post("/reset-demo")
def reset_demo_dataset(
    current_user: User = Depends(require_roles(["coordinateur"])),
    db: Session = Depends(get_db),
):
    """Réinitialise le jeu de données simulées Tanger–Tétouan–Al Hoceïma pour rejouer les 3 scénarios."""
    res = seed_demo_data(db, force_reset=True)
    log_audit(
        db,
        user=current_user,
        action="UPDATE",
        entity_type="Système",
        entity_label="Jeu de données de démonstration",
        details="Réinitialisation complète des données simulées et des 3 scénarios de conflit.",
    )
    db.commit()
    return res


@router.post("/{numero}/recreer")
def recreate_scenario(
    numero: int,
    current_user: User = Depends(require_roles(["coordinateur"])),
    db: Session = Depends(get_db),
):
    """Recrée un cas de test spécifique pour l'un des 3 scénarios s'il a déjà été résolu."""
    today = date.today()
    now = datetime.now(timezone.utc)
    projet = db.query(Projet).first()
    if not projet:
        raise HTTPException(status_code=400, detail="Aucun projet disponible.")

    entreprise = db.query(Acteur).filter(Acteur.type == "entreprise").first()
    commune = db.query(Acteur).filter(Acteur.type == "commune").first()
    distributeur = db.query(Acteur).filter(Acteur.type == "distributeur").first()
    coordinateur = db.query(Acteur).filter(Acteur.type == "coordinateur").first()

    if numero == 1:
        t = Tache(
            titre="[Test Scénario 1] Transmission dossier technique complémentaire",
            description="Test de conflit d'ambiguïté : la commune attend l'envoi par l'entreprise, l'entreprise attend la réclamation.",
            projet_id=projet.id,
            responsable_id=entreprise.id if entreprise else None,
            valideur_id=commune.id if commune else None,
            echeance=today + timedelta(days=2),
            statut="En cours",
            est_ambigue=True,
            acteurs_en_conflit="Commune ↔ Entreprise installatrice",
            note_ambiguite="Simulation du Scénario 1 : responsabilité ambiguë à arbitrer.",
        )
        db.add(t)
        db.flush()
        log_audit(
            db,
            user=current_user,
            action="CREATE",
            entity_type="Tâche",
            entity_id=t.id,
            entity_label=t.titre,
            details="Déclenchement du cas de test Scénario 1 (ambiguïté).",
        )
        db.commit()
        return {"message": "Scénario 1 recréé.", "tache_id": t.id}

    if numero == 2:
        t = Tache(
            titre="[Test Scénario 2] Relance administrative sans responsable",
            description="Test de tâche orpheline sans responsable attribué.",
            projet_id=projet.id,
            responsable_id=None,
            valideur_id=coordinateur.id if coordinateur else None,
            echeance=today + timedelta(days=3),
            statut="À faire",
            est_jalon=False,
        )
        db.add(t)
        db.flush()
        log_audit(
            db,
            user=current_user,
            action="CREATE",
            entity_type="Tâche",
            entity_id=t.id,
            entity_label=t.titre,
            details="Déclenchement du cas de test Scénario 2 (tâche sans responsable).",
        )
        db.commit()
        return {"message": "Scénario 2 recréé.", "tache_id": t.id}

    if numero == 3:
        t = Tache(
            titre="[Test Scénario 3] Raccordement réseau suite modification",
            description="Tâche bloquée car la décision n'a pas été réceptionnée et l'échéance est dépassée.",
            projet_id=projet.id,
            responsable_id=distributeur.id if distributeur else None,
            valideur_id=coordinateur.id if coordinateur else None,
            echeance=today - timedelta(days=4),
            statut="En cours",
            est_jalon=True,
        )
        db.add(t)
        db.flush()
        if commune and distributeur:
            d = Decision(
                objet="[Test Scénario 3] Décision modificative non transmise",
                contenu="Décision validée mais jamais accusée par le distributeur.",
                projet_id=projet.id,
                tache_id=t.id,
                emetteur_id=commune.id,
                destinataire_id=distributeur.id,
                date_emission=now - timedelta(days=6),
                statut_reception="En attente",
            )
            db.add(d)
        log_audit(
            db,
            user=current_user,
            action="CREATE",
            entity_type="Décision",
            entity_id=t.id,
            entity_label=t.titre,
            details="Déclenchement du cas de test Scénario 3 (décision non reçue + tâche en retard).",
        )
        db.commit()
        return {"message": "Scénario 3 recréé.", "tache_id": t.id}

    raise HTTPException(status_code=404, detail="Numéro de scénario invalide (1, 2 ou 3).")
