from datetime import date, datetime
from typing import Literal, Optional
from pydantic import BaseModel, ConfigDict, EmailStr, Field

RoleType = Literal["coordinateur", "financeur", "commune", "entreprise", "distributeur"]
ProjectStatus = Literal["Planifié", "En cours", "En attente", "Terminé", "Bloqué"]
TaskStatus = Literal["À faire", "En cours", "Terminée"]
BlockageStatus = Literal["Ouvert", "Résolu"]
BlockagePriority = Literal["Normale", "Haute", "Urgente"]
DecisionStatus = Literal["En attente", "Reçue"]


# ---------- Acteurs ----------
class ActeurBase(BaseModel):
    nom: str = Field(..., min_length=2, max_length=150)
    type: RoleType
    organisation: str = Field(..., min_length=2, max_length=200)
    contact: str = Field(..., min_length=2, max_length=200)
    role_programme: Optional[str] = None
    attente_principale: Optional[str] = None
    pouvoir_decision: Optional[str] = "Moyen"


class ActeurCreate(ActeurBase):
    pass


class ActeurUpdate(BaseModel):
    nom: Optional[str] = Field(None, min_length=2, max_length=150)
    type: Optional[RoleType] = None
    organisation: Optional[str] = Field(None, min_length=2, max_length=200)
    contact: Optional[str] = Field(None, min_length=2, max_length=200)
    role_programme: Optional[str] = None
    attente_principale: Optional[str] = None
    pouvoir_decision: Optional[str] = None


class ActeurOut(ActeurBase):
    id: int
    created_at: datetime
    nb_taches: int = 0
    nb_blocages_attendus: int = 0

    model_config = ConfigDict(from_attributes=True)


# ---------- Auth & Utilisateurs ----------
class UserBase(BaseModel):
    email: EmailStr
    full_name: str = Field(..., min_length=2, max_length=150)
    role: RoleType
    actor_id: Optional[int] = None


class UserRegister(UserBase):
    password: str = Field(..., min_length=6, max_length=128)


class UserLogin(BaseModel):
    email: EmailStr
    password: str


class UserOut(UserBase):
    id: int
    is_active: bool
    created_at: datetime
    actor_nom: Optional[str] = None

    model_config = ConfigDict(from_attributes=True)


class TokenResponse(BaseModel):
    access_token: str
    token_type: str = "bearer"
    user: UserOut


# ---------- Projets ----------
class ProjetBase(BaseModel):
    nom: str = Field(..., min_length=2, max_length=200)
    programme: str = "Solaire sur les écoles de la région Tanger–Tétouan–Al Hoceïma"
    ecole: Optional[str] = None
    commune_nom: Optional[str] = None
    description: Optional[str] = None
    date_debut: date
    date_fin: date
    statut: ProjectStatus = "Planifié"
    budget_estime: Optional[float] = None


class ProjetCreate(ProjetBase):
    acteur_ids: list[int] = Field(default_factory=list)


class ProjetUpdate(BaseModel):
    nom: Optional[str] = Field(None, min_length=2, max_length=200)
    programme: Optional[str] = None
    ecole: Optional[str] = None
    commune_nom: Optional[str] = None
    description: Optional[str] = None
    date_debut: Optional[date] = None
    date_fin: Optional[date] = None
    statut: Optional[ProjectStatus] = None
    budget_estime: Optional[float] = None
    acteur_ids: Optional[list[int]] = None


class ActeurMini(BaseModel):
    id: int
    nom: str
    type: RoleType
    organisation: str
    contact: str

    model_config = ConfigDict(from_attributes=True)


class ProjetOut(ProjetBase):
    id: int
    created_at: datetime
    acteurs: list[ActeurMini] = Field(default_factory=list)
    avancement_pct: float = 0.0
    nb_taches: int = 0
    nb_taches_terminees: int = 0
    nb_blocages_ouverts: int = 0

    model_config = ConfigDict(from_attributes=True)


# ---------- Tâches ----------
class TacheBase(BaseModel):
    titre: str = Field(..., min_length=2, max_length=200)
    description: Optional[str] = None
    projet_id: int
    responsable_id: Optional[int] = None
    valideur_id: Optional[int] = None
    echeance: date
    statut: TaskStatus = "À faire"
    est_jalon: bool = False
    est_ambigue: bool = False
    acteurs_en_conflit: Optional[str] = None
    note_ambiguite: Optional[str] = None


class TacheCreate(TacheBase):
    pass


class TacheUpdate(BaseModel):
    titre: Optional[str] = Field(None, min_length=2, max_length=200)
    description: Optional[str] = None
    projet_id: Optional[int] = None
    responsable_id: Optional[int] = None
    valideur_id: Optional[int] = None
    echeance: Optional[date] = None
    statut: Optional[TaskStatus] = None
    est_jalon: Optional[bool] = None
    est_ambigue: Optional[bool] = None
    acteurs_en_conflit: Optional[str] = None
    note_ambiguite: Optional[str] = None


class TacheArbitrageRequest(BaseModel):
    responsable_id: int
    valideur_id: Optional[int] = None
    note_arbitrage: Optional[str] = None


class TacheOut(TacheBase):
    id: int
    date_creation: datetime
    date_completion: Optional[date] = None
    projet_nom: Optional[str] = None
    responsable_nom: Optional[str] = None
    responsable_type: Optional[str] = None
    valideur_nom: Optional[str] = None
    est_en_retard: bool = False
    sans_responsable: bool = False
    nb_blocages_ouverts: int = 0

    model_config = ConfigDict(from_attributes=True)


# ---------- Blocages ----------
class BlocageBase(BaseModel):
    description: str = Field(..., min_length=3)
    tache_id: int
    acteur_attendu_id: int
    action_attendue: str = Field(..., min_length=3)
    priorite: BlockagePriority = "Normale"


class BlocageCreate(BlocageBase):
    signale_par_id: Optional[int] = None


class BlocageUpdate(BaseModel):
    description: Optional[str] = None
    acteur_attendu_id: Optional[int] = None
    action_attendue: Optional[str] = None
    priorite: Optional[BlockagePriority] = None


class BlocageResolveRequest(BaseModel):
    commentaire_resolution: Optional[str] = None


class BlocageOut(BlocageBase):
    id: int
    signale_par_id: Optional[int] = None
    date_ouverture: datetime
    date_resolution: Optional[datetime] = None
    statut: BlockageStatus
    commentaire_resolution: Optional[str] = None
    tache_titre: Optional[str] = None
    projet_id: Optional[int] = None
    projet_nom: Optional[str] = None
    signale_par_nom: Optional[str] = None
    acteur_attendu_nom: Optional[str] = None
    acteur_attendu_type: Optional[str] = None
    delai_jours: float = 0.0
    est_ancien: bool = False
    est_urgent: bool = False

    model_config = ConfigDict(from_attributes=True)


# ---------- Décisions ----------
class DecisionBase(BaseModel):
    objet: str = Field(..., min_length=3, max_length=255)
    contenu: Optional[str] = None
    projet_id: int
    tache_id: Optional[int] = None
    emetteur_id: int
    destinataire_id: int


class DecisionCreate(DecisionBase):
    pass


class DecisionUpdate(BaseModel):
    objet: Optional[str] = Field(None, min_length=3, max_length=255)
    contenu: Optional[str] = None
    tache_id: Optional[int] = None
    destinataire_id: Optional[int] = None


class DecisionOut(DecisionBase):
    id: int
    date_emission: datetime
    date_reception: Optional[datetime] = None
    statut_reception: DecisionStatus
    projet_nom: Optional[str] = None
    tache_titre: Optional[str] = None
    emetteur_nom: Optional[str] = None
    destinataire_nom: Optional[str] = None
    delai_attente_jours: float = 0.0

    model_config = ConfigDict(from_attributes=True)


# ---------- Audit ----------
class AuditLogOut(BaseModel):
    id: int
    user_id: Optional[int] = None
    user_name: str
    user_role: str
    action: str
    entity_type: str
    entity_id: Optional[int] = None
    entity_label: Optional[str] = None
    details: Optional[str] = None
    created_at: datetime

    model_config = ConfigDict(from_attributes=True)


# ---------- Alertes & Analytics ----------
class AlertItem(BaseModel):
    id: str
    category: Literal[
        "tache_en_retard",
        "tache_sans_responsable",
        "tache_ambigue",
        "blocage_ouvert",
        "blocage_ancien",
        "decision_non_recue",
        "echeance_proche",
    ]
    severity: Literal["critical", "high", "medium", "info"]
    titre: str
    message: str
    entity_type: str
    entity_id: int
    projet_nom: Optional[str] = None
    acteur_concerne: Optional[str] = None
    date_reference: Optional[str] = None
    route: str
