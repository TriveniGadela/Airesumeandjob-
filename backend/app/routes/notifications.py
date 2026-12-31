from datetime import datetime, timezone
from fastapi import APIRouter, Depends, HTTPException
from app.database import get_db
from app.utils.security import get_current_user, parse_object_id

router = APIRouter(prefix="/api/notifications", tags=["Notifications"])


async def create_notification(
    user_id: str,
    title: str,
    message: str,
    notif_type: str = "info",
    job_id: str | None = None,
):
    db = get_db()
    doc = {
        "user_id": str(user_id),
        "title": title,
        "message": message,
        "type": notif_type,
        "job_id": job_id,
        "is_read": False,
        "created_at": datetime.now(timezone.utc).isoformat(),
    }
    res = await db.notifications.insert_one(doc)
    return str(res.inserted_id)


@router.get("/")
async def list_notifications(current_user: dict = Depends(get_current_user)):
    db = get_db()
    rows = (
        await db.notifications.find({"user_id": str(current_user["id"])})
        .sort("created_at", -1)
        .to_list(length=50)
    )
    for row in rows:
        row["id"] = str(row.pop("_id"))
    return rows


@router.patch("/{notification_id}/read")
async def mark_notification_read(
    notification_id: str,
    current_user: dict = Depends(get_current_user),
):
    oid = parse_object_id(notification_id, "notification ID")
    db = get_db()
    res = await db.notifications.update_one(
        {"_id": oid, "user_id": str(current_user["id"])},
        {"$set": {"is_read": True}},
    )
    if res.matched_count == 0:
        raise HTTPException(status_code=404, detail="Notification not found")
    return {"ok": True}


@router.patch("/read-all")
async def mark_all_notifications_read(current_user: dict = Depends(get_current_user)):
    db = get_db()
    await db.notifications.update_many(
        {"user_id": str(current_user["id"])},
        {"$set": {"is_read": True}},
    )
    return {"ok": True}
