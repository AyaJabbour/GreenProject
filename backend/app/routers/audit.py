from typing import Optional
from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from app.auth import get_current_user
from app.database import get_db
from app.models import AuditLog, User
from app.schemas import AuditLogOut

router = APIRouter(prefix="/api/audit", tags=["Historique & Traçabilité"])


@router.get("", response_model=list[AuditLogOut])
def list_audit_logs(
    entity_type: Optional[str] = None,
    action: Optional[str] = None,
    user_role: Optional[str] = None,
    limit: int = 100,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    query = db.query(AuditLog)
    if entity_type:
        query = query.filter(AuditLog.entity_type == entity_type)
    if action:
        query = query.filter(AuditLog.action == action)
    if user_role:
        query = query.filter(AuditLog.user_role == user_role)

    return query.order_by(AuditLog.created_at.desc()).limit(min(limit, 300)).all()
