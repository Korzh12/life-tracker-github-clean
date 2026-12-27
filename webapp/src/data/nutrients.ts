import { Micros, NutrientKey, NutrientMeta } from '../types';

export const NUTRIENT_META: NutrientMeta[] = [
  { key: 'vitA', label: 'Витамин A', unit: 'мкг', dailyGoal: 900, category: 'vitamin' },
  { key: 'vitC', label: 'Витамин C', unit: 'мг', dailyGoal: 90, category: 'vitamin' },
  { key: 'vitD', label: 'Витамин D', unit: 'МЕ', dailyGoal: 1000, category: 'vitamin' },
  { key: 'vitE', label: 'Витамин E', unit: 'мг', dailyGoal: 15, category: 'vitamin' },
  { key: 'vitB1', label: 'Витамин B1 (тиамин)', unit: 'мг', dailyGoal: 1.2, category: 'vitamin' },
  { key: 'vitB2', label: 'Витамин B2 (рибофлавин)', unit: 'мг', dailyGoal: 1.3, category: 'vitamin' },
  { key: 'vitB6', label: 'Витамин B6', unit: 'мг', dailyGoal: 1.7, category: 'vitamin' },
  { key: 'vitB9', label: 'Фолат (B9)', unit: 'мкг', dailyGoal: 400, category: 'vitamin' },
  { key: 'vitB12', label: 'Витамин B12', unit: 'мкг', dailyGoal: 2.4, category: 'vitamin' },
  { key: 'iron', label: 'Железо (Fe)', unit: 'мг', dailyGoal: 14, category: 'mineral' },
  { key: 'magnesium', label: 'Магний (Mg)', unit: 'мг', dailyGoal: 400, category: 'mineral' },
  { key: 'zinc', label: 'Цинк (Zn)', unit: 'мг', dailyGoal: 11, category: 'mineral' },
  { key: 'potassium', label: 'Калий (K)', unit: 'мг', dailyGoal: 3500, category: 'mineral' },
  { key: 'calcium', label: 'Кальций (Ca)', unit: 'мг', dailyGoal: 1000, category: 'mineral' },
  { key: 'selenium', label: 'Селен (Se)', unit: 'мкг', dailyGoal: 55, category: 'mineral' },
  { key: 'phosphorus', label: 'Фосфор (P)', unit: 'мг', dailyGoal: 700, category: 'mineral' },
  { key: 'omega3', label: 'Омега-3 (EPA/DHA)', unit: 'г', dailyGoal: 1.6, category: 'fatty' },
  { key: 'sodium', label: 'Натрий (Na)', unit: 'мг', dailyGoal: 2000, category: 'mineral', isLimit: true },
];

export const NUTRIENT_MAP: Record<NutrientKey, NutrientMeta> = Object.fromEntries(
  NUTRIENT_META.map((m) => [m.key, m])
) as Record<NutrientKey, NutrientMeta>;

export const emptyMicros = (): Micros => ({
  vitA: 0, vitC: 0, vitD: 0, vitE: 0,
  vitB1: 0, vitB2: 0, vitB6: 0, vitB9: 0, vitB12: 0,
  iron: 0, magnesium: 0, zinc: 0, potassium: 0, calcium: 0,
  omega3: 0, sodium: 0, selenium: 0, phosphorus: 0,
});

export interface FoodDbItem {
  id: string;
  name: string;
  keywords: string[];
  per100g: {
    kcal: number;
    protein: number;
    fat: number;
    carbs: number;
    fiber: number;
    waterMl: number;
    micros: Partial<Micros>;
  };
  defaultGrams: number;
  servingHint: string;
}

/** Values per 100g (representative USDA/nutrition reference values) */
export const FOOD_DB: FoodDbItem[] = [
  {
    id: 'pumpkin',
    name: 'Запечённая тыква',
    keywords: ['тыкв', 'pumpkin'],
    defaultGrams: 200,
    servingHint: '200 г',
    per100g: {
      kcal: 45, protein: 1.3, fat: 0.2, carbs: 10, fiber: 2.2, waterMl: 82,
      micros: { vitA: 425, vitC: 11, vitE: 1.1, vitB6: 0.08, vitB9: 20, potassium: 340, magnesium: 18, iron: 0.8, calcium: 24, zinc: 0.3, sodium: 5, phosphorus: 44 },
    },
  },
  {
    id: 'herring',
    name: 'Селёдка',
    keywords: ['селедк', 'селёдк', 'сельдь', 'herring'],
    defaultGrams: 150,
    servingHint: '150 г',
    per100g: {
      kcal: 195, protein: 18, fat: 13.5, carbs: 0, fiber: 0, waterMl: 62,
      micros: { vitD: 215, vitB12: 13.1, vitB6: 0.35, vitB2: 0.24, vitB1: 0.09, vitA: 32, vitE: 1.0, omega3: 2.1, selenium: 38, phosphorus: 235, potassium: 320, magnesium: 32, calcium: 57, iron: 1.1, zinc: 1.0, sodium: 850 },
    },
  },
  {
    id: 'pumpkin_seeds',
    name: 'Тыквенные семечки',
    keywords: ['тыквенн', 'семечк', 'семян тыкв'],
    defaultGrams: 50,
    servingHint: '50 г',
    per100g: {
      kcal: 559, protein: 30.2, fat: 49, carbs: 10.7, fiber: 6, waterMl: 5,
      micros: { magnesium: 592, zinc: 7.8, iron: 8.8, potassium: 809, phosphorus: 1233, vitE: 2.2, vitB1: 0.27, vitB2: 0.15, vitB6: 0.14, vitB9: 58, calcium: 46, selenium: 9.4, omega3: 0.1, sodium: 7 },
    },
  },
  {
    id: 'chicken_breast',
    name: 'Куриная грудка',
    keywords: ['куриц', 'грудк', 'курин', 'филе кур'],
    defaultGrams: 180,
    servingHint: '180 г',
    per100g: {
      kcal: 165, protein: 31, fat: 3.6, carbs: 0, fiber: 0, waterMl: 65,
      micros: { vitB6: 0.6, vitB12: 0.3, vitB2: 0.11, vitB1: 0.07, selenium: 27, phosphorus: 228, potassium: 256, magnesium: 29, zinc: 1.0, iron: 1.0, calcium: 15, sodium: 74 },
    },
  },
  {
    id: 'salmon',
    name: 'Лосось / сёмга',
    keywords: ['лосос', 'семг', 'сёмг', 'форел'],
    defaultGrams: 150,
    servingHint: '150 г',
    per100g: {
      kcal: 208, protein: 20, fat: 13.4, carbs: 0, fiber: 0, waterMl: 64,
      micros: { vitD: 526, vitB12: 3.2, vitB6: 0.64, vitB1: 0.23, vitB2: 0.16, vitB9: 26, vitE: 1.1, omega3: 2.26, selenium: 41, phosphorus: 240, potassium: 363, magnesium: 29, iron: 0.8, zinc: 0.6, sodium: 59 },
    },
  },
  {
    id: 'eggs',
    name: 'Яйца куриные',
    keywords: ['яйц', 'яичн', 'омлет', 'egg'],
    defaultGrams: 120,
    servingHint: '2 яйца (120 г)',
    per100g: {
      kcal: 155, protein: 12.6, fat: 10.6, carbs: 1.1, fiber: 0, waterMl: 75,
      micros: { vitA: 149, vitD: 87, vitE: 1.05, vitB12: 1.1, vitB2: 0.46, vitB6: 0.17, vitB9: 47, selenium: 30.8, phosphorus: 198, iron: 1.75, zinc: 1.3, calcium: 56, potassium: 138, magnesium: 12, omega3: 0.12, sodium: 124 },
    },
  },
  {
    id: 'beef_liver',
    name: 'Говяжья печень',
    keywords: ['печен', 'liver'],
    defaultGrams: 120,
    servingHint: '120 г',
    per100g: {
      kcal: 135, protein: 20.4, fat: 3.6, carbs: 3.9, fiber: 0, waterMl: 70,
      micros: { vitA: 4968, vitB12: 59.3, vitB2: 2.75, vitB6: 1.08, vitB9: 290, vitB1: 0.19, vitC: 1.9, iron: 6.5, zinc: 4.0, selenium: 39.7, phosphorus: 387, potassium: 313, magnesium: 18, sodium: 69 },
    },
  },
  {
    id: 'beef',
    name: 'Говядина',
    keywords: ['говядин', 'стейк', 'мяс', 'тевятин', 'фарш гов'],
    defaultGrams: 160,
    servingHint: '160 г',
    per100g: {
      kcal: 217, protein: 26, fat: 12, carbs: 0, fiber: 0, waterMl: 60,
      micros: { iron: 2.6, zinc: 6.3, vitB12: 2.6, vitB6: 0.37, vitB2: 0.18, selenium: 26, phosphorus: 200, potassium: 318, magnesium: 21, calcium: 18, sodium: 66 },
    },
  },
  {
    id: 'buckwheat',
    name: 'Гречка варёная',
    keywords: ['греч', 'buckwheat'],
    defaultGrams: 200,
    servingHint: '200 г',
    per100g: {
      kcal: 110, protein: 3.4, fat: 1.0, carbs: 21.3, fiber: 2.7, waterMl: 75,
      micros: { magnesium: 51, iron: 0.8, zinc: 0.6, potassium: 88, phosphorus: 70, vitB1: 0.04, vitB2: 0.04, vitB6: 0.08, vitB9: 14, calcium: 7, sodium: 4 },
    },
  },
  {
    id: 'oats',
    name: 'Овсянка',
    keywords: ['овсян', 'геркулес', 'oats'],
    defaultGrams: 70,
    servingHint: '70 г сухой',
    per100g: {
      kcal: 389, protein: 16.9, fat: 6.9, carbs: 66.3, fiber: 10.6, waterMl: 8,
      micros: { magnesium: 177, iron: 4.7, zinc: 4.0, phosphorus: 523, potassium: 429, calcium: 54, vitB1: 0.76, vitB2: 0.14, vitB6: 0.12, vitB9: 56, selenium: 28, sodium: 2 },
    },
  },
  {
    id: 'rice',
    name: 'Рис варёный',
    keywords: ['рис', 'rice'],
    defaultGrams: 180,
    servingHint: '180 г',
    per100g: {
      kcal: 130, protein: 2.7, fat: 0.3, carbs: 28, fiber: 0.4, waterMl: 68,
      micros: { magnesium: 12, iron: 0.2, zinc: 0.5, potassium: 35, phosphorus: 43, selenium: 7.5, vitB1: 0.02, vitB6: 0.09, sodium: 1 },
    },
  },
  {
    id: 'spinach',
    name: 'Шпинат',
    keywords: ['шпинат', 'spinach'],
    defaultGrams: 100,
    servingHint: '100 г',
    per100g: {
      kcal: 23, protein: 2.9, fat: 0.4, carbs: 3.6, fiber: 2.2, waterMl: 91,
      micros: { vitA: 469, vitC: 28, vitE: 2.0, vitB9: 194, vitB6: 0.2, vitB2: 0.19, iron: 2.7, magnesium: 79, potassium: 558, calcium: 99, zinc: 0.5, phosphorus: 49, sodium: 79, omega3: 0.14 },
    },
  },
  {
    id: 'broccoli',
    name: 'Брокколи',
    keywords: ['броккол', 'broccoli'],
    defaultGrams: 150,
    servingHint: '150 г',
    per100g: {
      kcal: 34, protein: 2.8, fat: 0.4, carbs: 6.6, fiber: 2.6, waterMl: 89,
      micros: { vitC: 89, vitA: 31, vitE: 0.8, vitB9: 63, vitB6: 0.18, vitB2: 0.12, potassium: 316, calcium: 47, magnesium: 21, iron: 0.7, zinc: 0.4, phosphorus: 66, sodium: 33 },
    },
  },
  {
    id: 'bell_pepper',
    name: 'Болгарский перец',
    keywords: ['перец', 'паприк'],
    defaultGrams: 120,
    servingHint: '120 г',
    per100g: {
      kcal: 31, protein: 1.0, fat: 0.3, carbs: 6.0, fiber: 2.1, waterMl: 92,
      micros: { vitC: 128, vitA: 157, vitE: 1.6, vitB6: 0.29, vitB9: 46, potassium: 211, magnesium: 12, iron: 0.4, calcium: 7, sodium: 4 },
    },
  },
  {
    id: 'avocado',
    name: 'Авокадо',
    keywords: ['авокад', 'avocado'],
    defaultGrams: 100,
    servingHint: '100 г',
    per100g: {
      kcal: 160, protein: 2, fat: 14.7, carbs: 8.5, fiber: 6.7, waterMl: 73,
      micros: { potassium: 485, magnesium: 29, vitE: 2.1, vitC: 10, vitB6: 0.26, vitB9: 81, vitB2: 0.13, vitB1: 0.07, iron: 0.6, zinc: 0.6, calcium: 12, phosphorus: 52, omega3: 0.11, sodium: 7 },
    },
  },
  {
    id: 'cottage_cheese',
    name: 'Творог 5%',
    keywords: ['творог', 'творож'],
    defaultGrams: 180,
    servingHint: '180 г',
    per100g: {
      kcal: 121, protein: 17, fat: 5, carbs: 2.5, fiber: 0, waterMl: 73,
      micros: { calcium: 164, phosphorus: 220, vitB12: 0.8, vitB2: 0.3, selenium: 14, potassium: 112, magnesium: 9, zinc: 0.4, iron: 0.4, vitA: 40, sodium: 180 },
    },
  },
  {
    id: 'greek_yogurt',
    name: 'Греческий йогурт',
    keywords: ['йогурт', 'кефир', 'ряженк'],
    defaultGrams: 180,
    servingHint: '180 г',
    per100g: {
      kcal: 73, protein: 10, fat: 2, carbs: 4, fiber: 0, waterMl: 82,
      micros: { calcium: 115, phosphorus: 135, vitB12: 0.75, vitB2: 0.28, potassium: 141, magnesium: 11, zinc: 0.5, selenium: 10, sodium: 36 },
    },
  },
  {
    id: 'banana',
    name: 'Банан',
    keywords: ['банан', 'banana'],
    defaultGrams: 120,
    servingHint: '1 банан (120 г)',
    per100g: {
      kcal: 89, protein: 1.1, fat: 0.3, carbs: 22.8, fiber: 2.6, waterMl: 75,
      micros: { potassium: 358, vitB6: 0.37, vitC: 8.7, magnesium: 27, vitB9: 20, calcium: 5, iron: 0.3, phosphorus: 22, sodium: 1 },
    },
  },
  {
    id: 'apple',
    name: 'Яблоко',
    keywords: ['яблок', 'apple'],
    defaultGrams: 160,
    servingHint: '1 яблоко (160 г)',
    per100g: {
      kcal: 52, protein: 0.3, fat: 0.2, carbs: 13.8, fiber: 2.4, waterMl: 86,
      micros: { vitC: 4.6, potassium: 107, magnesium: 5, calcium: 6, iron: 0.12, vitE: 0.18, phosphorus: 11, sodium: 1 },
    },
  },
  {
    id: 'walnuts',
    name: 'Грецкие орехи',
    keywords: ['грецк', 'орех', 'миндал', 'фундук', 'кешью'],
    defaultGrams: 30,
    servingHint: '30 г',
    per100g: {
      kcal: 654, protein: 15.2, fat: 65.2, carbs: 13.7, fiber: 6.7, waterMl: 4,
      micros: { omega3: 9.08, magnesium: 158, phosphorus: 346, potassium: 441, zinc: 3.1, iron: 2.9, calcium: 98, vitB6: 0.54, vitB1: 0.34, vitB9: 98, vitE: 0.7, selenium: 4.9, sodium: 2 },
    },
  },
  {
    id: 'lentils',
    name: 'Чечевица варёная',
    keywords: ['чечевиц', 'нут', 'фасол', 'боб'],
    defaultGrams: 180,
    servingHint: '180 г',
    per100g: {
      kcal: 116, protein: 9.0, fat: 0.4, carbs: 20.1, fiber: 7.9, waterMl: 70,
      micros: { iron: 3.3, vitB9: 181, magnesium: 36, potassium: 369, zinc: 1.3, phosphorus: 180, calcium: 19, vitB1: 0.17, vitB6: 0.18, selenium: 2.8, sodium: 2 },
    },
  },
  {
    id: 'berries',
    name: 'Ягоды (черника/смородина)',
    keywords: ['ягод', 'черник', 'смородин', 'малин', 'клубник', 'голубик'],
    defaultGrams: 120,
    servingHint: '120 г',
    per100g: {
      kcal: 57, protein: 0.7, fat: 0.3, carbs: 14.5, fiber: 3.0, waterMl: 84,
      micros: { vitC: 25, vitE: 0.6, potassium: 90, magnesium: 8, calcium: 12, iron: 0.4, vitB9: 10, sodium: 1 },
    },
  },
  {
    id: 'salad_mix',
    name: 'Салат из свежих овощей',
    keywords: ['салат', 'огур', 'помидор', 'томат', 'зелен'],
    defaultGrams: 200,
    servingHint: '200 г',
    per100g: {
      kcal: 22, protein: 1.1, fat: 0.2, carbs: 4.1, fiber: 1.5, waterMl: 94,
      micros: { vitC: 18, vitA: 42, potassium: 210, magnesium: 13, calcium: 18, iron: 0.5, vitB9: 28, vitE: 0.5, sodium: 15 },
    },
  },
  {
    id: 'olive_oil',
    name: 'Оливковое масло',
    keywords: ['оливков', 'масло'],
    defaultGrams: 15,
    servingHint: '1 ст.л. (15 г)',
    per100g: {
      kcal: 884, protein: 0, fat: 100, carbs: 0, fiber: 0, waterMl: 0,
      micros: { vitE: 14.3, omega3: 0.76, iron: 0.56, potassium: 1, sodium: 2 },
    },
  },
  {
    id: 'dark_chocolate',
    name: 'Тёмный шоколад 85%',
    keywords: ['шоколад', 'какао'],
    defaultGrams: 25,
    servingHint: '25 г',
    per100g: {
      kcal: 598, protein: 7.8, fat: 42.6, carbs: 45.9, fiber: 10.9, waterMl: 1,
      micros: { iron: 11.9, magnesium: 228, zinc: 3.3, potassium: 715, phosphorus: 308, calcium: 73, selenium: 6.8, sodium: 20 },
    },
  },
  {
    id: 'brazil_nut',
    name: 'Бразильский орех',
    keywords: ['бразильск'],
    defaultGrams: 10,
    servingHint: '2 шт (10 г)',
    per100g: {
      kcal: 659, protein: 14.3, fat: 67.1, carbs: 11.7, fiber: 7.5, waterMl: 3,
      micros: { selenium: 1917, magnesium: 376, zinc: 4.1, phosphorus: 725, potassium: 659, calcium: 160, iron: 2.4, vitE: 5.7, vitB1: 0.62 },
    },
  },
  {
    id: 'cheese',
    name: 'Твёрдый сыр',
    keywords: ['сыр', 'cheese', 'пармезан', 'моцарелл'],
    defaultGrams: 40,
    servingHint: '40 г',
    per100g: {
      kcal: 360, protein: 25, fat: 28, carbs: 1.5, fiber: 0, waterMl: 38,
      micros: { calcium: 720, phosphorus: 510, vitA: 260, vitB12: 1.5, vitB2: 0.37, zinc: 3.2, selenium: 16, magnesium: 28, sodium: 620 },
    },
  },
  {
    id: 'protein_shake',
    name: 'Протеиновый коктейль',
    keywords: ['протеин', 'whey', 'коктейль'],
    defaultGrams: 30,
    servingHint: '1 порция (30 г)',
    per100g: {
      kcal: 390, protein: 78, fat: 6, carbs: 8, fiber: 1, waterMl: 0,
      micros: { calcium: 450, phosphorus: 380, magnesium: 85, potassium: 480, vitB12: 1.2, vitB2: 0.8, sodium: 220 },
    },
  },
];

/** Suggests 2-3 simple foods that close a specific nutrient deficit */
export function suggestFoodsForNutrient(key: NutrientKey, count = 3): FoodDbItem[] {
  const scored = FOOD_DB
    .map((f) => {
      const val = (f.per100g.micros[key] ?? 0) * (f.defaultGrams / 100);
      return { food: f, val };
    })
    .filter((x) => x.val > 0)
    .sort((a, b) => b.val - a.val);
  return scored.slice(0, count).map((x) => x.food);
}
