from datetime import date, timedelta


def _login(client, email: str, password: str = "Demo2026!") -> dict:
    resp = client.post("/api/auth/login", json={"email": email, "password": password})
    assert resp.status_code == 200, resp.text
    data = resp.json()
    return {"Authorization": f"Bearer {data['access_token']}"}


def test_health_and_unauthenticated_protection(client):
    r = client.get("/api/health")
    assert r.status_code == 200
    assert r.json()["status"] == "ok"

    # Routes protégées
    assert client.get("/api/dashboard").status_code == 401
    assert client.get("/api/projets").status_code == 401


def test_register_and_login_roles(client):
    reg = client.post(
        "/api/auth/register",
        json={
            "email": "nouveau.commune@greenproject.sim",
            "full_name": "Test Commune",
            "password": "Password123!",
            "role": "commune",
        },
    )
    assert reg.status_code == 201, reg.text
    token = reg.json()["access_token"]
    headers = {"Authorization": f"Bearer {token}"}

    me = client.get("/api/auth/me", headers=headers)
    assert me.status_code == 200
    assert me.json()["role"] == "commune"

    # Une commune ne peut pas créer un projet (réservé au coordinateur)
    deny = client.post(
        "/api/projets",
        headers=headers,
        json={
            "nom": "Projet Refusé",
            "date_debut": date.today().isoformat(),
            "date_fin": (date.today() + timedelta(days=10)).isoformat(),
        },
    )
    assert deny.status_code == 403


def test_dashboard_kpis_and_three_performance_indicators(client):
    headers = _login(client, "coordinateur@greenproject.sim")
    resp = client.get("/api/dashboard", headers=headers)
    assert resp.status_code == 200, resp.text
    data = resp.json()

    kpis = data["kpis"]
    assert kpis["total_projets"] >= 5
    assert kpis["total_taches"] >= 14
    assert kpis["taches_sans_responsable"] >= 1
    assert kpis["taches_en_retard"] >= 1
    assert kpis["taches_ambigues"] >= 1
    assert kpis["blocages_ouverts"] >= 1
    assert kpis["decisions_en_attente"] >= 1

    ind = data["indicateurs"]
    # Indicateur 1 < 100 car tâche sans responsable présente
    assert 0 < ind["proportion_taches_attribuees"]["valeur"] < 100
    # Indicateur 2 calculé en jours depuis les blocages résolus
    assert ind["delai_moyen_blocages"]["valeur"] is not None
    assert ind["delai_moyen_blocages"]["valeur"] > 0
    # Indicateur 3 respect des jalons
    assert ind["respect_jalons"]["valeur"] is not None


def test_three_mandatory_scenarios_workflow(client):
    coord_headers = _login(client, "coordinateur@greenproject.sim")
    dist_headers = _login(client, "distributeur@greenproject.sim")

    # Vérifier que les 3 conflits sont initialement actifs
    scen = client.get("/api/scenarios", headers=coord_headers).json()
    assert len(scen["scenarios"]) == 3
    assert all(s["etat"] == "conflit_actif" for s in scen["scenarios"])

    # Scénario 1 : Arbitrer la tâche ambiguë -> désigner un responsable unique
    ambigue_id = scen["scenarios"][0]["elements"][0]["id"]
    acteurs = client.get("/api/acteurs", headers=coord_headers).json()
    entreprise = next(a for a in acteurs if a["type"] == "entreprise")
    arb = client.post(
        f"/api/taches/{ambigue_id}/arbitrer",
        headers=coord_headers,
        json={"responsable_id": entreprise["id"], "note_arbitrage": "Responsable unique confirmé"},
    )
    assert arb.status_code == 200
    assert arb.json()["est_ambigue"] is False

    # Scénario 2 : Attribuer un responsable à la tâche sans responsable
    sans_resp_id = scen["scenarios"][1]["elements"][0]["id"]
    assign = client.put(
        f"/api/taches/{sans_resp_id}",
        headers=coord_headers,
        json={"responsable_id": entreprise["id"]},
    )
    assert assign.status_code == 200
    assert assign.json()["sans_responsable"] is False

    # Scénario 3 : Le distributeur accuse réception de la décision en attente
    dec_id = scen["scenarios"][2]["elements"][0]["decision_id"]
    ack = client.post(f"/api/decisions/{dec_id}/accuser-reception", headers=dist_headers)
    assert ack.status_code == 200
    assert ack.json()["statut_reception"] == "Reçue"

    # Vérifier que les 3 scénarios passent à 'resolu'
    scen_after = client.get("/api/scenarios", headers=coord_headers).json()
    assert all(s["etat"] == "resolu" for s in scen_after["scenarios"])
    assert scen_after["indicateurs"]["proportion_taches_attribuees"]["valeur"] == 100.0

    # Vérifier la traçabilité dans l'audit log
    audits = client.get("/api/audit", headers=coord_headers).json()
    assert any(a["action"] == "ASSIGN" for a in audits)
    assert any(a["action"] == "ACKNOWLEDGE" for a in audits)


def test_projects_crud_and_blockage_resolution(client):
    coord_headers = _login(client, "coordinateur@greenproject.sim")
    entreprise_headers = _login(client, "entreprise@greenproject.sim")

    acteurs = client.get("/api/acteurs", headers=coord_headers).json()
    entreprise_id = next(a for a in acteurs if a["type"] == "entreprise")["id"]
    commune_id = next(a for a in acteurs if a["type"] == "commune")["id"]

    # Créer un projet
    proj_resp = client.post(
        "/api/projets",
        headers=coord_headers,
        json={
            "nom": "Solaire École Test Larache",
            "ecole": "École Larache Centre",
            "commune_nom": "Larache",
            "description": "Projet de test automatisé",
            "date_debut": date.today().isoformat(),
            "date_fin": (date.today() + timedelta(days=30)).isoformat(),
            "statut": "En cours",
            "acteur_ids": [entreprise_id, commune_id],
        },
    )
    assert proj_resp.status_code == 201
    proj_id = proj_resp.json()["id"]

    # Créer une tâche
    task_resp = client.post(
        "/api/taches",
        headers=coord_headers,
        json={
            "titre": "Pose coffret AC",
            "projet_id": proj_id,
            "responsable_id": entreprise_id,
            "valideur_id": commune_id,
            "echeance": (date.today() + timedelta(days=5)).isoformat(),
            "statut": "En cours",
            "est_jalon": True,
        },
    )
    assert task_resp.status_code == 201
    task_id = task_resp.json()["id"]

    # Signaler un blocage (tout acteur peut signaler)
    bloc_resp = client.post(
        "/api/blocages",
        headers=entreprise_headers,
        json={
            "description": "Attente clé du local technique",
            "tache_id": task_id,
            "acteur_attendu_id": commune_id,
            "action_attendue": "Remettre la clé d'accès au local TGBT",
            "priorite": "Haute",
        },
    )
    assert bloc_resp.status_code == 201
    bloc_id = bloc_resp.json()["id"]

    # L'entreprise n'est pas l'acteur attendu -> 403 lors de la résolution
    deny_res = client.post(f"/api/blocages/{bloc_id}/resoudre", headers=entreprise_headers, json={})
    assert deny_res.status_code == 403

    # Le coordinateur peut résoudre le blocage
    ok_res = client.post(
        f"/api/blocages/{bloc_id}/resoudre",
        headers=coord_headers,
        json={"commentaire_resolution": "Clé remise au chef de chantier."},
    )
    assert ok_res.status_code == 200
    assert ok_res.json()["statut"] == "Résolu"

    # Supprimer le projet de test
    del_resp = client.delete(f"/api/projets/{proj_id}", headers=coord_headers)
    assert del_resp.status_code == 204
