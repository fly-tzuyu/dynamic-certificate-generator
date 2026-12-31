"""Run a read-only connection check explicitly, never during test collection."""
from sqlalchemy import text

from app.database.connection import engine


def main() -> None:
    with engine.connect() as connection:
        result = connection.execute(text("SELECT version()"))
        print(result.scalar())


if __name__ == "__main__":
    try:
        main()
    except Exception as exc:
        raise SystemExit(f"Database check failed ({type(exc).__name__}).") from None
