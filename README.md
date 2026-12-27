# LifeOS • Черноморец Трекер (Telegram Bot + Mini App)

Комплексный трекер образа жизни, питания (КБЖУ, клетчатка, вода и 18 макро-/микронутриентов), сна, силовых тренировок (с расчётом e1RM), скиллов тела, произвольных активностей и субъективного состояния.

В центре интерфейса — **твой мультяшный персонаж во весь рост в футболке «Черноморец Одесса»**, который **меняет позу и анимируется** при каждом действии (пьёт воду из бутылки, ест, тягает гантели, тянется, спит, празднует!). Вокруг него — **круговое радиальное меню** для перехода во все разделы.

---

## Структура проекта

```
life-tracker-app/
├── .github/workflows/deploy.yml   # Автодеплой веб-версии на GitHub Pages
├── webapp/                        # Frontend (React + Vite + Tailwind + Recharts + Framer Motion)
│   ├── public/sprites/            # Вырезанные прозрачные PNG-спрайты персонажа
│   └── src/
│       ├── components/            # HeroStage, QuickInputBar, Dashboard, Nutrition, Workouts, Skills, Sleep, Calendar, Notes, Insights, Settings
│       ├── data/                  # Справочник нутриентов + продуктов + демо-история на 25 дней
│       └── utils/                 # Умный парсер русского текста, расчёты, localStorage, Telegram SDK
└── backend/                       # Backend (Python FastAPI + Aiogram 3 + SQLite/PostgreSQL + LLM)
    ├── run.py                     # Запуск API + Telegram-бота
    ├── bot.py                     # Обработчики текста, голосовых (Whisper) и кнопок (Сон / Пробуждение / +250 мл и др.)
    ├── api.py                     # REST API для синхронизации с Mini App (/api/quick-parse, /api/parse-multi)
    ├── ai_parser.py               # Whisper + LLM мульти-парсер (1 сообщение → сразу вода + треня + еда + скиллы) + fallback
    └── models.py                  # SQLAlchemy async модели (SQLite → PostgreSQL через DATABASE_URL)
```

---

## 1. Деплой веб-версии на GitHub Pages

1. Создай новый репозиторий на GitHub (например, `life-tracker-app`).
2. Залей туда содержимое папки `life-tracker-app/`:
   ```bash
   git init
   git add .
   git commit -m "Initial LifeOS Mini App"
   git branch -M main
   git remote add origin https://github.com/YOUR_USERNAME/life-tracker-app.git
   git push -u origin main
   ```
3. В настройках репозитория GitHub перейди в **Settings → Pages → Build and deployment → Source** и выбери **GitHub Actions**.
4. Через ~1 минуту workflow `.github/workflows/deploy.yml` соберёт и опубликует приложение по адресу:
   `https://YOUR_USERNAME.github.io/life-tracker-app/`
   *(Оно сразу работает автономно: локальный парсер, 25 дней реалистичных демо-данных, анимации персонажа и сохранение в `localStorage`!)*

---

## 2. Локальный запуск WebApp

```bash
cd webapp
npm install
npm run dev
```

---

## 3. Подключение Telegram-бота (Backend)

1. Создай бота в `@BotFather`, получи `BOT_TOKEN`.
2. Установи зависимости Python:
   ```bash
   cd backend
   python -m venv .venv
   source .venv/bin/activate  # Windows: .venv\Scripts\activate
   pip install -r requirements.txt
   ```
3. Скопируй `.env.example` в `.env` и заполни:
   - `BOT_TOKEN` — токен от `@BotFather`
   - `WEBAPP_URL` — ссылка на твой GitHub Pages (`https://YOUR_USERNAME.github.io/life-tracker-app/`)
   - `OPENAI_API_KEY` — опционально (если пусто, работает встроенный fallback-парсер)
   - `DATABASE_URL` — по умолчанию SQLite; для продакшена замени на `postgresql+asyncpg://...`
4. Запусти:
   ```bash
   python run.py
   ```
5. В `@BotFather` → **Bot Settings → Menu Button** укажи твою ссылку `WEBAPP_URL`.
6. По желанию в самом Mini App зайди в **Настройки → URL FastAPI-бэкенда** и вставь адрес своего API (или задай переменную репозитория GitHub `VITE_API_URL`).
