from datetime import date
from hashlib import sha256

import pymupdf
import pytest

from app.pdf.names import MIN_SIZE, SIDE_PADDING, fit_name
from app.pdf.service import CertificateData, generate_certificate
from app.pdf.templates import NameLayoutError, TEMPLATES

WORDS = ("Muhammad Alif Fathurrahman Pratama Wijaya Kusumawardani "
         "Ahmad Nurhidayat Ramadhansyah Wiranegara").split()
LONG_NAME = "Muhammad Alif Fathurrahman Pratama Wijaya Kusumawardani"


@pytest.mark.parametrize("year", [2023, 2024, 2025, 2026])
@pytest.mark.parametrize("name", [" ".join(WORDS[:n]) for n in range(1, 11)] + [LONG_NAME])
def test_names_fit_and_render(year, name):
    template = TEMPLATES[year]
    area = template.name_area
    font = pymupdf.Font(fontfile=str(template.name_font))
    layout = fit_name(name, font, area)
    assert 1 <= len(layout.lines) <= 2
    assert MIN_SIZE <= layout.size <= area.preferred_size <= 35
    assert " ".join(layout.lines) == name
    for line, baseline in zip(layout.lines, layout.baselines):
        width = font.text_length(line, fontsize=layout.size)
        assert width <= area.width - 2 * SIDE_PADDING + 0.01
        assert baseline - font.bbox.y1 * layout.size >= area.top - 0.01
        assert baseline - font.bbox.y0 * layout.size <= area.bottom + 0.01

    original = sha256(template.png.read_bytes()).digest()
    data = CertificateData(name, "The Book", "Karya Raya", date(year, 9, 1),
                           date(year, 9, 2), "Jakarta", year)
    with pymupdf.open(stream=generate_certificate(data), filetype="pdf") as doc:
        assert len(doc) == 1
        assert doc[0].get_pixmap().width > 0
    assert sha256(template.png.read_bytes()).digest() == original


@pytest.mark.parametrize("year", [2023, 2024, 2025, 2026])
def test_two_lines_and_unrenderable_name(year):
    template = TEMPLATES[year]
    font = pymupdf.Font(fontfile=str(template.name_font))
    layout = fit_name(" ".join(WORDS), font, template.name_area)
    assert len(layout.lines) == 2
    with pytest.raises(NameLayoutError, match="dua baris"):
        fit_name("W" * 500, font, template.name_area)
