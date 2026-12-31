from datetime import date

from fastapi.testclient import TestClient
from sqlalchemy import Column, Date, ForeignKey, Integer, MetaData, String, Table, create_engine, inspect
from sqlalchemy.orm import sessionmaker
from sqlalchemy.pool import StaticPool

import app.main as main
from app.database.session import get_db


def test_certificate_crud(monkeypatch):
    # An isolated in-memory database. Never connects to PostgreSQL.
    engine = create_engine(
        "sqlite://", connect_args={"check_same_thread": False}, poolclass=StaticPool
    )
    metadata = MetaData()
    Table("events", metadata, Column("id", Integer, primary_key=True),
          Column("name", String), Column("year", Integer), Column("start_date", Date),
          Column("end_date", Date), Column("venue", String))
    Table(
        "certificates", metadata,
        Column("id", Integer, primary_key=True),
        Column("event_id", Integer, ForeignKey("events.id"), nullable=False),
        Column("participant_name", String, nullable=False),
        Column("book_title", String, nullable=False),
    )
    assert inspect(engine).get_table_names() == []
    metadata.create_all(engine)
    with engine.begin() as connection:
        connection.execute(metadata.tables["events"].insert().values(
            id=1, name="Karya Raya", year=2025, start_date=date(2025, 9, 20),
            end_date=date(2025, 9, 22), venue="Jakarta"))
    factory = sessionmaker(bind=engine)

    def test_db():
        with factory() as db:
            yield db

    monkeypatch.setattr(main, "engine", engine)
    main.app.dependency_overrides[get_db] = test_db
    try:
        with TestClient(main.app) as client:
            events = client.get("/events")
            assert events.status_code == 200
            assert events.json() == [{
                "id": 1, "name": "Karya Raya", "year": 2025,
                "start_date": "2025-09-20", "end_date": "2025-09-22", "venue": "Jakarta",
            }]
            response = client.post("/certificates", json={
                "event_id": 1, "participant_name": "Test", "book_title": "Stories"})
            assert response.status_code == 201
            ident = response.json()["id"]
            assert client.get("/certificates").status_code == 200
            assert client.get(f"/certificates/{ident}").json()["participant_name"] == "Test"
            for endpoint, disposition in (("preview", "inline"), ("download", "attachment")):
                pdf = client.get(f"/certificates/{ident}/{endpoint}")
                assert pdf.status_code == 200
                assert pdf.headers["content-type"] == "application/pdf"
                assert pdf.headers["content-disposition"].startswith(disposition)
                assert pdf.content.startswith(b"%PDF")
                assert client.get(f"/certificates/999/{endpoint}").status_code == 404
            assert client.patch(f"/certificates/{ident}", json={"participant_name": "Updated"}).status_code == 200
            assert client.patch(f"/certificates/{ident}", json={"participant_name": "W" * 500}).status_code == 200
            too_long = client.get(f"/certificates/{ident}/preview")
            assert too_long.status_code == 422
            assert "dua baris" in too_long.json()["detail"]
            assert client.patch(f"/certificates/{ident}", json={"unknown": 1}).status_code == 422
            assert client.delete(f"/certificates/{ident}").status_code == 204
            assert client.get(f"/certificates/{ident}").status_code == 404
    finally:
        main.app.dependency_overrides.clear()
        engine.dispose()
