from typing import Optional
from sqlalchemy.orm import Session

from app.models import AuditLog, User


def log_audit(
    db: Session,
    *,
    user: Optional[User],
    action: str,
    entity_type: str,
    entity_id: Optional[int] = None,
    entity_label: Optional[str] = None,
    details: Optional[str] = None,
    user_name_fallback: str = "Système",
    user_role_fallback: str = "coordinateur",
) -> AuditLog:
    """Enregistre une trace d'audit persistante en base PostgreSQL."""
    entry = AuditLog(
        user_id=user.id if user else None,
        user_name=user.full_name if user else user_name_fallback,
        user_role=user.role if user else user_role_fallback,
        action=action,
        entity_type=entity_type,
        entity_id=entity_id,
        entity_label=entity_label,
        details=details,
    )
    db.add(entry)
    return entry
