import os

from dotenv import load_dotenv
from sqlalchemy import URL, create_engine
from sqlalchemy.orm import sessionmaker

load_dotenv()


def database_url() -> URL:
    keys = ("DB_USER", "DB_PASSWORD", "DB_HOST", "DB_PORT", "DB_NAME")
    values = {key: os.getenv(key) for key in keys}
    if any(not value for value in values.values()):
        raise RuntimeError("Database configuration is incomplete.")
    return URL.create(
        "postgresql+psycopg", username=values["DB_USER"],
        password=values["DB_PASSWORD"], host=values["DB_HOST"],
        port=int(values["DB_PORT"]), database=values["DB_NAME"],
    )


engine = create_engine(database_url(), pool_pre_ping=True, hide_parameters=True)
SessionLocal = sessionmaker(bind=engine, autoflush=False, expire_on_commit=False)
