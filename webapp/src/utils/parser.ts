import {
  ActivityEntry,
  ExerciseSet,
  HeroAction,
  MealEntry,
  Micros,
  NutrientKey,
  SkillDef,
} from '../types';
import { emptyMicros, FOOD_DB, NUTRIENT_META } from '../data/nutrients';

export type ParsedResult =
  | { kind: 'water'; ml: number; summary: string; action: HeroAction }
  | { kind: 'food'; meal: MealEntry; summary: string; action: HeroAction }
  | {
      kind: 'workout';
      title: string;
      status: 'done' | 'rest' | 'missed';
      exercises: ExerciseSet[];
      summary: string;
      action: HeroAction;
    }
  | {
      kind: 'skill';
      skillName: string;
      description: string;
      durationMin?: number;
      summary: string;
      action: HeroAction;
    }
  | {
      kind: 'subjective';
      nervous?: number;
      energy?: number;
      focus?: number;
      summary: string;
      action: HeroAction;
    }
  | { kind: 'activity'; activity: ActivityEntry; summary: string; action: HeroAction };

const makeId = () => Math.random().toString(36).slice(2, 10);
const nowTime = () => {
  const d = new Date();
  return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
};

export function addMicros(target: Micros, add: Partial<Micros>, factor = 1): Micros {
  const res = { ...target };
  for (const m of NUTRIENT_META) {
    res[m.key] = Number((res[m.key] + (add[m.key] ?? 0) * factor).toFixed(2));
  }
  return res;
}

export function extractDurationMin(text: string): number | undefined {
  const hMatch = text.match(/(\d+(?:[.,]\d+)?)\s*(?:ч|час|часа|часов)\b/i);
  const mMatch = text.match(/(\d+)\s*(?:м|мин|минут|минуты)\b/i);
  let total = 0;
  if (hMatch) total += parseFloat(hMatch[1].replace(',', '.')) * 60;
  if (mMatch) total += parseInt(mMatch[1], 10);
  return total > 0 ? Math.round(total) : undefined;
}

/**
 * Smart deterministic Russian parser for free-text quick input.
 * When a FastAPI/LLM backend URL is configured, the app calls the LLM endpoint first
 * and falls back seamlessly to this local parser.
 */
export function parseFreeText(rawInput: string, existingSkills: SkillDef[]): ParsedResult {
  const text = rawInput.trim();
  const lower = text.toLowerCase();

  // 1) Subjective state (e.g. "нервное состояние сегодня на 60", "стресс 40", "энергия 80", "фокус 75")
  const nervousMatch = lower.match(/(?:нервн\w*|стресс\w*|спокойств\w*|настроен\w*)\D{0,20}(\d{1,3})/);
  const energyMatch = lower.match(/(?:энерги\w*|бодрост\w*|сил[ыа]?)\D{0,15}(\d{1,3})/);
  const focusMatch = lower.match(/(?:фокус\w*|концентрац\w*)\D{0,15}(\d{1,3})/);
  if (nervousMatch || energyMatch || focusMatch) {
    const clamp = (n: number) => Math.max(0, Math.min(100, n));
    const nervous = nervousMatch ? clamp(parseInt(nervousMatch[1], 10)) : undefined;
    const energy = energyMatch ? clamp(parseInt(energyMatch[1], 10)) : undefined;
    const focus = focusMatch ? clamp(parseInt(focusMatch[1], 10)) : undefined;
    const parts: string[] = [];
    if (nervous !== undefined) parts.push(`нервное состояние ${nervous}%`);
    if (energy !== undefined) parts.push(`энергия ${energy}%`);
    if (focus !== undefined) parts.push(`фокус ${focus}%`);
    const isLow = (nervous ?? 100) < 50;
    return {
      kind: 'subjective',
      nervous,
      energy,
      focus,
      summary: `Обновил субъективное состояние: ${parts.join(', ')}`,
      action: isLow ? 'stress' : 'happy',
    };
  }

  // 2) Pure water (e.g. "вода 500 мл", "+0.5 л воды", "выпил 300 мл", "пол-литра воды")
  const hasWaterWord = /\b(вод[аыуеой]?|выпил|попил|гидрац)\b/i.test(lower);
  const foodHits = FOOD_DB.filter((item) => item.keywords.some((kw) => lower.includes(kw)));
  if (hasWaterWord && foodHits.length === 0) {
    let ml = 250;
    if (/пол[- ]?литр/i.test(lower)) {
      ml = 500;
    } else {
      const mlMatch = lower.match(/(\d+(?:[.,]\d+)?)\s*(мл|ml)\b/i);
      const lMatch = lower.match(/(\d+(?:[.,]\d+)?)\s*(л|l|литр\w*)\b/i);
      if (mlMatch) ml = Math.round(parseFloat(mlMatch[1].replace(',', '.')));
      else if (lMatch) ml = Math.round(parseFloat(lMatch[1].replace(',', '.')) * 1000);
    }
    return {
      kind: 'water',
      ml,
      summary: `Записано +${ml} мл воды! Отличная гидратация.`,
      action: 'water',
    };
  }

  // 3) Workout status keywords (rest / missed)
  if (/запланированн\w*\s+отдых|день отдыха|отдых сегодня/i.test(lower) && !/\d+\s*[xх×]\s*\d+/.test(lower)) {
    return {
      kind: 'workout',
      title: 'Запланированный отдых',
      status: 'rest',
      exercises: [],
      summary: 'Статус дня: запланированный отдых (100%). Восстановление — часть прогресса!',
      action: 'sleep',
    };
  }
  if (/пропуск трениров|пропустил трениров/i.test(lower)) {
    return {
      kind: 'workout',
      title: 'Пропуск тренировки',
      status: 'missed',
      exercises: [],
      summary: 'Отмечен пропуск тренировки (0%). Ничего страшного — вернёмся сильнее завтра!',
      action: 'stress',
    };
  }

  // 4) Strength workout (e.g. "Жим лёжа 80x8, 85x6", "Присед 100x5", "подтягивания 12")
  const hasSets = /(\d+(?:[.,]\d+)?)\s*[xх×*]\s*(\d+)/i.test(text);
  const workoutKeywords = /(жим|присед|тяга|становая|подтяг|отжим|брусья|бицепс|трицепс|плечи|трениров|гантел|штанг|махи|выпады|планка|пресс)/i;
  if (hasSets || workoutKeywords.test(lower)) {
    const exercises: ExerciseSet[] = [];
    // Split by semicolon or newline or comma-followed-by-exercise-name
    const chunks = text.split(/[;\n]|,\s*(?=[а-яА-Яa-zA-Z]{3,})/);
    for (const chunk of chunks) {
      const sets = [...chunk.matchAll(/(\d+(?:[.,]\d+)?)\s*[xх×*]\s*(\d+)/gi)];
      if (sets.length > 0) {
        const namePart = chunk.slice(0, sets[0].index).replace(/[:\-–—]+$/, '').trim() || 'Упражнение';
        for (const s of sets) {
          exercises.push({
            name: namePart.charAt(0).toUpperCase() + namePart.slice(1),
            weight: parseFloat(s[1].replace(',', '.')),
            reps: parseInt(s[2], 10),
          });
        }
      }
    }
    const title = exercises.length > 0
      ? [...new Set(exercises.map((e) => e.name))].slice(0, 2).join(' + ')
      : text.slice(0, 42);
    const totalVol = exercises.reduce((acc, e) => acc + e.weight * e.reps, 0);
    return {
      kind: 'workout',
      title,
      status: 'done',
      exercises,
      summary: exercises.length > 0
        ? `Силовая записана (100%): ${exercises.length} подх., тоннаж ${Math.round(totalVol)} кг!`
        : `Тренировка записана (100%): ${title}`,
      action: 'workout',
    };
  }

  // 5) Skills (mobility/body skills)
  const matchedSkill = existingSkills.find((s) =>
    lower.includes(s.name.toLowerCase().slice(0, Math.min(8, s.name.length)))
  );
  const skillKeywords = /(тазобедрен|гибкост|растяжк|мобильност|мост|кошка-корова|шпагат|осанк|баланс|плечев\w*\s+сустав|голеностоп|раскрыти\w*\s+таз|стойк\w*\s+на\s+рук|дыхани\w*\s+практик|скилл)/i;
  if (matchedSkill || skillKeywords.test(lower)) {
    let skillName = matchedSkill?.name ?? '';
    if (!skillName) {
      if (/тазобедрен|таз/i.test(lower)) skillName = 'Подвижность тазобедренного сустава';
      else if (/спин|мост|кошка/i.test(lower)) skillName = 'Гибкость спины';
      else if (/голеностоп/i.test(lower)) skillName = 'Мобильность голеностопа';
      else if (/плеч/i.test(lower)) skillName = 'Мобильность плеч';
      else if (/шпагат|растяжк/i.test(lower)) skillName = 'Гибкость и растяжка';
      else if (/баланс|стойк/i.test(lower)) skillName = 'Баланс и координация';
      else if (/осанк/i.test(lower)) skillName = 'Здоровая осанка';
      else skillName = text.split(/[:\-–—]/)[0].trim().slice(0, 32) || 'Новый навык';
    }
    const durationMin = extractDurationMin(lower);
    return {
      kind: 'skill',
      skillName,
      description: text,
      durationMin,
      summary: `Скилл «${skillName}» восстановлен до 100%!`,
      action: 'skill',
    };
  }

  // 6) Food parsing (e.g. "200 г запечённой тыквы, 150 г селёдки, 70 г тыквенных семечек")
  if (foodHits.length > 0) {
    const segments = text.split(/[,;+и]\s*/i).filter(Boolean);
    let totalKcal = 0;
    let totalP = 0;
    let totalF = 0;
    let totalC = 0;
    let totalFiber = 0;
    let totalWater = 0;
    let totalMicros = emptyMicros();
    const matchedItems: string[] = [];
    const usedIds = new Set<string>();

    // First pass: segment by segment to pair grams cleanly
    for (const seg of segments) {
      const segLow = seg.toLowerCase();
      // Prefer longest matching keyword (so "тыквенные семечки" matches pumpkin_seeds before pumpkin!)
      let bestFood = null as (typeof FOOD_DB)[number] | null;
      let bestLen = 0;
      for (const item of FOOD_DB) {
        for (const kw of item.keywords) {
          if (segLow.includes(kw) && kw.length > bestLen) {
            bestLen = kw.length;
            bestFood = item;
          }
        }
      }
      if (!bestFood || usedIds.has(bestFood.id)) continue;
      usedIds.add(bestFood.id);

      const gMatch = segLow.match(/(\d+(?:[.,]\d+)?)\s*(?:г|гр|грамм\w*|g)\b/);
      const kgMatch = segLow.match(/(\d+(?:[.,]\d+)?)\s*(?:кг|kg)\b/);
      const pcsMatch = segLow.match(/(\d+)\s*(?:шт|яйц\w*|банан\w*|яблок\w*|ст\.?\s*л)/);
      let grams = bestFood.defaultGrams;
      if (gMatch) grams = parseFloat(gMatch[1].replace(',', '.'));
      else if (kgMatch) grams = parseFloat(kgMatch[1].replace(',', '.')) * 1000;
      else if (pcsMatch) {
        const count = parseInt(pcsMatch[1], 10);
        if (bestFood.id === 'eggs') grams = count * 60;
        else if (bestFood.id === 'banana') grams = count * 120;
        else if (bestFood.id === 'apple') grams = count * 160;
        else if (bestFood.id === 'olive_oil') grams = count * 15;
        else if (bestFood.id === 'brazil_nut') grams = count * 5;
        else grams = count * bestFood.defaultGrams;
      }

      const f = grams / 100;
      totalKcal += bestFood.per100g.kcal * f;
      totalP += bestFood.per100g.protein * f;
      totalF += bestFood.per100g.fat * f;
      totalC += bestFood.per100g.carbs * f;
      totalFiber += bestFood.per100g.fiber * f;
      totalWater += bestFood.per100g.waterMl * f;
      totalMicros = addMicros(totalMicros, bestFood.per100g.micros, f);
      matchedItems.push(`${bestFood.name} ${Math.round(grams)}г`);
    }

    if (matchedItems.length > 0) {
      const meal: MealEntry = {
        id: makeId(),
        time: nowTime(),
        title: matchedItems.join(', '),
        rawText: text,
        kcal: Math.round(totalKcal),
        protein: Math.round(totalP * 10) / 10,
        fat: Math.round(totalF * 10) / 10,
        carbs: Math.round(totalC * 10) / 10,
        fiber: Math.round(totalFiber * 10) / 10,
        waterMl: Math.round(totalWater),
        micros: totalMicros,
      };
      const topMicros: NutrientKey[] = ['omega3', 'magnesium', 'iron', 'vitD', 'vitC', 'zinc'];
      const highlighted = topMicros
        .map((k) => {
          const meta = NUTRIENT_META.find((m) => m.key === k)!;
          return { label: meta.label.split(' ')[0] + (k === 'vitD' ? ' D' : k === 'vitC' ? ' C' : ''), pct: Math.round((meal.micros[k] / meta.dailyGoal) * 100) };
        })
        .sort((a, b) => b.pct - a.pct)
        .filter((x) => x.pct >= 15)
        .slice(0, 3)
        .map((x) => `${x.label} ${x.pct}%`)
        .join(', ');

      return {
        kind: 'food',
        meal,
        summary: `Приём пищи: ${meal.kcal} ккал · Б ${meal.protein} / Ж ${meal.fat} / У ${meal.carbs} · Клетч. ${meal.fiber}г${highlighted ? ` · Топ: ${highlighted}` : ''}`,
        action: 'food',
      };
    }
  }

  // 7) Fallback: Freeform Activity ("окно заметок")
  const tags: string[] = [];
  if (/пиклбол|теннис|футбол|бег|плаван|вело|кардио|баскет|ходьб/i.test(lower)) tags.push('кардио');
  if (/контрастн\w*\s+душ|саун|бан|крио|массаж|ванн/i.test(lower)) tags.push('восстановление');
  if (/йог|медитац|дыхан|пилатес|стретч/i.test(lower)) tags.push('мобильность');
  if (/прогул|природ|лес|парк|мор/i.test(lower)) tags.push('свежий воздух');
  if (tags.length === 0) tags.push('заметка');

  const activity: ActivityEntry = {
    id: makeId(),
    time: nowTime(),
    text,
    tags,
    durationMin: extractDurationMin(lower),
  };
  return {
    kind: 'activity',
    activity,
    summary: `Добавлено в дневник активностей (${tags.join(', ')}): «${text}»`,
    action: tags.includes('мобильность') ? 'skill' : 'note',
  };
}
