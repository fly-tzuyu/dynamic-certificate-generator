from datetime import date
from dataclasses import replace
from hashlib import sha256

import pymupdf
import pytest

from app.pdf.service import CertificateData, format_date_range, generate_certificate, save_certificate
from app.pdf.templates import AssetUnavailable, TEMPLATES, UnsupportedYear, get_template


@pytest.mark.parametrize("year", [2023, 2024, 2025, 2026])
def test_generate_preserves_template_and_embeds_fonts(year):
    template = TEMPLATES[year]
    original_hash = sha256(template.png.read_bytes()).digest()
    data = CertificateData("Nadia Putri", "The Book of Stories", "Karya Raya",
                           date(year, 9, 20), date(year, 9, 22), "Jakarta", year)
    result = generate_certificate(data)
    assert sha256(template.png.read_bytes()).digest() == original_hash
    with pymupdf.open(stream=result, filetype="pdf") as output:
        assert len(output) == 1
        assert output[0].rect.width == pytest.approx(template.page_size[0])
        assert output[0].rect.height == pytest.approx(template.page_size[1])
        images = output[0].get_images(full=True)
        assert len(images) >= 1
        background = next(image for image in images if image[2:4] == template.pixels)
        assert output[0].get_image_rects(background[0])[0] == output[0].rect
        text = output[0].get_text()
        for value in ("Nadia Putri", "The Book of Stories", "Karya Raya", "Jakarta"):
            assert value in text
        fonts = [font for font in output[0].get_fonts() if font[4] in
                 ("ParticipantFont", "DescriptionFont", "DescriptionBook")]
        assert len(fonts) == 3
        assert all(output.extract_font(font[0])[3] for font in fonts)
        spans = [span for block in output[0].get_text("dict")["blocks"]
                 for line in block.get("lines", []) for span in line["spans"]]
        assert any("The Book of Stories" in span["text"] and "Bold" in span["font"] for span in spans)
        assert any("to the " in span["text"] and "Book" in span["font"] for span in spans)


def test_reference_date_format():
    assert format_date_range(date(2023, 10, 28), date(2023, 11, 12)) == "28 October - 12 November 2023"
    assert format_date_range(date(2024, 9, 7), date(2024, 9, 29)) == "7 - 29 September 2024"


def test_unsupported_year():
    data = CertificateData("Name", "Book", "Event", date(2027, 1, 1),
                           date(2027, 1, 2), "Venue", 2027)
    with pytest.raises(UnsupportedYear):
        generate_certificate(data)


def test_missing_font(monkeypatch, tmp_path):
    monkeypatch.setitem(TEMPLATES, 2023, replace(TEMPLATES[2023], name_font=tmp_path / "missing.ttf"))
    data = CertificateData("Name", "Book", "Event", date(2023, 1, 1),
                           date(2023, 1, 2), "Venue", 2023)
    with pytest.raises(AssetUnavailable):
        generate_certificate(data)


def test_rejects_changed_png_dimensions(monkeypatch, tmp_path):
    invalid = tmp_path / "2023.png"
    invalid.write_bytes(b"\x89PNG\r\n\x1a\n" + b"\x00\x00\x00\x0dIHDR" +
                        b"\x00\x00\x00\x01\x00\x00\x00\x01")
    monkeypatch.setitem(TEMPLATES, 2023, replace(TEMPLATES[2023], png=invalid))
    with pytest.raises(AssetUnavailable, match="ukurannya berubah"):
        get_template(2023)


def test_save_does_not_overwrite(tmp_path):
    data = CertificateData("Name", "Book", "Event", date(2023, 1, 1),
                           date(2023, 1, 2), "Venue", 2023)
    output = tmp_path / "certificate.pdf"
    save_certificate(data, output)
    original = output.read_bytes()
    with pytest.raises(FileExistsError):
        save_certificate(data, output)
    assert output.read_bytes() == original
