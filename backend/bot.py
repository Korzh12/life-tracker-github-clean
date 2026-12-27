import os
import tempfile
from datetime import datetime
from typing import Dict, Any, List
from aiogram import Bot, Dispatcher, F
from aiogram.filters import CommandStart
from aiogram.types import (
    Message,
    ReplyKeyboardMarkup,
    KeyboardButton,
    WebAppInfo,
    InlineKeyboardMarkup,
    InlineKeyboardButton,
)
from sqlalchemy import select
from models import (
    SessionLocal,
    DayRecord,
    MealRecord,
    SkillRecord,
    SkillLogRecord,
    ActivityRecord,
)
from ai_parser import parse_message_multi_with_llm, transcribe_voice_file


WEBAPP_URL = os.getenv("WEBAPP_URL", "https://example.github.io/life-tracker-app/")


def main_keyboard() -> ReplyKeyboardMarkup:
    return ReplyKeyboardMarkup(
        keyboard=[
            [
                KeyboardButton(text="+250 мл воды"),
                KeyboardButton(text="+500 мл воды"),
            ],
            [
                KeyboardButton(text="Тренировка выполнена"),
                KeyboardButton(text="День отдыха"),
            ],
            [
                KeyboardButton(text="Сон"),
                KeyboardButton(text="Пробуждение"),
            ],
            [
                KeyboardButton(
                    text="Открыть Mini App",
                    web_app=WebAppInfo(url=WEBAPP_URL),
                )
            ],
        ],
        resize_keyboard=True,
    )


def today_key() -> str:
    return datetime.now().strftime("%Y-%m-%d")


def now_hm() -> str:
    return datetime.now().strftime("%H:%M")


async def get_or_create_day(session, user_id: int, date_key: str) -> DayRecord:
    rec = await session.get(DayRecord, (date_key, user_id))
    if not rec:
        rec = DayRecord(date=date_key, user_id=user_id)
        session.add(rec)
        await session.flush()
    return rec


async def save_parsed_items(uid: int, raw_text: str, items: List[Dict[str, Any]]) -> List[str]:
    """Saves 1 or multiple parsed entities from text or voice note into the DB."""
    d_key = today_key()
    t_str = now_hm()
    added_lines: List[str] = []

    async with SessionLocal() as session:
        day = await get_or_create_day(session, uid, d_key)
        for item in items:
            kind = item.get("kind", "activity")

            if kind == "water":
                ml = int(item.get("ml", 250))
                day.water_extra_ml = (day.water_extra_ml or 0) + ml
                added_lines.append(f"• Вода: +{ml} мл")

            elif kind == "food":
                title = item.get("title", raw_text[:80])
                kcal = float(item.get("kcal", 0))
                prot = float(item.get("protein", 0))
                fat = float(item.get("fat", 0))
                carbs = float(item.get("carbs", 0))
                session.add(
                    MealRecord(
                        user_id=uid,
                        date=d_key,
                        time=t_str,
                        title=title,
                        raw_text=raw_text,
                        kcal=kcal,
                        protein=prot,
                        fat=fat,
                        carbs=carbs,
                        fiber=float(item.get("fiber", 0)),
                        water_ml=float(item.get("waterMl", 0)),
                        micros=item.get("micros", {}),
                    )
                )
                added_lines.append(
                    f"• Питание: {title} ({round(kcal)} ккал · Б {round(prot, 1)} / Ж {round(fat, 1)} / У {round(carbs, 1)})"
                )

            elif kind == "workout":
                status = item.get("status", "done")
                day.workout_status = status
                day.workout_title = item.get("title", raw_text[:120])
                exs = list(day.workout_exercises or [])
                new_exs = item.get("exercises", [])
                exs.extend(new_exs)
                day.workout_exercises = exs
                if status == "rest":
                    added_lines.append("• Тренировка: запланированный отдых (100%)")
                elif status == "missed":
                    added_lines.append("• Тренировка: пропуск (0%)")
                else:
                    ex_info = f" ({len(new_exs)} подх.)" if new_exs else ""
                    added_lines.append(f"• Тренировка: выполнена (100%){ex_info}")

            elif kind == "skill":
                s_name = item.get("skillName", raw_text[:60])
                existing = (
                    await session.execute(
                        select(SkillRecord).where(SkillRecord.user_id == uid, SkillRecord.name == s_name)
                    )
                ).scalar_one_or_none()
                if not existing:
                    existing = SkillRecord(user_id=uid, name=s_name, created_at=d_key, active=True)
                    session.add(existing)
                    await session.flush()
                session.add(
                    SkillLogRecord(
                        skill_id=existing.id,
                        user_id=uid,
                        date=d_key,
                        time=t_str,
                        description=item.get("description", raw_text),
                    )
                )
                added_lines.append(f"• Скилл «{s_name}»: восстановлен до 100%")

            elif kind == "subjective":
                parts = []
                if item.get("nervous") is not None:
                    day.nervous = int(item["nervous"])
                    parts.append(f"нервное {day.nervous}%")
                if item.get("energy") is not None:
                    day.energy = int(item["energy"])
                    parts.append(f"энергия {day.energy}%")
                if item.get("focus") is not None:
                    day.focus = int(item["focus"])
                    parts.append(f"фокус {day.focus}%")
                if parts:
                    added_lines.append(f"• Оценка состояния: {', '.join(parts)}")

            else:
                a_text = item.get("text", raw_text)
                tags = item.get("tags", ["заметка"])
                session.add(
                    ActivityRecord(
                        user_id=uid,
                        date=d_key,
                        time=t_str,
                        text=a_text,
                        tags=tags,
                    )
                )
                added_lines.append(f"• Активность ({', '.join(tags)}): {a_text}")

        await session.commit()

    return added_lines


def create_dispatcher() -> Dispatcher:
    dp = Dispatcher()

    @dp.message(CommandStart())
    async def cmd_start(message: Message):
        kb = InlineKeyboardMarkup(
            inline_keyboard=[
                [
                    InlineKeyboardButton(
                        text="Открыть дашборд (Mini App)",
                        web_app=WebAppInfo(url=WEBAPP_URL),
                    )
                ]
            ]
        )
        await message.answer(
            "LifeOS • Черноморец Трекер готов к работе.\n\n"
            "Пиши текстом или **записывай голосовые сообщения** — я сам расшифрую и раскидаю всё по разделам:\n"
            "• Еда: `200 г запечённой тыквы, 150 г селёдки, 70 г тыквенных семечек`\n"
            "• Силовая: `Жим лёжа 80x8, 85x6`\n"
            "• Скилл: `Раскрытие тазобедренного сустава 15 минут`\n"
            "• Активность: `играл 2 часа в пиклбол, контрастный душ`\n"
            "• Голосовое: *«Потренировался, пожал 80 на 8, сходил на йогу и выпил пол-литра воды»*",
            reply_markup=main_keyboard(),
            parse_mode="Markdown",
        )
        await message.answer("Быстрый вход в интерфейс:", reply_markup=kb)

    @dp.message(F.text.in_({"+250 мл воды", "+500 мл воды", "💧 +250 мл", "💧 +500 мл"}))
    async def quick_water(message: Message):
        ml = 500 if "500" in message.text else 250
        uid = message.from_user.id
        d_key = today_key()
        async with SessionLocal() as session:
            day = await get_or_create_day(session, uid, d_key)
            day.water_extra_ml = (day.water_extra_ml or 0) + ml
            await session.commit()
            await message.answer(f"Вода: +{ml} мл записано. Всего доп. воды сегодня: {day.water_extra_ml} мл.")

    @dp.message(F.text.in_({"Тренировка выполнена", "День отдыха", "🏋️ Тренировка выполнена", "☕ День отдыха"}))
    async def quick_workout_status(message: Message):
        uid = message.from_user.id
        d_key = today_key()
        is_rest = "отдых" in message.text.lower()
        async with SessionLocal() as session:
            day = await get_or_create_day(session, uid, d_key)
            day.workout_status = "rest" if is_rest else "done"
            day.workout_title = "Запланированный отдых" if is_rest else "Тренировка выполнена"
            await session.commit()
        await message.answer(
            "Запланированный отдых отмечен (100%)." if is_rest else "Тренировка выполнена (100%)."
        )

    @dp.message(F.text.in_({"Сон", "🌙 Сон"}))
    async def handle_sleep(message: Message):
        uid = message.from_user.id
        d_key = today_key()
        bed = now_hm()
        async with SessionLocal() as session:
            day = await get_or_create_day(session, uid, d_key)
            day.bed_time = bed
            meals = (
                await session.execute(
                    select(MealRecord).where(MealRecord.user_id == uid, MealRecord.date == d_key)
                )
            ).scalars().all()
            kcal = round(sum(m.kcal for m in meals))
            prot = round(sum(m.protein for m in meals), 1)
            water = round(sum(m.water_ml for m in meals) + (day.water_extra_ml or 0))
            acts = (
                await session.execute(
                    select(ActivityRecord).where(ActivityRecord.user_id == uid, ActivityRecord.date == d_key)
                )
            ).scalars().all()
            skills = (
                await session.execute(
                    select(SkillLogRecord).where(SkillLogRecord.user_id == uid, SkillLogRecord.date == d_key)
                )
            ).scalars().all()
            await session.commit()

        summary = (
            f"Отход ко сну зафиксирован: **{bed}**\n"
            f"(отредактировать время можно в Mini App)\n\n"
            f"**Вечерняя выжимка ({d_key}):**\n"
            f"• Питание: {kcal} ккал · белок {prot} г · вода {water} мл\n"
            f"• Тренировка: {day.workout_title or day.workout_status}\n"
            f"• Скиллы за день: {len(skills)} запис.\n"
            f"• Произвольные активности: {', '.join(a.text for a in acts) if acts else 'нет'}\n\n"
            f"Оцени нервное состояние (напиши или надиктуй: `нервное состояние на 70`)."
        )
        await message.answer(summary, parse_mode="Markdown")

    @dp.message(F.text.in_({"Пробуждение", "☀️ Пробуждение"}))
    async def handle_wake(message: Message):
        uid = message.from_user.id
        d_key = today_key()
        wake = now_hm()
        async with SessionLocal() as session:
            day = await get_or_create_day(session, uid, d_key)
            day.wake_time = wake
            dur_str = "доступен после фиксации времени отхода ко сну"
            if day.bed_time:
                bh, bm = map(int, day.bed_time.split(":"))
                wh, wm = map(int, wake.split(":"))
                bmin = bh * 60 + bm
                wmin = wh * 60 + wm
                if wmin <= bmin:
                    wmin += 1440
                dur = wmin - bmin
                day.sleep_duration_min = dur
                dur_str = f"{dur // 60}ч {dur % 60:02d}м"
            await session.commit()

        await message.answer(
            f"Подъём зафиксирован: **{wake}**\n"
            f"Длительность сна: **{dur_str}**\n\n"
            "Начни день со стакана воды, проверь дефициты нутриентов и скиллы в Mini App.",
            parse_mode="Markdown",
        )

    @dp.message(F.voice | F.audio)
    async def handle_voice(message: Message, bot: Bot):
        media = message.voice or message.audio
        status_msg = await message.answer("Расшифровываю голосовое сообщение...")

        suffix = ".ogg" if message.voice else ".mp3"
        tmp_path = None
        try:
            tg_file = await bot.get_file(media.file_id)
            with tempfile.NamedTemporaryFile(delete=False, suffix=suffix) as tmp:
                tmp_path = tmp.name
            await bot.download_file(tg_file.file_path, destination=tmp_path)

            transcript = await transcribe_voice_file(tmp_path)
            if not transcript:
                await status_msg.edit_text("Не удалось распознать речь. Попробуй записать чуть громче или отправь текстом.")
                return

            parsed = await parse_message_multi_with_llm(transcript)
            items = parsed.get("items", [])
            added_lines = await save_parsed_items(message.from_user.id, transcript, items)

            reply = (
                f"Распознано:\n«{transcript}»\n\n"
                f"Добавлено ({len(added_lines)}):\n"
                + "\n".join(added_lines)
            )
            await status_msg.edit_text(reply)

        except RuntimeError as cfg_err:
            await status_msg.edit_text(str(cfg_err))
        except Exception as err:
            await status_msg.edit_text(f"Ошибка обработки голосового: {err}")
        finally:
            if tmp_path and os.path.exists(tmp_path):
                try:
                    os.remove(tmp_path)
                except OSError:
                    pass

    @dp.message(F.text)
    async def handle_free_text(message: Message):
        parsed = await parse_message_multi_with_llm(message.text)
        items = parsed.get("items", [])
        added_lines = await save_parsed_items(message.from_user.id, message.text, items)
        await message.answer("Записано:\n" + "\n".join(added_lines))

    return dp
