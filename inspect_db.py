"""Inspect existing PostgreSQL metadata without modifying the database."""

from sqlalchemy import inspect, text

from app.database.connection import engine


def main() -> None:
    with engine.connect() as connection:
        with connection.begin():
            connection.execute(text("SET TRANSACTION READ ONLY"))
            inspector = inspect(connection)
            for schema in inspector.get_schema_names():
                if schema.startswith("pg_") or schema == "information_schema":
                    continue
                for table in inspector.get_table_names(schema=schema):
                    print(f"{schema}.{table}")
                    for column in inspector.get_columns(table, schema=schema):
                        print(f"  {column['name']}: {column['type']} nullable={column['nullable']}")
                    print("  PK:", inspector.get_pk_constraint(table, schema=schema)["constrained_columns"])
                    for fk in inspector.get_foreign_keys(table, schema=schema):
                        print("  FK:", fk["constrained_columns"], fk["referred_table"], fk["referred_columns"])


if __name__ == "__main__":
    try:
        main()
    except Exception as exc:
        raise SystemExit(f"Database inspection failed ({type(exc).__name__}).") from None
