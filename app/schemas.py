"""Build Pydantic schemas from the inspected certificate table."""
from typing import Any

from pydantic import BaseModel, ConfigDict, create_model
from sqlalchemy import Table


class SchemaBase(BaseModel):
    model_config = ConfigDict(extra="forbid", from_attributes=True)


def column_type(column: Any) -> type:
    try:
        return column.type.python_type
    except NotImplementedError:
        raise RuntimeError(f"Unsupported column type: {column.name}") from None


def certificate_schemas(table: Table):
    create_fields, update_fields, read_fields = {}, {}, {}
    for column in table.columns:
        typ = column_type(column)
        nullable_type = typ | None if column.nullable else typ
        read_fields[column.name] = (nullable_type, ...)
        generated = column.primary_key and (
            column.autoincrement is True or column is table.autoincrement_column
            or column.server_default is not None or column.default is not None
        )
        if generated:
            continue
        required = not column.nullable and column.default is None and column.server_default is None
        create_fields[column.name] = (nullable_type, ... if required else None)
        if not column.primary_key:
            update_fields[column.name] = (nullable_type, None)
    return (
        create_model("CertificateCreate", __base__=SchemaBase, **create_fields),
        create_model("CertificateUpdate", __base__=SchemaBase, **update_fields),
        create_model("CertificateRead", __base__=SchemaBase, **read_fields),
    )
