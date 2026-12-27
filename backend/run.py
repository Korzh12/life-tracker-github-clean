import asyncio
import os
import uvicorn
from dotenv import load_dotenv
from aiogram import Bot
from models import init_db
from bot import create_dispatcher
from api import app


async def main():
    load_dotenv()
    await init_db()

    host = os.getenv("API_HOST", "0.0.0.0")
    port = int(os.getenv("API_PORT", "8000"))
    token = os.getenv("BOT_TOKEN", "").strip()

    config = uvicorn.Config(app, host=host, port=port, log_level="info")
    server = uvicorn.Server(config)

    if token and token != "your_telegram_bot_token_here":
        bot = Bot(token=token)
        dp = create_dispatcher()
        print(f"Starting FastAPI on http://{host}:{port} and Telegram Bot polling...")
        await asyncio.gather(
            server.serve(),
            dp.start_polling(bot),
        )
    else:
        print(f"BOT_TOKEN not set — running FastAPI only on http://{host}:{port}")
        await server.serve()


if __name__ == "__main__":
    asyncio.run(main())
