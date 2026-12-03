from datetime import date, datetime, timedelta, timezone
from sqlalchemy.orm import Session

from app.auth import hash_password
from app.models import Acteur, AuditLog, Blocage, Decision, Projet, Tache, User


def seed_demo_data(db: Session, force_reset: bool = False) -> dict:
    """
    Peuple la base PostgreSQL avec des données simulées cohérentes pour le programme :
    « Solaire sur les écoles de la région Tanger–Tétouan–Al Hoceïma ».
    Toutes les données sont exclusivement simulées à des fins pédagogiques.
    """
    if force_reset:
        db.query(AuditLog).delete()
        db.query(Decision).delete()
        db.query(Blocage).delete()
        db.query(Tache).delete()
        db.query(Projet).delete()
        db.query(User).delete()
        db.query(Acteur).delete()
        db.commit()
    elif db.query(Acteur).count() > 0:
        return {"seeded": False, "message": "Base déjà initialisée."}

    now = datetime.now(timezone.utc)
    today = date.today()

    # 1. Acteurs (5 catégories du cahier des charges)
    coordinateur = Acteur(
        nom="Salma El Amrani",
        type="coordinateur",
        organisation="Cellule Régionale Transition Bas-Carbone (TTA)",
        contact="salma.elamrani@tta-solaire.sim",
        role_programme="Suit l'ensemble, relance, arbitre les responsabilités",
        attente_principale="Voir d'un coup d'œil ce qui est bloqué et par qui",
        pouvoir_decision="Moyen",
    )
    financeur = Acteur(
        nom="Karim Bennani",
        type="financeur",
        organisation="Direction Régionale de l'Éducation (Financeur)",
        contact="k.bennani@direction-tta.sim",
        role_programme="Valide le budget, réceptionne et règle le solde",
        attente_principale="Respect du budget et des délais, visibilité sur l'avancement",
        pouvoir_decision="Élevé",
    )
    commune_tanger = Acteur(
        nom="Nadia Chraïbi",
        type="commune",
        organisation="Commune Urbaine de Tanger",
        contact="urbanisme@commune-tanger.sim",
        role_programme="Délivre les autorisations de travaux sur les écoles",
        attente_principale="Dossiers techniques complets et calendrier clair",
        pouvoir_decision="Élevé",
    )
    commune_tetouan = Acteur(
        nom="Youssef Tazi",
        type="commune",
        organisation="Commune de Tétouan",
        contact="travaux@commune-tetouan.sim",
        role_programme="Délivre les autorisations et valide les modifications",
        attente_principale="Coordination claire avec le distributeur et l'installateur",
        pouvoir_decision="Élevé",
    )
    entreprise = Acteur(
        nom="Omar Kettani",
        type="entreprise",
        organisation="RifSolar Engineering (Entreprise installatrice)",
        contact="o.kettani@rifsolar.sim",
        role_programme="Fournit le dossier technique et réalise les installations PV",
        attente_principale="Décisions et autorisations transmises à temps, paiement",
        pouvoir_decision="Moyen",
    )
    distributeur = Acteur(
        nom="Hicham El Fassi",
        type="distributeur",
        organisation="Amendis / ONEE Branche Électricité (Distributeur)",
        contact="raccordement@distributeur-tta.sim",
        role_programme="Raccorde les installations photovoltaïques au réseau",
        attente_principale="Informations techniques fiables et planning de raccordement",
        pouvoir_decision="Moyen",
    )

    db.add_all([
        coordinateur,
        financeur,
        commune_tanger,
        commune_tetouan,
        entreprise,
        distributeur,
    ])
    db.flush()

    # 2. Utilisateurs (5 comptes de démonstration, un par rôle)
    demo_pw = hash_password("Demo2026!")
    users = [
        User(
            email="coordinateur@greenproject.sim",
            full_name="Salma El Amrani",
            hashed_password=demo_pw,
            role="coordinateur",
            actor_id=coordinateur.id,
        ),
        User(
            email="financeur@greenproject.sim",
            full_name="Karim Bennani",
            hashed_password=demo_pw,
            role="financeur",
            actor_id=financeur.id,
        ),
        User(
            email="commune@greenproject.sim",
            full_name="Nadia Chraïbi",
            hashed_password=demo_pw,
            role="commune",
            actor_id=commune_tanger.id,
        ),
        User(
            email="entreprise@greenproject.sim",
            full_name="Omar Kettani",
            hashed_password=demo_pw,
            role="entreprise",
            actor_id=entreprise.id,
        ),
        User(
            email="distributeur@greenproject.sim",
            full_name="Hicham El Fassi",
            hashed_password=demo_pw,
            role="distributeur",
            actor_id=distributeur.id,
        ),
    ]
    db.add_all(users)
    db.flush()

    # 3. Projets (Programme Solaire sur les écoles - Tanger–Tétouan–Al Hoceïma)
    p1 = Projet(
        nom="Solaire École Al Idrissi – Tanger",
        programme="Solaire sur les écoles de la région Tanger–Tétouan–Al Hoceïma",
        ecole="École Primaire Al Idrissi",
        commune_nom="Tanger",
        description="Installation de 24 kWc photovoltaïques en autoconsommation sur la toiture de l'école Al Idrissi (données simulées).",
        date_debut=today - timedelta(days=35),
        date_fin=today + timedelta(days=25),
        statut="Bloqué",
        budget_estime=320000.0,
        acteurs=[coordinateur, financeur, commune_tanger, entreprise, distributeur],
    )
    p2 = Projet(
        nom="Solaire École Ibn Battouta – Tanger",
        programme="Solaire sur les écoles de la région Tanger–Tétouan–Al Hoceïma",
        ecole="Collège Ibn Battouta",
        commune_nom="Tanger",
        description="Équipement solaire hybride 36 kWc et suivi énergétique pédagogique pour le collège Ibn Battouta (données simulées).",
        date_debut=today - timedelta(days=25),
        date_fin=today + timedelta(days=35),
        statut="En cours",
        budget_estime=450000.0,
        acteurs=[coordinateur, financeur, commune_tanger, entreprise, distributeur],
    )
    p3 = Projet(
        nom="Solaire Lycée Tariq Ibn Ziyad – Tétouan",
        programme="Solaire sur les écoles de la région Tanger–Tétouan–Al Hoceïma",
        ecole="Lycée Tariq Ibn Ziyad",
        commune_nom="Tétouan",
        description="Centrale solaire 50 kWc avec injection réseau et raccordement moyenne tension (données simulées).",
        date_debut=today - timedelta(days=45),
        date_fin=today + timedelta(days=15),
        statut="En attente",
        budget_estime=620000.0,
        acteurs=[coordinateur, financeur, commune_tetouan, entreprise, distributeur],
    )
    p4 = Projet(
        nom="Solaire École Al Massira – Al Hoceïma",
        programme="Solaire sur les écoles de la région Tanger–Tétouan–Al Hoceïma",
        ecole="École Al Massira",
        commune_nom="Al Hoceïma",
        description="Installation complète 18 kWc déjà raccordée et réceptionnée — projet pilote de référence (données simulées).",
        date_debut=today - timedelta(days=60),
        date_fin=today - timedelta(days=5),
        statut="Terminé",
        budget_estime=240000.0,
        acteurs=[coordinateur, financeur, commune_tetouan, entreprise, distributeur],
    )
    p5 = Projet(
        nom="Solaire École Moulay Youssef – Chefchaouen",
        programme="Solaire sur les écoles de la région Tanger–Tétouan–Al Hoceïma",
        ecole="École Moulay Youssef",
        commune_nom="Chefchaouen",
        description="Phase de cadrage et d'audit toiture avant validation budgétaire régionale (données simulées).",
        date_debut=today - timedelta(days=5),
        date_fin=today + timedelta(days=60),
        statut="Planifié",
        budget_estime=280000.0,
        acteurs=[coordinateur, financeur, entreprise],
    )

    db.add_all([p1, p2, p3, p4, p5])
    db.flush()

    # 4. Tâches (incluant jalons, tâches terminées, en cours, en retard, sans responsable, ambiguës)
    # --- Projet 1 (contient le SCÉNARIO 1 : responsabilité ambiguë Commune vs Entreprise) ---
    t1_1 = Tache(
        titre="Validation du budget prévisionnel (Al Idrissi)",
        description="Validation de l'enveloppe budgétaire par la Direction régionale.",
        projet_id=p1.id,
        responsable_id=coordinateur.id,
        valideur_id=financeur.id,
        date_creation=now - timedelta(days=34),
        echeance=today - timedelta(days=20),
        statut="Terminée",
        est_jalon=True,
        date_completion=today - timedelta(days=21),
    )
    t1_2 = Tache(
        titre="Transmission du dossier technique complet (Al Idrissi)",
        description="Envoi de la note de calcul structurel et schéma électrique unifilaire pour l'autorisation de travaux. Situation d'ambiguïté : la commune attend que l'entreprise renvoie la pièce manquante ; l'entreprise attend que la commune la réclame.",
        projet_id=p1.id,
        responsable_id=entreprise.id,
        valideur_id=commune_tanger.id,
        date_creation=now - timedelta(days=18),
        echeance=today - timedelta(days=4),
        statut="En cours",
        est_jalon=True,
        est_ambigue=True,
        acteurs_en_conflit="Commune de Tanger ↔ Entreprise installatrice",
        note_ambiguite="Scénario 1 : Deux acteurs pensent que l'autre doit envoyer ou réclamer le document complémentaire.",
    )
    t1_3 = Tache(
        titre="Délivrance de l'autorisation de travaux (Al Idrissi)",
        description="Signature et notification de l'arrêté municipal d'autorisation de pose PV.",
        projet_id=p1.id,
        responsable_id=commune_tanger.id,
        valideur_id=coordinateur.id,
        date_creation=now - timedelta(days=15),
        echeance=today + timedelta(days=4),
        statut="À faire",
        est_jalon=False,
    )

    # --- Projet 2 (contient le SCÉNARIO 2 : tâche sans responsable) ---
    t2_1 = Tache(
        titre="Audit structurel toiture (Ibn Battouta)",
        description="Relevé technique de portance et orientation des bâtiments scolaires.",
        projet_id=p2.id,
        responsable_id=entreprise.id,
        valideur_id=coordinateur.id,
        date_creation=now - timedelta(days=24),
        echeance=today - timedelta(days=12),
        statut="Terminée",
        est_jalon=True,
        date_completion=today - timedelta(days=13),
    )
    t2_2 = Tache(
        titre="Relance de la commune pour l'autorisation (Ibn Battouta)",
        description="Assurer le suivi et la relance formelle du dossier d'autorisation auprès des services communaux. Aucun responsable n'a été désigné lors de la réunion de lancement.",
        projet_id=p2.id,
        responsable_id=None,  # SCÉNARIO 2 : Tâche sans responsable !
        valideur_id=coordinateur.id,
        date_creation=now - timedelta(days=10),
        echeance=today + timedelta(days=3),
        statut="À faire",
        est_jalon=False,
    )
    t2_3 = Tache(
        titre="Pose des supports et panneaux PV (Ibn Battouta)",
        description="Installation des 80 modules photovoltaïques et onduleurs triphasés.",
        projet_id=p2.id,
        responsable_id=entreprise.id,
        valideur_id=financeur.id,
        date_creation=now - timedelta(days=8),
        echeance=today + timedelta(days=14),
        statut="En cours",
        est_jalon=True,
    )

    # --- Projet 3 (contient le SCÉNARIO 3 : décision jamais transmise + échéance dépassée) ---
    t3_1 = Tache(
        titre="Installation des équipements solaires (Lycée Tétouan)",
        description="Pose des panneaux et câblage DC/AC jusqu'au tableau général basse tension.",
        projet_id=p3.id,
        responsable_id=entreprise.id,
        valideur_id=coordinateur.id,
        date_creation=now - timedelta(days=40),
        echeance=today - timedelta(days=15),
        statut="Terminée",
        est_jalon=True,
        date_completion=today - timedelta(days=16),
    )
    t3_2 = Tache(
        titre="Raccordement au réseau électrique (Lycée Tétouan)",
        description="Mise en service du compteur bidirectionnel et raccordement au réseau suite à la modification validée par la commune.",
        projet_id=p3.id,
        responsable_id=distributeur.id,
        valideur_id=financeur.id,
        date_creation=now - timedelta(days=20),
        echeance=today - timedelta(days=6),  # SCÉNARIO 3 : Échéance dépassée !
        statut="En cours",
        est_jalon=True,
    )
    t3_3 = Tache(
        titre="Réception définitive et règlement du solde (Lycée Tétouan)",
        description="Procès-verbal de réception et mise en paiement final.",
        projet_id=p3.id,
        responsable_id=financeur.id,
        valideur_id=coordinateur.id,
        date_creation=now - timedelta(days=12),
        echeance=today + timedelta(days=10),
        statut="À faire",
        est_jalon=True,
    )

    # --- Projet 4 (Terminé avec succès — jalons respectés) ---
    t4_1 = Tache(
        titre="Validation budgétaire (Al Massira)",
        description="Accord de financement régional validé.",
        projet_id=p4.id,
        responsable_id=coordinateur.id,
        valideur_id=financeur.id,
        date_creation=now - timedelta(days=58),
        echeance=today - timedelta(days=45),
        statut="Terminée",
        est_jalon=True,
        date_completion=today - timedelta(days=46),
    )
    t4_2 = Tache(
        titre="Installation et raccordement réseau (Al Massira)",
        description="Pose et raccordement complet par RifSolar et Amendis/ONEE.",
        projet_id=p4.id,
        responsable_id=entreprise.id,
        valideur_id=distributeur.id,
        date_creation=now - timedelta(days=42),
        echeance=today - timedelta(days=20),
        statut="Terminée",
        est_jalon=True,
        date_completion=today - timedelta(days=21),
    )
    t4_3 = Tache(
        titre="Réception et paiement final (Al Massira)",
        description="PV signé sans réserve et solde réglé par la Direction régionale.",
        projet_id=p4.id,
        responsable_id=financeur.id,
        valideur_id=coordinateur.id,
        date_creation=now - timedelta(days=18),
        echeance=today - timedelta(days=6),
        statut="Terminée",
        est_jalon=True,
        date_completion=today - timedelta(days=7),
    )

    # --- Projet 5 (Planifié) ---
    t5_1 = Tache(
        titre="Étude de faisabilité toiture (Moulay Youssef)",
        description="Visite technique préliminaire de l'école à Chefchaouen.",
        projet_id=p5.id,
        responsable_id=entreprise.id,
        valideur_id=coordinateur.id,
        date_creation=now - timedelta(days=4),
        echeance=today + timedelta(days=12),
        statut="En cours",
        est_jalon=False,
    )
    t5_2 = Tache(
        titre="Validation budget programme Chefchaouen",
        description="Passage en commission budgétaire régionale.",
        projet_id=p5.id,
        responsable_id=financeur.id,
        valideur_id=coordinateur.id,
        date_creation=now - timedelta(days=3),
        echeance=today + timedelta(days=28),
        statut="À faire",
        est_jalon=True,
    )

    db.add_all([t1_1, t1_2, t1_3, t2_1, t2_2, t2_3, t3_1, t3_2, t3_3, t4_1, t4_2, t4_3, t5_1, t5_2])
    db.flush()

    # 5. Blocages (ouverts anciens, ouverts récents, et résolus pour calcul du délai moyen)
    b1 = Blocage(
        description="Pièce justificative d'étanchéité toiture manquante : la commune attend l'envoi par l'entreprise, l'entreprise attend une demande officielle de la commune.",
        tache_id=t1_2.id,
        signale_par_id=coordinateur.id,
        acteur_attendu_id=entreprise.id,
        action_attendue="Arbitrer la responsabilité unique et déposer l'attestation d'étanchéité signée.",
        priorite="Urgente",
        date_ouverture=now - timedelta(days=8),  # Blocage ancien (> 5 jours)
        statut="Ouvert",
    )
    b2 = Blocage(
        description="Absence de notification écrite de la modification du point de raccordement BT au distributeur.",
        tache_id=t3_2.id,
        signale_par_id=distributeur.id,
        acteur_attendu_id=commune_tetouan.id,
        action_attendue="Transmettre la décision validée de modification du schéma de raccordement.",
        priorite="Urgente",
        date_ouverture=now - timedelta(days=6),
        statut="Ouvert",
    )
    b3 = Blocage(
        description="Accès au local TGBT restreint durant les examens blancs de l'établissement.",
        tache_id=t2_3.id,
        signale_par_id=entreprise.id,
        acteur_attendu_id=commune_tanger.id,
        action_attendue="Fournir un créneau d'intervention sécurisé hors heures de cours.",
        priorite="Haute",
        date_ouverture=now - timedelta(days=2),
        statut="Ouvert",
    )
    b4 = Blocage(
        description="Retard sur l'attestation de conformité électrique initiale (Al Massira).",
        tache_id=t4_2.id,
        signale_par_id=distributeur.id,
        acteur_attendu_id=entreprise.id,
        action_attendue="Transmettre le rapport de mesures d'isolement.",
        priorite="Normale",
        date_ouverture=now - timedelta(days=28),
        date_resolution=now - timedelta(days=25),  # 3.0 jours
        statut="Résolu",
        commentaire_resolution="Rapport de mesures transmis et validé par le distributeur.",
    )
    b5 = Blocage(
        description="Clarification de la ligne budgétaire onduleurs pour Al Idrissi.",
        tache_id=t1_1.id,
        signale_par_id=financeur.id,
        acteur_attendu_id=coordinateur.id,
        action_attendue="Fournir le devis comparatif mis à jour.",
        priorite="Normale",
        date_ouverture=now - timedelta(days=26),
        date_resolution=now - timedelta(days=22),  # 4.0 jours
        statut="Résolu",
        commentaire_resolution="Devis validé en comité technique.",
    )
    b6 = Blocage(
        description="Plan de masse cadastral manquant pour le collège Ibn Battouta.",
        tache_id=t2_1.id,
        signale_par_id=entreprise.id,
        acteur_attendu_id=commune_tanger.id,
        action_attendue="Mettre à disposition le plan cadastral actualisé.",
        priorite="Haute",
        date_ouverture=now - timedelta(days=19),
        date_resolution=now - timedelta(days=17),  # 2.0 jours
        statut="Résolu",
        commentaire_resolution="Plan transmis au format PDF par les services techniques.",
    )

    db.add_all([b1, b2, b3, b4, b5, b6])
    db.flush()

    # 6. Décisions (reçues et en attente — incluant SCÉNARIO 3)
    d1 = Decision(
        objet="Validation de l'enveloppe budgétaire – École Al Idrissi (320 000 MAD)",
        contenu="Accord officiel de financement de la Direction régionale pour la phase 1.",
        projet_id=p1.id,
        tache_id=t1_1.id,
        emetteur_id=financeur.id,
        destinataire_id=coordinateur.id,
        date_emission=now - timedelta(days=24),
        date_reception=now - timedelta(days=23),
        statut_reception="Reçue",
    )
    d2 = Decision(
        objet="Autorisation d'implantation modifiée – Raccordement Lycée Tariq Ibn Ziyad",
        contenu="Scénario 3 : La commune de Tétouan a accepté la modification d'emplacement du coffret de raccordement, mais la décision n'a pas encore été réceptionnée par le distributeur.",
        projet_id=p3.id,
        tache_id=t3_2.id,
        emetteur_id=commune_tetouan.id,
        destinataire_id=distributeur.id,
        date_emission=now - timedelta(days=9),
        date_reception=None,
        statut_reception="En attente",  # SCÉNARIO 3 : Jamais transmise / non réceptionnée !
    )
    d3 = Decision(
        objet="Demande de validation du planning d'intervention scolaire – Ibn Battouta",
        contenu="Proposition de créneau week-end pour éviter toute perturbation des cours.",
        projet_id=p2.id,
        tache_id=t2_3.id,
        emetteur_id=entreprise.id,
        destinataire_id=commune_tanger.id,
        date_emission=now - timedelta(days=3),
        date_reception=None,
        statut_reception="En attente",
    )
    d4 = Decision(
        objet="Procès-verbal de réception définitive – École Al Massira",
        contenu="Installation conforme, autorisation de mandatement du solde.",
        projet_id=p4.id,
        tache_id=t4_3.id,
        emetteur_id=coordinateur.id,
        destinataire_id=financeur.id,
        date_emission=now - timedelta(days=8),
        date_reception=now - timedelta(days=7),
        statut_reception="Reçue",
    )

    db.add_all([d1, d2, d3, d4])
    db.flush()

    # 7. Audit Logs initiaux
    audits = [
        AuditLog(
            user_id=users[0].id,
            user_name=users[0].full_name,
            user_role=users[0].role,
            action="CREATE",
            entity_type="Projet",
            entity_id=p1.id,
            entity_label=p1.nom,
            details="Initialisation du projet pilote École Al Idrissi – Tanger (données simulées).",
            created_at=now - timedelta(days=35),
        ),
        AuditLog(
            user_id=users[1].id,
            user_name=users[1].full_name,
            user_role=users[1].role,
            action="CREATE",
            entity_type="Décision",
            entity_id=d1.id,
            entity_label=d1.objet,
            details="Décision budgétaire émise par la Direction régionale.",
            created_at=now - timedelta(days=24),
        ),
        AuditLog(
            user_id=users[3].id,
            user_name=users[3].full_name,
            user_role=users[3].role,
            action="RESOLVE",
            entity_type="Blocage",
            entity_id=b4.id,
            entity_label="Blocage #4 (Al Massira)",
            details="Blocage résolu en 3,0 jours après transmission du rapport d'isolement.",
            created_at=now - timedelta(days=25),
        ),
        AuditLog(
            user_id=users[0].id,
            user_name=users[0].full_name,
            user_role=users[0].role,
            action="CREATE",
            entity_type="Blocage",
            entity_id=b1.id,
            entity_label="Blocage #1 (Al Idrissi)",
            details="Signalement d'ambiguïté entre la Commune de Tanger et RifSolar Engineering.",
            created_at=now - timedelta(days=8),
        ),
        AuditLog(
            user_id=users[4].id,
            user_name=users[4].full_name,
            user_role=users[4].role,
            action="CREATE",
            entity_type="Blocage",
            entity_id=b2.id,
            entity_label="Blocage #2 (Lycée Tétouan)",
            details="Signalement d'absence de décision de raccordement reçue.",
            created_at=now - timedelta(days=6),
        ),
    ]
    db.add_all(audits)
    db.commit()

    return {
        "seeded": True,
        "message": "Jeu de données simulées Tanger–Tétouan–Al Hoceïma initialisé avec succès.",
    }
