from fastapi import APIRouter, Depends, HTTPException, Response
from sqlalchemy import inspect
from sqlalchemy.orm import Session

from app.database.session import get_db
from app.models import Certificate, Event
from app.pdf.service import CertificateData, generate_certificate
from app.pdf.templates import AssetUnavailable, NameLayoutError, RenderingFailed, UnsupportedYear
from app.schemas import column_type

router = APIRouter(prefix="/certificates", tags=["certificate PDF"])


def load_data(certificate_id: str, db: Session) -> CertificateData:
    table = inspect(Certificate).local_table
    key = next(iter(table.primary_key.columns))
    try:
        ident = column_type(key)(certificate_id)
    except (ValueError, TypeError):
        raise HTTPException(422, "ID sertifikat tidak valid.") from None
    certificate = db.get(Certificate, ident)
    if certificate is None:
        raise HTTPException(404, "Sertifikat tidak ditemukan.")

    event = db.get(Event, certificate.event_id)
    if event is None:
        raise HTTPException(404, "Event sertifikat tidak ditemukan.")
    return CertificateData(
        participant=certificate.participant_name,
        book_title=certificate.book_title,
        event_name=event.name,
        start_date=event.start_date,
        end_date=event.end_date,
        venue=event.venue,
        year=event.year,
    )


def render_response(certificate_id: str, db: Session, disposition: str) -> Response:
    data = load_data(certificate_id, db)
    try:
        pdf = generate_certificate(data)
    except UnsupportedYear as exc:
        raise HTTPException(422, str(exc)) from None
    except AssetUnavailable as exc:
        raise HTTPException(503, str(exc)) from None
    except NameLayoutError as exc:
        raise HTTPException(422, str(exc)) from None
    except RenderingFailed as exc:
        raise HTTPException(500, str(exc)) from None
    return Response(
        content=pdf, media_type="application/pdf",
        headers={"Content-Disposition": f'{disposition}; filename="certificate.pdf"',
                 "Cache-Control": "private, no-store"},
    )


@router.get("/{certificate_id}/preview")
def preview(certificate_id: str, db: Session = Depends(get_db)):
    return render_response(certificate_id, db, "inline")


@router.get("/{certificate_id}/download")
def download(certificate_id: str, db: Session = Depends(get_db)):
    return render_response(certificate_id, db, "attachment")
