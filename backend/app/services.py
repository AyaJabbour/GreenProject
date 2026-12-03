from collections import defaultdict
from datetime import date, datetime, timedelta, timezone
from typing import Optional
from sqlalchemy.orm import Session, joinedload

from app.models import Acteur, Blocage, Decision, Projet, Tache
from app.schemas import (
    ActeurOut,
    AlertItem,
    BlocageOut,
    DecisionOut,
    ProjetOut,
    TacheOut,
)


def _as_utc(dt: Optional[datetime]) -> Optional[datetime]:
    if dt is None:
        return None
    if dt.tzinfo is None:
        return dt.replace(tzinfo=timezone.utc)
    return dt.astimezone(timezone.utc)


def serialize_acteur(acteur: Acteur) -> ActeurOut:
    nb_taches = len(acteur.taches_responsable)
    nb_blocages_attendus = sum(1 for b in acteur.blocages_attendus if b.statut == "Ouvert")
    return ActeurOut(
        id=acteur.id,
        nom=acteur.nom,
        type=acteur.type,
        organisation=acteur.organisation,
        contact=acteur.contact,
        role_programme=acteur.role_programme,
        attente_principale=acteur.attente_principale,
        pouvoir_decision=acteur.pouvoir_decision,
        created_at=acteur.created_at,
        nb_taches=nb_taches,
        nb_blocages_attendus=nb_blocages_attendus,
    )


def serialize_projet(projet: Projet) -> ProjetOut:
    taches = projet.taches or []
    nb_taches = len(taches)
    nb_terminees = sum(1 for t in taches if t.statut == "Terminée")
    avancement = round((nb_terminees / nb_taches) * 100, 1) if nb_taches > 0 else 0.0
    nb_blocages_ouverts = sum(
        1 for t in taches for b in (t.blocages or []) if b.statut == "Ouvert"
    )
    return ProjetOut(
        id=projet.id,
        nom=projet.nom,
        programme=projet.programme,
        ecole=projet.ecole,
        commune_nom=projet.commune_nom,
        description=projet.description,
        date_debut=projet.date_debut,
        date_fin=projet.date_fin,
        statut=projet.statut,
        budget_estime=projet.budget_estime,
        created_at=projet.created_at,
        acteurs=projet.acteurs,
        avancement_pct=avancement,
        nb_taches=nb_taches,
        nb_taches_terminees=nb_terminees,
        nb_blocages_ouverts=nb_blocages_ouverts,
    )


def serialize_tache(tache: Tache) -> TacheOut:
    today = date.today()
    nb_blocages_ouverts = sum(1 for b in (tache.blocages or []) if b.statut == "Ouvert")
    return TacheOut(
        id=tache.id,
        titre=tache.titre,
        description=tache.description,
        projet_id=tache.projet_id,
        responsable_id=tache.responsable_id,
        valideur_id=tache.valideur_id,
        date_creation=tache.date_creation,
        echeance=tache.echeance,
        statut=tache.statut,
        est_jalon=tache.est_jalon,
        date_completion=tache.date_completion,
        est_ambigue=tache.est_ambigue,
        acteurs_en_conflit=tache.acteurs_en_conflit,
        note_ambiguite=tache.note_ambiguite,
        projet_nom=tache.projet.nom if tache.projet else None,
        responsable_nom=tache.responsable.nom if tache.responsable else None,
        responsable_type=tache.responsable.type if tache.responsable else None,
        valideur_nom=tache.valideur.nom if tache.valideur else None,
        est_en_retard=(tache.statut != "Terminée" and tache.echeance < today),
        sans_responsable=(tache.responsable_id is None),
        nb_blocages_ouverts=nb_blocages_ouverts,
    )


def serialize_blocage(blocage: Blocage) -> BlocageOut:
    now = datetime.now(timezone.utc)
    opened = _as_utc(blocage.date_ouverture) or now
    resolved = _as_utc(blocage.date_resolution)
    end_ref = resolved if (blocage.statut == "Résolu" and resolved) else now
    delai_jours = round(max(0.0, (end_ref - opened).total_seconds() / 86400.0), 1)
    est_ancien = blocage.statut == "Ouvert" and delai_jours >= 5.0
    est_urgent = blocage.statut == "Ouvert" and (blocage.priorite == "Urgente" or delai_jours >= 7.0)

    return BlocageOut(
        id=blocage.id,
        description=blocage.description,
        tache_id=blocage.tache_id,
        signale_par_id=blocage.signale_par_id,
        acteur_attendu_id=blocage.acteur_attendu_id,
        action_attendue=blocage.action_attendue,
        priorite=blocage.priorite,
        date_ouverture=blocage.date_ouverture,
        date_resolution=blocage.date_resolution,
        statut=blocage.statut,
        commentaire_resolution=blocage.commentaire_resolution,
        tache_titre=blocage.tache.titre if blocage.tache else None,
        projet_id=blocage.tache.projet_id if blocage.tache else None,
        projet_nom=blocage.tache.projet.nom if (blocage.tache and blocage.tache.projet) else None,
        signale_par_nom=blocage.signale_par.nom if blocage.signale_par else None,
        acteur_attendu_nom=blocage.acteur_attendu.nom if blocage.acteur_attendu else None,
        acteur_attendu_type=blocage.acteur_attendu.type if blocage.acteur_attendu else None,
        delai_jours=delai_jours,
        est_ancien=est_ancien,
        est_urgent=est_urgent,
    )


def serialize_decision(decision: Decision) -> DecisionOut:
    now = datetime.now(timezone.utc)
    emitted = _as_utc(decision.date_emission) or now
    received = _as_utc(decision.date_reception)
    end_ref = received if (decision.statut_reception == "Reçue" and received) else now
    delai_jours = round(max(0.0, (end_ref - emitted).total_seconds() / 86400.0), 1)

    return DecisionOut(
        id=decision.id,
        objet=decision.objet,
        contenu=decision.contenu,
        projet_id=decision.projet_id,
        tache_id=decision.tache_id,
        emetteur_id=decision.emetteur_id,
        destinataire_id=decision.destinataire_id,
        date_emission=decision.date_emission,
        date_reception=decision.date_reception,
        statut_reception=decision.statut_reception,
        projet_nom=decision.projet.nom if decision.projet else None,
        tache_titre=decision.tache.titre if decision.tache else None,
        emetteur_nom=decision.emetteur.nom if decision.emetteur else None,
        destinataire_nom=decision.destinataire.nom if decision.destinataire else None,
        delai_attente_jours=delai_jours,
    )


def compute_alerts(db: Session) -> list[AlertItem]:
    """Détecte automatiquement toutes les alertes critiques de coordination."""
    today = date.today()
    soon = today + timedelta(days=5)
    alerts: list[AlertItem] = []

    taches = (
        db.query(Tache)
        .options(joinedload(Tache.projet), joinedload(Tache.responsable))
        .all()
    )
    blocages = (
        db.query(Blocage)
        .options(
            joinedload(Blocage.tache).joinedload(Tache.projet),
            joinedload(Blocage.acteur_attendu),
        )
        .filter(Blocage.statut == "Ouvert")
        .all()
    )
    decisions = (
        db.query(Decision)
        .options(
            joinedload(Decision.projet),
            joinedload(Decision.emetteur),
            joinedload(Decision.destinataire),
        )
        .filter(Decision.statut_reception == "En attente")
        .all()
    )

    for t in taches:
        projet_nom = t.projet.nom if t.projet else None
        if t.est_ambigue:
            alerts.append(
                AlertItem(
                    id=f"ambigue-{t.id}",
                    category="tache_ambigue",
                    severity="critical",
                    titre="Responsabilité ambiguë (Conflit à arbitrer)",
                    message=f"La tâche « {t.titre} » est signalée comme ambiguë ({t.acteurs_en_conflit or 'acteurs en attente mutuelle'}). Le coordinateur doit désigner un responsable unique.",
                    entity_type="Tâche",
                    entity_id=t.id,
                    projet_nom=projet_nom,
                    acteur_concerne=t.acteurs_en_conflit,
                    date_reference=t.echeance.isoformat(),
                    route="/tasks?filter=ambigue",
                )
            )
        if t.responsable_id is None:
            alerts.append(
                AlertItem(
                    id=f"sans-resp-{t.id}",
                    category="tache_sans_responsable",
                    severity="critical",
                    titre="Tâche sans responsable",
                    message=f"La tâche « {t.titre} » n'a aucun responsable attribué. Risque d'oubli et de dérive du planning.",
                    entity_type="Tâche",
                    entity_id=t.id,
                    projet_nom=projet_nom,
                    acteur_concerne="Non attribué",
                    date_reference=t.echeance.isoformat(),
                    route="/tasks?filter=unassigned",
                )
            )
        if t.statut != "Terminée" and t.echeance < today:
            jours_retard = (today - t.echeance).days
            alerts.append(
                AlertItem(
                    id=f"retard-{t.id}",
                    category="tache_en_retard",
                    severity="high",
                    titre=f"Tâche en retard ({jours_retard} j)",
                    message=f"« {t.titre} » a dépassé son échéance du {t.echeance.strftime('%d/%m/%Y')} (statut : {t.statut}).",
                    entity_type="Tâche",
                    entity_id=t.id,
                    projet_nom=projet_nom,
                    acteur_concerne=t.responsable.nom if t.responsable else "Non attribué",
                    date_reference=t.echeance.isoformat(),
                    route="/tasks?filter=overdue",
                )
            )
        elif t.statut != "Terminée" and today <= t.echeance <= soon:
            jours_restants = (t.echeance - today).days
            alerts.append(
                AlertItem(
                    id=f"proche-{t.id}",
                    category="echeance_proche",
                    severity="medium",
                    titre=f"Échéance proche (J-{jours_restants})",
                    message=f"« {t.titre} » arrive à échéance le {t.echeance.strftime('%d/%m/%Y')}.",
                    entity_type="Tâche",
                    entity_id=t.id,
                    projet_nom=projet_nom,
                    acteur_concerne=t.responsable.nom if t.responsable else "Non attribué",
                    date_reference=t.echeance.isoformat(),
                    route="/tasks",
                )
            )

    for b in blocages:
        b_out = serialize_blocage(b)
        is_old = b_out.est_ancien
        alerts.append(
            AlertItem(
                id=f"blocage-{b.id}",
                category="blocage_ancien" if is_old else "blocage_ouvert",
                severity="critical" if (b_out.est_urgent or is_old) else "high",
                titre=(
                    f"Blocage ancien ouvert depuis {b_out.delai_jours:.0f} j"
                    if is_old
                    else "Blocage ouvert à traiter"
                ),
                message=f"{b.description} — Action attendue : {b.action_attendue}",
                entity_type="Blocage",
                entity_id=b.id,
                projet_nom=b_out.projet_nom,
                acteur_concerne=b_out.acteur_attendu_nom,
                date_reference=b.date_ouverture.date().isoformat(),
                route="/blockages?statut=Ouvert",
            )
        )

    for d in decisions:
        d_out = serialize_decision(d)
        alerts.append(
            AlertItem(
                id=f"decision-{d.id}",
                category="decision_non_recue",
                severity="high" if d_out.delai_attente_jours >= 3 else "medium",
                titre="Décision sans accusé de réception",
                message=f"« {d.objet} » émise par {d_out.emetteur_nom} vers {d_out.destinataire_nom} reste non réceptionnée ({d_out.delai_attente_jours:.0f} j).",
                entity_type="Décision",
                entity_id=d.id,
                projet_nom=d_out.projet_nom,
                acteur_concerne=d_out.destinataire_nom,
                date_reference=d.date_emission.date().isoformat(),
                route="/decisions?statut=En%20attente",
            )
        )

    severity_rank = {"critical": 0, "high": 1, "medium": 2, "info": 3}
    alerts.sort(key=lambda a: (severity_rank.get(a.severity, 9), a.date_reference or ""))
    return alerts


def compute_analytics(db: Session) -> dict:
    """Calcule les 3 indicateurs de performance du cahier des charges + données graphiques."""
    today = date.today()
    taches = db.query(Tache).all()
    blocages = db.query(Blocage).all()
    projets = db.query(Projet).options(joinedload(Projet.taches)).all()
    decisions = db.query(Decision).all()

    total_taches = len(taches)
    taches_attribuees = sum(1 for t in taches if t.responsable_id is not None)
    proportion_taches_attribuees = (
        round((taches_attribuees / total_taches) * 100.0, 1) if total_taches > 0 else None
    )

    blocages_resolus = [b for b in blocages if b.statut == "Résolu" and b.date_resolution is not None]
    if blocages_resolus:
        delais = []
        for b in blocages_resolus:
            opened = _as_utc(b.date_ouverture)
            resolved = _as_utc(b.date_resolution)
            if opened and resolved:
                delais.append(max(0.0, (resolved - opened).total_seconds() / 86400.0))
        delai_moyen_blocages = round(sum(delais) / len(delais), 2) if delais else None
    else:
        delai_moyen_blocages = None

    jalons_echus = [t for t in taches if t.est_jalon and t.echeance <= today]
    jalons_respectes = [
        t
        for t in jalons_echus
        if t.statut == "Terminée" and (t.date_completion is None or t.date_completion <= t.echeance)
    ]
    respect_jalons = (
        round((len(jalons_respectes) / len(jalons_echus)) * 100.0, 1)
        if len(jalons_echus) > 0
        else None
    )

    # Répartition par statut des tâches
    taches_par_statut = [
        {"name": "À faire", "value": sum(1 for t in taches if t.statut == "À faire")},
        {"name": "En cours", "value": sum(1 for t in taches if t.statut == "En cours")},
        {"name": "Terminée", "value": sum(1 for t in taches if t.statut == "Terminée")},
    ]

    # Répartition par statut des projets
    projets_par_statut_map = defaultdict(int)
    for p in projets:
        projets_par_statut_map[p.statut] += 1
    projets_par_statut = [
        {"name": k, "value": v} for k, v in projets_par_statut_map.items()
    ]

    # Évolution des blocages par semaine (basée sur date_ouverture et date_resolution réelles)
    blocage_timeline = defaultdict(lambda: {"ouverts": 0, "resolus": 0})
    for b in blocages:
        open_key = b.date_ouverture.strftime("%d/%m")
        blocage_timeline[open_key]["ouverts"] += 1
        if b.statut == "Résolu" and b.date_resolution:
            res_key = b.date_resolution.strftime("%d/%m")
            blocage_timeline[res_key]["resolus"] += 1

    evolution_blocages = [
        {"periode": k, "ouverts": v["ouverts"], "resolus": v["resolus"]}
        for k, v in sorted(blocage_timeline.items())
    ]

    # Évolution des tâches par échéance (semaines réelles)
    tache_timeline = defaultdict(lambda: {"planifiees": 0, "terminees": 0, "en_retard": 0})
    for t in taches:
        iso_year, iso_week, _ = t.echeance.isocalendar()
        week_key = f"S{iso_week:02d}-{iso_year}"
        tache_timeline[week_key]["planifiees"] += 1
        if t.statut == "Terminée":
            tache_timeline[week_key]["terminees"] += 1
        elif t.echeance < today:
            tache_timeline[week_key]["en_retard"] += 1

    evolution_taches = [
        {
            "periode": k,
            "planifiees": v["planifiees"],
            "terminees": v["terminees"],
            "en_retard": v["en_retard"],
        }
        for k, v in sorted(tache_timeline.items())
    ]

    # Progression des projets
    progression_projets = []
    for p in projets:
        total = len(p.taches)
        done = sum(1 for t in p.taches if t.statut == "Terminée")
        pct = round((done / total) * 100.0, 1) if total > 0 else 0.0
        progression_projets.append(
            {
                "id": p.id,
                "nom": p.nom,
                "ecole": p.ecole or p.nom,
                "statut": p.statut,
                "avancement": pct,
                "taches_terminees": done,
                "total_taches": total,
            }
        )

    # Délai par blocage résolu pour le graphique analytique
    delais_par_blocage = []
    for b in blocages_resolus:
        opened = _as_utc(b.date_ouverture)
        resolved = _as_utc(b.date_resolution)
        if opened and resolved:
            delais_par_blocage.append(
                {
                    "id": b.id,
                    "label": f"B#{b.id}",
                    "delai_jours": round(max(0.0, (resolved - opened).total_seconds() / 86400.0), 1),
                    "cible": 5.0,
                }
            )

    return {
        "indicateurs": {
            "proportion_taches_attribuees": {
                "valeur": proportion_taches_attribuees,
                "cible": 100.0,
                "unite": "%",
                "num": taches_attribuees,
                "den": total_taches,
                "atteint": proportion_taches_attribuees is not None and proportion_taches_attribuees >= 100.0,
            },
            "delai_moyen_blocages": {
                "valeur": delai_moyen_blocages,
                "cible": 5.0,
                "unite": "jours",
                "nb_resolus": len(blocages_resolus),
                "nb_ouverts": sum(1 for b in blocages if b.statut == "Ouvert"),
                "atteint": delai_moyen_blocages is not None and delai_moyen_blocages <= 5.0,
            },
            "respect_jalons": {
                "valeur": respect_jalons,
                "cible": 80.0,
                "unite": "%",
                "num": len(jalons_respectes),
                "den": len(jalons_echus),
                "total_jalons": sum(1 for t in taches if t.est_jalon),
                "atteint": respect_jalons is not None and respect_jalons >= 80.0,
            },
        },
        "charts": {
            "taches_par_statut": taches_par_statut,
            "projets_par_statut": projets_par_statut,
            "evolution_blocages": evolution_blocages,
            "evolution_taches": evolution_taches,
            "progression_projets": progression_projets,
            "delais_par_blocage": delais_par_blocage,
        },
        "decisions_summary": {
            "total": len(decisions),
            "recues": sum(1 for d in decisions if d.statut_reception == "Reçue"),
            "en_attente": sum(1 for d in decisions if d.statut_reception == "En attente"),
        },
    }
