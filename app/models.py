"""Map existing tables without creating or altering them."""
from sqlalchemy import MetaData, Table, inspect
from sqlalchemy.engine import Engine
from sqlalchemy.orm import registry


class Event:
    pass


class Certificate:
    pass


mapper_registry = registry()


def reflect_models(engine: Engine) -> tuple[Table, Table]:
    names = inspect(engine).get_table_names()

    def resolve(name: str) -> str:
        matches = [n for n in names if n.lower() in (name, name + "s")]
        if len(matches) != 1:
            raise RuntimeError(f"Cannot uniquely identify existing {name} table.")
        return matches[0]

    metadata = MetaData()
    event = Table(resolve("event"), metadata, autoload_with=engine)
    certificate = Table(resolve("certificate"), metadata, autoload_with=engine)
    if len(certificate.primary_key.columns) != 1:
        raise RuntimeError("Certificate requires a single-column primary key.")
    mapper_registry.map_imperatively(Event, event)
    mapper_registry.map_imperatively(Certificate, certificate)
    return event, certificate
