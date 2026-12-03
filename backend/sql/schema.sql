-- GreenProject : Script de création du schéma PostgreSQL
-- Conforme aux entités UML et exigences fonctionnelles du cahier des charges
-- Programme de démonstration : Solaire sur les écoles de la région Tanger–Tétouan–Al Hoceïma

CREATE TABLE IF NOT EXISTS acteurs (
    id SERIAL PRIMARY KEY,
    nom VARCHAR(150) NOT NULL,
    type VARCHAR(50) NOT NULL CHECK (type IN ('coordinateur', 'financeur', 'commune', 'entreprise', 'distributeur')),
    organisation VARCHAR(200) NOT NULL,
    contact VARCHAR(200) NOT NULL,
    role_programme VARCHAR(255),
    attente_principale VARCHAR(255),
    pouvoir_decision VARCHAR(50) DEFAULT 'Moyen',
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS users (
    id SERIAL PRIMARY KEY,
    email VARCHAR(200) NOT NULL UNIQUE,
    full_name VARCHAR(150) NOT NULL,
    hashed_password VARCHAR(255) NOT NULL,
    role VARCHAR(50) NOT NULL CHECK (role IN ('coordinateur', 'financeur', 'commune', 'entreprise', 'distributeur')),
    actor_id INTEGER REFERENCES acteurs(id) ON DELETE SET NULL,
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS projets (
    id SERIAL PRIMARY KEY,
    nom VARCHAR(200) NOT NULL,
    programme VARCHAR(255) NOT NULL DEFAULT 'Solaire sur les écoles de la région Tanger–Tétouan–Al Hoceïma',
    ecole VARCHAR(200),
    commune_nom VARCHAR(150),
    description TEXT,
    date_debut DATE NOT NULL,
    date_fin DATE NOT NULL,
    statut VARCHAR(50) NOT NULL DEFAULT 'Planifié' CHECK (statut IN ('Planifié', 'En cours', 'En attente', 'Terminé', 'Bloqué')),
    budget_estime DOUBLE PRECISION,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS projet_acteurs (
    projet_id INTEGER NOT NULL REFERENCES projets(id) ON DELETE CASCADE,
    acteur_id INTEGER NOT NULL REFERENCES acteurs(id) ON DELETE CASCADE,
    PRIMARY KEY (projet_id, acteur_id)
);

CREATE TABLE IF NOT EXISTS taches (
    id SERIAL PRIMARY KEY,
    titre VARCHAR(200) NOT NULL,
    description TEXT,
    projet_id INTEGER NOT NULL REFERENCES projets(id) ON DELETE CASCADE,
    responsable_id INTEGER REFERENCES acteurs(id) ON DELETE SET NULL,
    valideur_id INTEGER REFERENCES acteurs(id) ON DELETE SET NULL,
    date_creation TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    echeance DATE NOT NULL,
    statut VARCHAR(50) NOT NULL DEFAULT 'À faire' CHECK (statut IN ('À faire', 'En cours', 'Terminée')),
    est_jalon BOOLEAN NOT NULL DEFAULT FALSE,
    date_completion DATE,
    est_ambigue BOOLEAN NOT NULL DEFAULT FALSE,
    acteurs_en_conflit VARCHAR(255),
    note_ambiguite TEXT
);

CREATE TABLE IF NOT EXISTS blocages (
    id SERIAL PRIMARY KEY,
    description TEXT NOT NULL,
    tache_id INTEGER NOT NULL REFERENCES taches(id) ON DELETE CASCADE,
    signale_par_id INTEGER REFERENCES acteurs(id) ON DELETE SET NULL,
    acteur_attendu_id INTEGER NOT NULL REFERENCES acteurs(id) ON DELETE RESTRICT,
    action_attendue TEXT NOT NULL,
    priorite VARCHAR(30) NOT NULL DEFAULT 'Normale' CHECK (priorite IN ('Normale', 'Haute', 'Urgente')),
    date_ouverture TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    date_resolution TIMESTAMP WITH TIME ZONE,
    statut VARCHAR(30) NOT NULL DEFAULT 'Ouvert' CHECK (statut IN ('Ouvert', 'Résolu')),
    commentaire_resolution TEXT
);

CREATE TABLE IF NOT EXISTS decisions (
    id SERIAL PRIMARY KEY,
    objet VARCHAR(255) NOT NULL,
    contenu TEXT,
    projet_id INTEGER NOT NULL REFERENCES projets(id) ON DELETE CASCADE,
    tache_id INTEGER REFERENCES taches(id) ON DELETE SET NULL,
    emetteur_id INTEGER NOT NULL REFERENCES acteurs(id) ON DELETE RESTRICT,
    destinataire_id INTEGER NOT NULL REFERENCES acteurs(id) ON DELETE RESTRICT,
    date_emission TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    date_reception TIMESTAMP WITH TIME ZONE,
    statut_reception VARCHAR(30) NOT NULL DEFAULT 'En attente' CHECK (statut_reception IN ('En attente', 'Reçue'))
);

CREATE TABLE IF NOT EXISTS audit_logs (
    id SERIAL PRIMARY KEY,
    user_id INTEGER REFERENCES users(id) ON DELETE SET NULL,
    user_name VARCHAR(150) NOT NULL,
    user_role VARCHAR(50) NOT NULL,
    action VARCHAR(50) NOT NULL,
    entity_type VARCHAR(50) NOT NULL,
    entity_id INTEGER,
    entity_label VARCHAR(255),
    details TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_taches_projet ON taches(projet_id);
CREATE INDEX IF NOT EXISTS idx_taches_responsable ON taches(responsable_id);
CREATE INDEX IF NOT EXISTS idx_blocages_tache ON blocages(tache_id);
CREATE INDEX IF NOT EXISTS idx_blocages_statut ON blocages(statut);
CREATE INDEX IF NOT EXISTS idx_decisions_projet ON decisions(projet_id);
CREATE INDEX IF NOT EXISTS idx_decisions_statut ON decisions(statut_reception);
CREATE INDEX IF NOT EXISTS idx_audit_created_at ON audit_logs(created_at DESC);
