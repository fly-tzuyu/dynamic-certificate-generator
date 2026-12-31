from fastapi import APIRouter, Depends, HTTPException, Response
from sqlalchemy import Table, select
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from app.database.session import get_db
from app.models import Certificate
from app.schemas import certificate_schemas, column_type


def certificate_router(table: Table) -> APIRouter:
    Create, Update, Read = certificate_schemas(table)
    key = next(iter(table.primary_key.columns))
    router = APIRouter(prefix="/certificates", tags=["certificates"])

    def find(certificate_id: str, db: Session):
        try:
            value = column_type(key)(certificate_id)
        except (ValueError, TypeError):
            raise HTTPException(422, "Invalid certificate ID") from None
        item = db.get(Certificate, value)
        if item is None:
            raise HTTPException(404, "Certificate not found")
        return item

    def commit(db: Session):
        try:
            db.commit()
        except IntegrityError:
            db.rollback()
            raise HTTPException(409, "Database constraint violation") from None

    @router.post("", response_model=Read, status_code=201)
    def create_certificate(payload: Create, db: Session = Depends(get_db)):
        item = Certificate()
        for name, value in payload.model_dump(exclude_unset=True).items():
            setattr(item, name, value)
        db.add(item)
        commit(db)
        db.refresh(item)
        return item

    @router.get("", response_model=list[Read])
    def list_certificates(db: Session = Depends(get_db)):
        return db.scalars(select(Certificate).order_by(key)).all()

    @router.get("/{certificate_id}", response_model=Read)
    def get_certificate(certificate_id: str, db: Session = Depends(get_db)):
        return find(certificate_id, db)

    @router.patch("/{certificate_id}", response_model=Read)
    def update_certificate(certificate_id: str, payload: Update, db: Session = Depends(get_db)):
        item = find(certificate_id, db)
        for name, value in payload.model_dump(exclude_unset=True).items():
            setattr(item, name, value)
        commit(db)
        db.refresh(item)
        return item

    @router.delete("/{certificate_id}", status_code=204)
    def delete_certificate(certificate_id: str, db: Session = Depends(get_db)):
        db.delete(find(certificate_id, db))
        commit(db)
        return Response(status_code=204)

    return router
