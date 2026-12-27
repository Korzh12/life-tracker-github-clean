import { AppData, DayLog, SkillDef, UserGoals } from '../types';
import { addMicros, parseFreeText } from '../utils/parser';
import { emptyMicros, FOOD_DB } from './nutrients';
import { formatDateKey } from '../utils/analytics';

export const DEFAULT_GOALS: UserGoals = {
  kcal: 2400,
  protein: 150,
  fat: 80,
  carbs: 260,
  fiber: 30,
  waterMl: 2500,
  sleepHours: 8,
  skillPenaltyMode: 'per_skill',
  skillPenaltyAmount: 10,
  apiUrl: (import.meta.env.VITE_API_URL as string) || '',
  userName: 'Чемпион',
};

function dateOffsetKey(offsetDays: number): string {
  const d = new Date();
  d.setDate(d.getDate() + offsetDays);
  return formatDateKey(d);
}

function buildMealFromSpecs(
  id: string,
  time: string,
  specs: Array<{ id: string; grams: number }>
) {
  let kcal = 0, protein = 0, fat = 0, carbs = 0, fiber = 0, waterMl = 0;
  let micros = emptyMicros();
  const parts: string[] = [];
  for (const s of specs) {
    const f = FOOD_DB.find((x) => x.id === s.id);
    if (!f) continue;
    const ratio = s.grams / 100;
    kcal += f.per100g.kcal * ratio;
    protein += f.per100g.protein * ratio;
    fat += f.per100g.fat * ratio;
    carbs += f.per100g.carbs * ratio;
    fiber += f.per100g.fiber * ratio;
    waterMl += f.per100g.waterMl * ratio;
    micros = addMicros(micros, f.per100g.micros, ratio);
    parts.push(`${f.name} ${s.grams}г`);
  }
  return {
    id,
    time,
    title: parts.join(', '),
    rawText: parts.join(', '),
    kcal: Math.round(kcal),
    protein: Math.round(protein * 10) / 10,
    fat: Math.round(fat * 10) / 10,
    carbs: Math.round(carbs * 10) / 10,
    fiber: Math.round(fiber * 10) / 10,
    waterMl: Math.round(waterMl),
    micros,
  };
}

export function createInitialData(): AppData {
  const skills: SkillDef[] = [
    {
      id: 'sk-hip',
      name: 'Подвижность тазобедренного сустава',
      category: 'Мобильность',
      createdAt: dateOffsetKey(-25),
      active: true,
    },
    {
      id: 'sk-back',
      name: 'Гибкость спины',
      category: 'Гибкость',
      createdAt: dateOffsetKey(-22),
      active: true,
    },
    {
      id: 'sk-ankle',
      name: 'Мобильность голеностопа',
      category: 'Мобильность',
      createdAt: dateOffsetKey(-18),
      active: true,
    },
    {
      id: 'sk-breath',
      name: 'Дыхательные практики',
      category: 'ЦНС и фокус',
      createdAt: dateOffsetKey(-14),
      active: true,
    },
  ];

  const days: Record<string, DayLog> = {};

  for (let i = -24; i <= 0; i++) {
    const dKey = dateOffsetKey(i);
    const idx = i + 24; // 0..24
    const isToday = i === 0;
    const isTrainingDay = idx % 2 === 0;
    const isMissed = i === -11 || i === -19;
    const hasContrast = idx % 3 === 0 || isToday;
    const hasPickleball = idx % 5 === 1 || isToday;

    // Realistic meals improving over time (iron trend positive!)
    const breakfast = buildMealFromSpecs(`m-${idx}-1`, '08:40', [
      { id: 'eggs', grams: 180 },
      { id: 'oats', grams: 65 },
      { id: 'berries', grams: 100 },
    ]);
    const lunch =
      idx % 2 === 0
        ? buildMealFromSpecs(`m-${idx}-2`, '13:30', [
            { id: 'pumpkin', grams: 200 },
            { id: 'herring', grams: 150 },
            { id: 'pumpkin_seeds', grams: i > -10 ? 60 : 35 },
            { id: 'buckwheat', grams: 180 },
          ])
        : buildMealFromSpecs(`m-${idx}-2`, '13:45', [
            { id: 'chicken_breast', grams: 200 },
            { id: 'rice', grams: 180 },
            { id: 'broccoli', grams: 150 },
            { id: 'avocado', grams: 90 },
          ]);
    const dinner =
      isToday
        ? buildMealFromSpecs(`m-${idx}-3`, '18:50', [
            { id: 'cottage_cheese', grams: 180 },
            { id: 'banana', grams: 120 },
            { id: 'walnuts', grams: 25 },
          ])
        : idx % 4 === 0
        ? buildMealFromSpecs(`m-${idx}-3`, '19:15', [
            { id: 'beef', grams: 160 },
            { id: 'spinach', grams: 100 },
            { id: 'bell_pepper', grams: 120 },
          ])
        : idx % 3 === 0
        ? buildMealFromSpecs(`m-${idx}-3`, '19:00', [
            { id: 'salmon', grams: 150 },
            { id: 'salad_mix', grams: 200 },
            { id: 'olive_oil', grams: 15 },
          ])
        : buildMealFromSpecs(`m-${idx}-3`, '19:30', [
            { id: 'lentils', grams: 160 },
            { id: 'cottage_cheese', grams: 150 },
            { id: 'apple', grams: 150 },
          ]);

    const meals = isToday
      ? [breakfast, lunch]
      : i === -19
      ? [breakfast, lunch] // lighter log day
      : [breakfast, lunch, dinner];

    // Progressive strength weights (e1RM climbs steadily!)
    const benchW = 75 + Math.floor(idx / 5) * 2.5;
    const squatW = 90 + Math.floor(idx / 6) * 5;
    const workout = isMissed
      ? { status: 'missed' as const, title: 'Пропуск тренировки', exercises: [] }
      : isTrainingDay
      ? {
          status: 'done' as const,
          title: idx % 4 === 0 ? 'Грудь и плечи (силовая)' : 'Ноги и спина (силовая)',
          exercises:
            idx % 4 === 0
              ? [
                  { name: 'Жим лёжа', weight: benchW, reps: 8 },
                  { name: 'Жим лёжа', weight: benchW + 5, reps: 6 },
                  { name: 'Жим гантелей сидя', weight: 24 + Math.floor(idx / 8) * 2, reps: 10 },
                ]
              : [
                  { name: 'Приседания', weight: squatW, reps: 6 },
                  { name: 'Приседания', weight: squatW + 5, reps: 5 },
                  { name: 'Тяга штанги', weight: 70 + Math.floor(idx / 7) * 2.5, reps: 8 },
                ],
        }
      : {
          status: 'rest' as const,
          title: 'Запланированный отдых',
          exercises: [],
        };

    // Skill logs — let ankle miss 6 days so user immediately sees decay mechanics!
    const skillLogs = [];
    if (i === 0 || i === -1 || i === -3 || i === -5) {
      skillLogs.push({
        id: `sl-hip-${idx}`,
        skillId: 'sk-hip',
        skillName: 'Подвижность тазобедренного сустава',
        time: '17:20',
        description: 'Раскрытие тазобедренного сустава 15 минут (90/90 + бабочка)',
        durationMin: 15,
      });
    }
    if (i === 0 || i === -2 || i === -4 || i === -6) {
      skillLogs.push({
        id: `sl-back-${idx}`,
        skillId: 'sk-back',
        skillName: 'Гибкость спины',
        time: '20:10',
        description: 'Мост и кошка-корова, 10 минут',
        durationMin: 10,
      });
    }
    if (i === -6 || i === -12) {
      skillLogs.push({
        id: `sl-ankle-${idx}`,
        skillId: 'sk-ankle',
        skillName: 'Мобильность голеностопа',
        time: '16:40',
        description: 'Колено к стене + вращения стоп',
        durationMin: 8,
      });
    }
    if (i === -1 || i === -3 || i === -7) {
      skillLogs.push({
        id: `sl-breath-${idx}`,
        skillId: 'sk-breath',
        skillName: 'Дыхательные практики',
        time: '22:30',
        description: 'Квадратное дыхание 4-4-4-4, 7 минут',
        durationMin: 7,
      });
    }

    const activities = [];
    if (hasPickleball) {
      activities.push({
        id: `act-pb-${idx}`,
        time: '18:00',
        text: 'Играл 2 часа в пиклбол',
        tags: ['кардио'],
        durationMin: 120,
      });
    }
    if (hasContrast) {
      activities.push({
        id: `act-cs-${idx}`,
        time: '20:45',
        text: 'Контрастный душ 8 минут',
        tags: ['восстановление'],
        durationMin: 8,
      });
    }
    if (idx % 4 === 2 || isToday) {
      activities.push({
        id: `act-yoga-${idx}`,
        time: '21:15',
        text: 'Йога 30 минут перед сном',
        tags: ['мобильность'],
        durationMin: 30,
      });
    }

    const sleepDurationMin =
      i === -19
        ? 365 // 6h05m
        : i === -11
        ? 380
        : hasContrast
        ? 465 + (idx % 3) * 15 // ~7h45m - 8h15m
        : 415 + (idx % 4) * 12;

    const nervousBase = hasContrast ? 76 + (idx % 3) * 4 : 58 + (idx % 4) * 4;
    const nervous = isMissed ? 44 : i === -19 ? 46 : Math.min(95, nervousBase);

    days[dKey] = {
      date: dKey,
      meals,
      waterExtraMl: isToday ? 1250 : i === -19 ? 1100 : 1850 + (idx % 4) * 200,
      workout,
      skillLogs,
      activities,
      subjective: {
        nervous: isToday ? 74 : nervous,
        energy: isToday ? undefined : Math.min(95, nervous + 4),
        focus: isToday ? undefined : Math.min(94, nervous + 2),
      },
      sleep: {
        bedTime: hasContrast ? '23:15' : '00:05',
        wakeTime: hasContrast ? '07:15' : '07:10',
        durationMin: isToday ? 465 : sleepDurationMin,
        quality: hasContrast ? 86 : 70,
      },
    };
  }

  return {
    goals: DEFAULT_GOALS,
    skills,
    days,
    xp: {
      total: 3340, // Level 14!
      strength: 920,
      endurance: 780,
      mobility: 860,
      recovery: 780,
    },
  };
}

// Keep unused reference tree-shakable without warning
export { parseFreeText };
