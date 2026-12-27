import json
import os
import re
from typing import Any, Dict, List
from openai import AsyncOpenAI


MULTI_SYSTEM_PROMPT = """Ты — AI-парсер дневника здоровья, питания и тренировок.
Пользователь может отправить ОДНО сообщение или расшифровку голосового, в котором перечислено СРАЗУ НЕСКОЛЬКО событий (например: «Потренировался, пожал 80 на 8, потом сходил на йогу 30 минут, выпил пол-литра воды и съел 2 яйца»).

Раздели сообщение на ВСЕ отдельные сущности и верни СТРОГО валидный JSON формата:
{
  "items": [
    ...
  ],
  "summary": "Короткая сводка на русском по всем добавленным пунктам"
}

Допустимые типы (поле `kind`) внутри `items`:
1) "food": приём пищи. Поля:
   title, kcal, protein, fat, carbs, fiber, waterMl,
   micros: {vitA, vitC, vitD, vitE, vitB1, vitB2, vitB6, vitB9, vitB12, iron, magnesium, zinc, potassium, calcium, omega3, sodium, selenium, phosphorus}
   (Все числа — float, микронутриенты оцени максимально точно по составу и граммовкам!)
2) "water": вода. Поле: ml (int).
3) "workout": силовая тренировка. Поля: status ("done"|"rest"|"missed"), title, exercises ([{name, weight, reps}]).
4) "skill": развитие навыка/мобильности тела. Поля: skillName, description, durationMin (int|null).
5) "subjective": субъективная оценка (0–100). Поля: nervous (int|null), energy (int|null), focus (int|null).
6) "activity": произвольная активность/заметка (йога, пиклбол, контрастный душ и т.д.). Поля: text, tags ([str]).

Никакого текста кроме JSON.
"""


def _extract_water_ml(text: str) -> int:
    low = text.lower()
    if re.search(r"пол[- ]?литр", low):
        return 500
    if re.search(r"стакан", low):
        return 250
    ml_m = re.search(r"(\d+)\s*(?:мл|ml)", low)
    if ml_m:
        return int(ml_m.group(1))
    l_m = re.search(r"(\d+(?:[.,]\d+)?)\s*(?:л|литр\w*)\b", low)
    if l_m:
        return int(float(l_m.group(1).replace(",", ".")) * 1000)
    return 250


def fallback_parse_multi(text: str) -> Dict[str, Any]:
    """Deterministic Russian multi-entity parser (used when OPENAI_API_KEY is not set)."""
    low = text.lower()
    items: List[Dict[str, Any]] = []
    summaries: List[str] = []

    # 1) Subjective ratings
    nm = re.search(r"(?:нервн\w*|стресс\w*)\D{0,18}(\d{1,3})", low)
    em = re.search(r"(?:энерги\w*|бодрост\w*)\D{0,15}(\d{1,3})", low)
    fm = re.search(r"(?:фокус\w*|концентрац\w*)\D{0,15}(\d{1,3})", low)
    if nm or em or fm:
        nervous = max(0, min(100, int(nm.group(1)))) if nm else None
        energy = max(0, min(100, int(em.group(1)))) if em else None
        focus = max(0, min(100, int(fm.group(1)))) if fm else None
        items.append({"kind": "subjective", "nervous": nervous, "energy": energy, "focus": focus})
        parts = []
        if nervous is not None:
            parts.append(f"нервное {nervous}%")
        if energy is not None:
            parts.append(f"энергия {energy}%")
        if focus is not None:
            parts.append(f"фокус {focus}%")
        summaries.append(f"Оценка состояния: {', '.join(parts)}")

    # 2) Water
    if re.search(r"\b(вод[аыуеой]|выпил|попил|пол[- ]?литр)\b", low):
        ml = _extract_water_ml(low)
        items.append({"kind": "water", "ml": ml})
        summaries.append(f"Вода: +{ml} мл")

    # 3) Strength workout
    # Supports both "80x8" and spoken "пожал 80 на 8"
    sets_x = re.findall(r"(\d+(?:[.,]\d+)?)\s*[xх×*]\s*(\d+)", text)
    sets_spoken = re.findall(r"(\d+(?:[.,]\d+)?)\s*(?:кг\s*)?на\s*(\d+)", low)
    all_sets = sets_x + sets_spoken
    if all_sets or re.search(r"(жим|пожал|присед|тяга|трениров|потренировал|подтяг|отжим)", low):
        if "отдых" in low and not all_sets:
            items.append({"kind": "workout", "status": "rest", "title": "Запланированный отдых", "exercises": []})
            summaries.append("Тренировка: запланированный отдых (100%)")
        elif "пропуск" in low:
            items.append({"kind": "workout", "status": "missed", "title": "Пропуск тренировки", "exercises": []})
            summaries.append("Тренировка: пропуск (0%)")
        else:
            exercises = [
                {"name": "Упражнение", "weight": float(w.replace(",", ".")), "reps": int(r)}
                for w, r in all_sets
            ]
            items.append({"kind": "workout", "status": "done", "title": text[:60], "exercises": exercises})
            if exercises:
                ex_str = ", ".join(f"{e['weight']:g}×{e['reps']}" for e in exercises)
                summaries.append(f"Тренировка (100%): {ex_str}")
            else:
                summaries.append("Тренировка выполнена (100%)")

    # 4) Skills
    if re.search(r"(тазобедрен|гибкост|растяжк|мобильност|мост|кошка-корова|скилл|голеностоп|плеч)", low):
        skill_name = "Подвижность тазобедренного сустава" if "тазобедр" in low else (
            "Гибкость спины" if ("спин" in low or "мост" in low or "кошка" in low) else text[:40]
        )
        items.append({"kind": "skill", "skillName": skill_name, "description": text})
        summaries.append(f"Скилл «{skill_name}»: 100%")

    # 5) Freeform activities (yoga, pickleball, contrast shower, sauna, walk)
    act_tags = []
    if re.search(r"(пиклбол|теннис|бег|футбол|кардио|прогул)", low):
        act_tags.append("кардио")
    if re.search(r"(контрастн\w*\s+душ|саун|бан|массаж)", low):
        act_tags.append("восстановление")
    if re.search(r"(йог|дыхан|медитац|пилатес)", low):
        act_tags.append("мобильность")
    if act_tags or not items:
        items.append({"kind": "activity", "text": text, "tags": act_tags or ["заметка"]})
        summaries.append(f"Активность ({', '.join(act_tags or ['заметка'])}): записана")

    return {"items": items, "summary": " · ".join(summaries)}


def fallback_parse(text: str) -> Dict[str, Any]:
    res = fallback_parse_multi(text)
    if res["items"]:
        first = dict(res["items"][0])
        first["summary"] = res["summary"]
        return first
    return {"kind": "activity", "text": text, "tags": ["заметка"], "summary": f"Сохранено: {text}"}


async def transcribe_voice_file(file_path: str) -> str:
    """Transcribes a Telegram voice message (.ogg / .mp3 / .m4a) using OpenAI Whisper."""
    api_key = os.getenv("OPENAI_API_KEY", "").strip()
    if not api_key:
        raise RuntimeError("OPENAI_API_KEY не задан — для расшифровки голосовых нужен ключ OpenAI.")

    client = AsyncOpenAI(api_key=api_key)
    whisper_model = os.getenv("WHISPER_MODEL", "whisper-1")
    with open(file_path, "rb") as audio_file:
        transcript = await client.audio.transcriptions.create(
            model=whisper_model,
            file=audio_file,
            language="ru",
            prompt="Питание, граммы, белки, жиры, углеводы, тыква, селёдка, жим лёжа, приседания, пиклбол, йога, контрастный душ, тазобедренный сустав, вода, миллилитры, нервное состояние.",
        )
    return (transcript.text or "").strip()


async def parse_message_multi_with_llm(text: str) -> Dict[str, Any]:
    api_key = os.getenv("OPENAI_API_KEY", "").strip()
    if not api_key:
        return fallback_parse_multi(text)
    try:
        client = AsyncOpenAI(api_key=api_key)
        model = os.getenv("LLM_MODEL", "gpt-4o-mini")
        resp = await client.chat.completions.create(
            model=model,
            response_format={"type": "json_object"},
            messages=[
                {"role": "system", "content": MULTI_SYSTEM_PROMPT},
                {"role": "user", "content": text},
            ],
            temperature=0.15,
        )
        content = resp.choices[0].message.content or "{}"
        data = json.loads(content)
        if not isinstance(data.get("items"), list) or not data["items"]:
            return fallback_parse_multi(text)
        return data
    except Exception:
        return fallback_parse_multi(text)


async def parse_message_with_llm(text: str) -> Dict[str, Any]:
    res = await parse_message_multi_with_llm(text)
    first = dict(res["items"][0])
    first["summary"] = res.get("summary", "Записано!")
    return first
