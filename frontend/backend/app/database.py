from motor.motor_asyncio import AsyncIOMotorClient, AsyncIOMotorDatabase
from app.config import settings

client: AsyncIOMotorClient | None = None
db: AsyncIOMotorDatabase | None = None

async def connect_to_mongo() -> None:
    global client, db
    client = AsyncIOMotorClient(settings.mongodb_uri)
    db = client[settings.mongodb_db_name]

    await db.users.create_index("email", unique=True)
    await db.resumes.create_index("user_id", unique=True)
    await db.jobs.create_index([("status", 1), ("created_at", -1)])
    await db.applications.create_index([("job_id", 1), ("seeker_id", 1)], unique=True)
    await db.applications.create_index("seeker_id")
    await db.saved_jobs.create_index([("user_id", 1), ("job_id", 1)], unique=True)
    await db.notifications.create_index([("user_id", 1), ("created_at", -1)])

async def close_mongo_connection() -> None:
    global client
    if client is not None:
        client.close()

def get_db() -> AsyncIOMotorDatabase:
    if db is None:
        raise RuntimeError("Database has not been initialized")
    return db
