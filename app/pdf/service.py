from dataclasses import dataclass
from datetime import date, datetime
from pathlib import Path

import pymupdf

from app.pdf.fonts import EmbeddedFont, draw_centered
from app.pdf.names import draw_name
from app.pdf.templates import BOOK_FONT, DESCRIPTION_FONT, PdfError, RenderingFailed, get_template


@dataclass(frozen=True)
class CertificateData:
    participant: str
    book_title: str
    event_name: str
    start_date: date
    end_date: date
    venue: str
    year: int


MONTHS = ("January", "February", "March", "April", "May", "June",
          "July", "August", "September", "October", "November", "December")


def format_date_range(start: date, end: date) -> str:
    if isinstance(start, datetime):
        start = start.date()
    if isinstance(end, datetime):
        end = end.date()
    if end < start:
        raise RenderingFailed("Tanggal akhir event mendahului tanggal mulai.")
    start_month, end_month = MONTHS[start.month - 1], MONTHS[end.month - 1]
    if start == end:
        return f"{start.day} {start_month} {start.year}"
    if start.year != end.year:
        first = f"{start.day} {start_month} {start.year}"
    elif start.month != end.month:
        first = f"{start.day} {start_month}"
    else:
        first = str(start.day)
    return f"{first} - {end.day} {end_month} {end.year}"


def event_label(data: CertificateData) -> str:
    name = data.event_name.strip()
    if not name.endswith(str(data.year)):
        name = f"{name} {data.year}"
    return f"{name}, {format_date_range(data.start_date, data.end_date)}"


def generate_certificate(data: CertificateData) -> bytes:
    template = get_template(data.year)
    try:
        with pymupdf.open() as document:
            width, height = template.page_size
            page = document.new_page(width=width, height=height)
            # Embed the original pixels losslessly at their native print size.
            page.insert_image(page.rect, filename=str(template.png), keep_proportion=False)
            name_font = EmbeddedFont(page, template.name_font, "ParticipantFont")
            bold = EmbeddedFont(page, DESCRIPTION_FONT, "DescriptionFont")
            book = EmbeddedFont(page, BOOK_FONT, "DescriptionBook")
            draw_name(page, data.participant, name_font, template.name_area, template.color)
            draw_centered(page, [(book, "“"), (bold, data.book_title), (book, "”")],
                          template.book_y, 9, 7, page.rect.width * 0.72, template.color)
            draw_centered(page, [(book, "to the "), (bold, event_label(data)),
                                 (book, " at "), (bold, data.venue), (book, ".")],
                          template.event_y, 9, 7, page.rect.width * 0.74, template.color)
            return document.tobytes(garbage=3, deflate=True)
    except PdfError:
        raise
    except Exception as exc:
        raise RenderingFailed("Gagal merender sertifikat PDF.") from exc


def save_certificate(data: CertificateData, destination: Path) -> None:
    """Save a new PDF without overwriting any existing file."""
    pdf = generate_certificate(data)
    with destination.open("xb") as output:
        output.write(pdf)
