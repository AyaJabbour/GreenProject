from datetime import date, datetime, timezone
from sqlalchemy import (
    Boolean,
    Column,
    Date,
    DateTime,
    Float,
    ForeignKey,
    Integer,
    String,
    Table,
    Text,
)
from sqlalchemy.orm import relationship

from app.database import Base

# Table d'association N:M entre Projets et Acteurs
projet_acteurs = Table(
    "projet_acteurs",
    Base.metadata,
    Column("projet_id", Integer, ForeignKey("projets.id", ondelete="CASCADE"), primary_key=True),
    Column("acteur_id", Integer, ForeignKey("acteurs.id", ondelete="CASCADE"), primary_key=True),
)


def utcnow() -> datetime:
    return datetime.now(timezone.utc)


class Acteur(Base):
    """Partie prenante du programme bas-carbone."""

    __tablename__ = "acteurs"

    id = Column(Integer, primary_key=True, index=True)
    nom = Column(String(150), nullable=False)
    type = Column(String(50), nullable=False)  # coordinateur, financeur, commune, entreprise, distributeur
    organisation = Column(String(200), nullable=False)
    contact = Column(String(200), nullable=False)
    role_programme = Column(String(255), nullable=True)
    attente_principale = Column(String(255), nullable=True)
    pouvoir_decision = Column(String(50), default="Moyen")
    created_at = Column(DateTime(timezone=True), default=utcnow)

    users = relationship("User", back_populates="actor")
    projets = relationship("Projet", secondary=projet_acteurs, back_populates="acteurs")
    taches_responsable = relationship(
        "Tache", foreign_keys="Tache.responsable_id", back_populates="responsable"
    )
    taches_valideur = relationship(
        "Tache", foreign_keys="Tache.valideur_id", back_populates="valideur"
    )
    blocages_attendus = relationship(
        "Blocage", foreign_keys="Blocage.acteur_attendu_id", back_populates="acteur_attendu"
    )
    blocages_signales = relationship(
        "Blocage", foreign_keys="Blocage.signale_par_id", back_populates="signale_par"
    )
    decisions_emises = relationship(
        "Decision", foreign_keys="Decision.emetteur_id", back_populates="emetteur"
    )
    decisions_recues = relationship(
        "Decision", foreign_keys="Decision.destinataire_id", back_populates="destinataire"
    )


class User(Base):
    """Compte utilisateur authentifié avec rôle métier."""

    __tablename__ = "users"

    id = Column(Integer, primary_key=True, index=True)
    email = Column(String(200), unique=True, index=True, nullable=False)
    full_name = Column(String(150), nullable=False)
    hashed_password = Column(String(255), nullable=False)
    role = Column(String(50), nullable=False)  # coordinateur, financeur, commune, entreprise, distributeur
    actor_id = Column(Integer, ForeignKey("acteurs.id", ondelete="SET NULL"), nullable=True)
    is_active = Column(Boolean, default=True, nullable=False)
    created_at = Column(DateTime(timezone=True), default=utcnow)

    actor = relationship("Acteur", back_populates="users")


class Projet(Base):
    """Projet d'installation solaire rattaché au programme régional."""

    __tablename__ = "projets"

    id = Column(Integer, primary_key=True, index=True)
    nom = Column(String(200), nullable=False)
    programme = Column(
        String(255),
        nullable=False,
        default="Solaire sur les écoles de la région Tanger–Tétouan–Al Hoceïma",
    )
    ecole = Column(String(200), nullable=True)
    commune_nom = Column(String(150), nullable=True)
    description = Column(Text, nullable=True)
    date_debut = Column(Date, nullable=False)
    date_fin = Column(Date, nullable=False)
    statut = Column(String(50), nullable=False, default="Planifié")
    budget_estime = Column(Float, nullable=True)
    created_at = Column(DateTime(timezone=True), default=utcnow)

    acteurs = relationship("Acteur", secondary=projet_acteurs, back_populates="projets")
    taches = relationship("Tache", back_populates="projet", cascade="all, delete-orphan")
    decisions = relationship("Decision", back_populates="projet", cascade="all, delete-orphan")


class Tache(Base):
    """Tâche rattachée à un projet, avec responsable unique, valideur et jalon."""

    __tablename__ = "taches"

    id = Column(Integer, primary_key=True, index=True)
    titre = Column(String(200), nullable=False)
    description = Column(Text, nullable=True)
    projet_id = Column(Integer, ForeignKey("projets.id", ondelete="CASCADE"), nullable=False, index=True)
    responsable_id = Column(Integer, ForeignKey("acteurs.id", ondelete="SET NULL"), nullable=True, index=True)
    valideur_id = Column(Integer, ForeignKey("acteurs.id", ondelete="SET NULL"), nullable=True)
    date_creation = Column(DateTime(timezone=True), default=utcnow)
    echeance = Column(Date, nullable=False)
    statut = Column(String(50), nullable=False, default="À faire")  # À faire, En cours, Terminée
    est_jalon = Column(Boolean, default=False, nullable=False)
    date_completion = Column(Date, nullable=True)
    est_ambigue = Column(Boolean, default=False, nullable=False)
    acteurs_en_conflit = Column(String(255), nullable=True)
    note_ambiguite = Column(Text, nullable=True)

    projet = relationship("Projet", back_populates="taches")
    responsable = relationship("Acteur", foreign_keys=[responsable_id], back_populates="taches_responsable")
    valideur = relationship("Acteur", foreign_keys=[valideur_id], back_populates="taches_valideur")
    blocages = relationship("Blocage", back_populates="tache", cascade="all, delete-orphan")
    decisions = relationship("Decision", back_populates="tache")

    @property
    def sans_responsable(self) -> bool:
        return self.responsable_id is None

    @property
    def est_en_retard(self) -> bool:
        return self.statut != "Terminée" and self.echeance < date.today()


class Blocage(Base):
    """Blocage rendant visibles les retards et l'acteur attendu."""

    __tablename__ = "blocages"

    id = Column(Integer, primary_key=True, index=True)
    description = Column(Text, nullable=False)
    tache_id = Column(Integer, ForeignKey("taches.id", ondelete="CASCADE"), nullable=False, index=True)
    signale_par_id = Column(Integer, ForeignKey("acteurs.id", ondelete="SET NULL"), nullable=True)
    acteur_attendu_id = Column(Integer, ForeignKey("acteurs.id", ondelete="RESTRICT"), nullable=False)
    action_attendue = Column(Text, nullable=False)
    priorite = Column(String(30), nullable=False, default="Normale")  # Normale, Haute, Urgente
    date_ouverture = Column(DateTime(timezone=True), default=utcnow, nullable=False)
    date_resolution = Column(DateTime(timezone=True), nullable=True)
    statut = Column(String(30), nullable=False, default="Ouvert", index=True)  # Ouvert, Résolu
    commentaire_resolution = Column(Text, nullable=True)

    tache = relationship("Tache", back_populates="blocages")
    signale_par = relationship("Acteur", foreign_keys=[signale_par_id], back_populates="blocages_signales")
    acteur_attendu = relationship("Acteur", foreign_keys=[acteur_attendu_id], back_populates="blocages_attendus")


class Decision(Base):
    """Décision formelle émise et accusée entre acteurs d'un projet."""

    __tablename__ = "decisions"

    id = Column(Integer, primary_key=True, index=True)
    objet = Column(String(255), nullable=False)
    contenu = Column(Text, nullable=True)
    projet_id = Column(Integer, ForeignKey("projets.id", ondelete="CASCADE"), nullable=False, index=True)
    tache_id = Column(Integer, ForeignKey("taches.id", ondelete="SET NULL"), nullable=True)
    emetteur_id = Column(Integer, ForeignKey("acteurs.id", ondelete="RESTRICT"), nullable=False)
    destinataire_id = Column(Integer, ForeignKey("acteurs.id", ondelete="RESTRICT"), nullable=False)
    date_emission = Column(DateTime(timezone=True), default=utcnow, nullable=False)
    date_reception = Column(DateTime(timezone=True), nullable=True)
    statut_reception = Column(String(30), nullable=False, default="En attente", index=True)  # En attente, Reçue

    projet = relationship("Projet", back_populates="decisions")
    tache = relationship("Tache", back_populates="decisions")
    emetteur = relationship("Acteur", foreign_keys=[emetteur_id], back_populates="decisions_emises")
    destinataire = relationship("Acteur", foreign_keys=[destinataire_id], back_populates="decisions_recues")


class AuditLog(Base):
    """Journal d'audit pour la traçabilité (qui a modifié quoi et quand)."""

    __tablename__ = "audit_logs"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id", ondelete="SET NULL"), nullable=True)
    user_name = Column(String(150), nullable=False)
    user_role = Column(String(50), nullable=False)
    action = Column(String(50), nullable=False)
    entity_type = Column(String(50), nullable=False)
    entity_id = Column(Integer, nullable=True)
    entity_label = Column(String(255), nullable=True)
    details = Column(Text, nullable=True)
    created_at = Column(DateTime(timezone=True), default=utcnow, index=True)
