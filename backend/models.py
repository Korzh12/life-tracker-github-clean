from datetime import datetime
from typing import Optional
from pydantic import BaseModel
from sqlalchemy import Boolean, DateTime, Float, Integer, String, Text, JSON, ForeignKey
from sqlalchemy.ext.asyncio import AsyncSession, async_sessionmaker, create_async_engine
from sqlalchemy.orm import DeclarativeBase, Mapped, mapped_column
import os


DATABASE_URL = os.getenv("DATABASE_URL", "sqlite+aiosqlite:///./lifeos.db")
engine = create_async_engine(DATABASE_URL, echo=False)
SessionLocal = async_sessionmaker(engine, class_=AsyncSession, expire_on_commit=False)


class Base(DeclarativeBase):
    pass


class DayRecord(Base):
    __tablename__ = "days"

    date: Mapped[str] = mapped_column(String(10), primary_key=True)  # YYYY-MM-DD
    user_id: Mapped[int] = mapped_column(Integer, primary_key=True, default=0)
    water_extra_ml: Mapped[int] = mapped_column(Integer, default=0)
    workout_status: Mapped[str] = mapped_column(String(16), default="pending")
    workout_title: Mapped[str] = mapped_column(String(200), default="")
    workout_exercises: Mapped[list] = mapped_column(JSON, default=list)
    bed_time: Mapped[Optional[str]] = mapped_column(String(8), nullable=True)
    wake_time: Mapped[Optional[str]] = mapped_column(String(8), nullable=True)
    sleep_duration_min: Mapped[Optional[int]] = mapped_column(Integer, nullable=True)
    nervous: Mapped[Optional[int]] = mapped_column(Integer, nullable=True)
    energy: Mapped[Optional[int]] = mapped_column(Integer, nullable=True)
    focus: Mapped[Optional[int]] = mapped_column(Integer, nullable=True)
    evening_summary: Mapped[Optional[str]] = mapped_column(Text, nullable=True)
    morning_briefing: Mapped[Optional[str]] = mapped_column(Text, nullable=True)


class MealRecord(Base):
    __tablename__ = "meals"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    user_id: Mapped[int] = mapped_column(Integer, index=True, default=0)
    date: Mapped[str] = mapped_column(String(10), index=True)
    time: Mapped[str] = mapped_column(String(8))
    title: Mapped[str] = mapped_column(Text)
    raw_text: Mapped[str] = mapped_column(Text)
    kcal: Mapped[float] = mapped_column(Float, default=0)
    protein: Mapped[float] = mapped_column(Float, default=0)
    fat: Mapped[float] = mapped_column(Float, default=0)
    carbs: Mapped[float] = mapped_column(Float, default=0)
    fiber: Mapped[float] = mapped_column(Float, default=0)
    water_ml: Mapped[float] = mapped_column(Float, default=0)
    micros: Mapped[dict] = mapped_column(JSON, default=dict)


class SkillRecord(Base):
    __tablename__ = "skills"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    user_id: Mapped[int] = mapped_column(Integer, index=True, default=0)
    name: Mapped[str] = mapped_column(String(120))
    category: Mapped[str] = mapped_column(String(60), default="Мобильность")
    created_at: Mapped[str] = mapped_column(String(10))
    active: Mapped[bool] = mapped_column(Boolean, default=True)


class SkillLogRecord(Base):
    __tablename__ = "skill_logs"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    skill_id: Mapped[int] = mapped_column(ForeignKey("skills.id"))
    user_id: Mapped[int] = mapped_column(Integer, index=True, default=0)
    date: Mapped[str] = mapped_column(String(10), index=True)
    time: Mapped[str] = mapped_column(String(8))
    description: Mapped[str] = mapped_column(Text)


class ActivityRecord(Base):
    __tablename__ = "activities"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    user_id: Mapped[int] = mapped_column(Integer, index=True, default=0)
    date: Mapped[str] = mapped_column(String(10), index=True)
    time: Mapped[str] = mapped_column(String(8))
    text: Mapped[str] = mapped_column(Text)
    tags: Mapped[list] = mapped_column(JSON, default=list)


async def init_db():
    async with engine.begin() as conn:
        await conn.run_sync(Base.metadata.create_all)
