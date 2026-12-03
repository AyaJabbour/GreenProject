from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session, joinedload

from app.audit import log_audit
from app.auth import (
    create_access_token,
    get_current_user,
    hash_password,
    require_roles,
    verify_password,
)
from app.database import get_db
from app.models import Acteur, User
from app.schemas import TokenResponse, UserLogin, UserOut, UserRegister

router = APIRouter(prefix="/api/auth", tags=["Authentification & Utilisateurs"])


def _serialize_user(user: User) -> UserOut:
    return UserOut(
        id=user.id,
        email=user.email,
        full_name=user.full_name,
        role=user.role,
        actor_id=user.actor_id,
        is_active=user.is_active,
        created_at=user.created_at,
        actor_nom=user.actor.nom if user.actor else None,
    )


@router.post("/register", response_model=TokenResponse, status_code=status.HTTP_201_CREATED)
def register(payload: UserRegister, db: Session = Depends(get_db)):
    """Créer un compte utilisateur et générer un jeton JWT."""
    existing = db.query(User).filter(User.email == payload.email.lower()).first()
    if existing:
        raise HTTPException(status_code=400, detail="Un compte existe déjà avec cet e-mail.")

    actor_id = payload.actor_id
    if actor_id is None:
        # Associe automatiquement un acteur correspondant au rôle s'il existe, ou en crée un léger
        matching_actor = db.query(Acteur).filter(Acteur.type == payload.role).first()
        if matching_actor:
            actor_id = matching_actor.id

    user = User(
        email=payload.email.lower(),
        full_name=payload.full_name.strip(),
        hashed_password=hash_password(payload.password),
        role=payload.role,
        actor_id=actor_id,
    )
    db.add(user)
    db.flush()

    log_audit(
        db,
        user=user,
        action="SIGNUP",
        entity_type="Utilisateur",
        entity_id=user.id,
        entity_label=user.full_name,
        details=f"Création du compte ({user.role}) pour {user.email}.",
    )
    db.commit()
    db.refresh(user)

    token = create_access_token({"sub": str(user.id), "role": user.role})
    return TokenResponse(access_token=token, user=_serialize_user(user))


@router.post("/login", response_model=TokenResponse)
def login(payload: UserLogin, db: Session = Depends(get_db)):
    """Authentifier un utilisateur par e-mail et mot de passe."""
    user = (
        db.query(User)
        .options(joinedload(User.actor))
        .filter(User.email == payload.email.lower())
        .first()
    )
    if not user or not verify_password(payload.password, user.hashed_password):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="E-mail ou mot de passe incorrect.",
        )
    if not user.is_active:
        raise HTTPException(status_code=403, detail="Ce compte est désactivé.")

    log_audit(
        db,
        user=user,
        action="LOGIN",
        entity_type="Utilisateur",
        entity_id=user.id,
        entity_label=user.full_name,
        details=f"Connexion réussie avec le rôle {user.role}.",
    )
    db.commit()

    token = create_access_token({"sub": str(user.id), "role": user.role})
    return TokenResponse(access_token=token, user=_serialize_user(user))


@router.get("/me", response_model=UserOut)
def get_me(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """Retourne le profil de l'utilisateur authentifié."""
    user = (
        db.query(User)
        .options(joinedload(User.actor))
        .filter(User.id == current_user.id)
        .first()
    )
    return _serialize_user(user)


@router.get("/users", response_model=list[UserOut])
def list_users(
    current_user: User = Depends(require_roles(["coordinateur"])),
    db: Session = Depends(get_db),
):
    """Liste des utilisateurs (réservé au coordinateur)."""
    users = db.query(User).options(joinedload(User.actor)).order_by(User.id).all()
    return [_serialize_user(u) for u in users]


@router.patch("/users/{user_id}/role", response_model=UserOut)
def update_user_role(
    user_id: int,
    role: str,
    current_user: User = Depends(require_roles(["coordinateur"])),
    db: Session = Depends(get_db),
):
    """Permet au coordinateur de modifier le rôle d'un utilisateur."""
    valid_roles = {"coordinateur", "financeur", "commune", "entreprise", "distributeur"}
    if role not in valid_roles:
        raise HTTPException(status_code=400, detail="Rôle invalide.")

    user = db.query(User).options(joinedload(User.actor)).filter(User.id == user_id).first()
    if not user:
        raise HTTPException(status_code=404, detail="Utilisateur introuvable.")

    old_role = user.role
    user.role = role
    log_audit(
        db,
        user=current_user,
        action="UPDATE",
        entity_type="Utilisateur",
        entity_id=user.id,
        entity_label=user.full_name,
        details=f"Changement de rôle : {old_role} -> {role}.",
    )
    db.commit()
    db.refresh(user)
    return _serialize_user(user)
