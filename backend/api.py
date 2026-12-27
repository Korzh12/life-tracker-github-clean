from datetime import datetime
from typing import Optional
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
from sqlalchemy import select
from models import (
    init_db,
    SessionLocal,
    DayRecord,
    MealRecord,
    SkillRecord,
    SkillLogRecord,
    ActivityRecord,
)
from ai_parser import parse_message_with_llm, parse_message_multi_with_llm


app = FastAPI(title="LifeOS Chernomorets API", version="1.0.0")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.on_event("startup")
async def on_startup():
    await init_db()


class QuickParseRequest(BaseModel):
    text: str
    date: Optional[str] = None
    user_id: int = 0


@app.get("/health")
async def health():
    return {"status": "ok", "service": "lifeos-api"}


@app.post("/api/quick-parse")
async def quick_parse(req: QuickParseRequest):
    parsed = await parse_message_with_llm(req.text)
    return parsed


@app.post("/api/parse-multi")
async def parse_multi(req: QuickParseRequest):
    return await parse_message_multi_with_llm(req.text)


@app.get("/api/day/{date_key}")
async def get_day(date_key: str, user_id: int = 0):
    async with SessionLocal() as session:
        day = await session.get(DayRecord, (date_key, user_id))
        meals = (
            await session.execute(
                select(MealRecord).where(MealRecord.user_id == user_id, MealRecord.date == date_key)
            )
        ).scalars().all()
        activities = (
            await session.execute(
                select(ActivityRecord).where(
                    ActivityRecord.user_id == user_id, ActivityRecord.date == date_key
                )
            )
        ).scalars().all()
        skill_logs = (
            await session.execute(
                select(SkillLogRecord).where(
                    SkillLogRecord.user_id == user_id, SkillLogRecord.date == date_key
                )
            )
        ).scalars().all()
        return {
            "date": date_key,
            "waterExtraMl": day.water_extra_ml if day else 0,
            "workout": {
                "status": day.workout_status if day else "pending",
                "title": day.workout_title if day else "",
                "exercises": day.workout_exercises if day else [],
            },
            "sleep": {
                "bedTime": day.bed_time if day else None,
                "wakeTime": day.wake_time if day else None,
                "durationMin": day.sleep_duration_min if day else None,
            },
            "subjective": {
                "nervous": day.nervous if day else None,
                "energy": day.energy if day else None,
                "focus": day.focus if day else None,
            },
            "meals": [
                {
                    "id": str(m.id),
                    "time": m.time,
                    "title": m.title,
                    "kcal": m.kcal,
                    "protein": m.protein,
                    "fat": m.fat,
                    "carbs": m.carbs,
                    "fiber": m.fiber,
                    "waterMl": m.water_ml,
                    "micros": m.micros,
                }
                for m in meals
            ],
            "activities": [
                {"id": str(a.id), "time": a.time, "text": a.text, "tags": a.tags}
                for a in activities
            ],
            "skillLogs": [
                {"id": str(s.id), "skillId": str(s.skill_id), "time": s.time, "description": s.description}
                for s in skill_logs
            ],
        }


@app.get("/api/skills")
async def list_skills(user_id: int = 0):
    async with SessionLocal() as session:
        skills = (
            await session.execute(select(SkillRecord).where(SkillRecord.user_id == user_id))
        ).scalars().all()
        return [
            {
                "id": str(s.id),
                "name": s.name,
                "category": s.category,
                "createdAt": s.created_at,
                "active": s.active,
            }
            for s in skills
        ]
