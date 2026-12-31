"""Fit participant names into the measured, year-specific name area."""
from dataclasses import dataclass
from math import isfinite
from unicodedata import combining

from app.pdf.fonts import EmbeddedFont
from app.pdf.templates import NameArea, NameLayoutError

MIN_SIZE = 16.0
SIDE_PADDING = 2.0
LINE_GAP = 0.5


@dataclass(frozen=True)
class NameLayout:
    lines: tuple[str, ...]
    baselines: tuple[float, ...]
    size: float


def fit_name(text: str, font, area: NameArea) -> NameLayout:
    text = " ".join(text.split())
    if not text:
        raise NameLayoutError("Nama peserta tidak boleh kosong.")
    if any(not font.has_glyph(ord(char)) for char in text if not char.isspace()):
        raise NameLayoutError("Font nama tidak mendukung sebagian karakter peserta.")

    # PyMuPDF's font bbox bounds the ink of every glyph in the face.
    low, high = font.bbox.y0, font.bbox.y1
    height = high - low
    width = area.width - 2 * SIDE_PADDING
    if not isfinite(height) or height <= 0 or width <= 0:
        raise NameLayoutError("Area nama atau metrik font tidak valid.")

    def advance(line: str) -> float:
        return font.text_length(line, fontsize=1)

    text_width = advance(text)
    if not isfinite(text_width) or text_width <= 0:
        raise NameLayoutError("Nama peserta tidak memiliki lebar teks yang valid.")
    single_size = min(area.preferred_size, width / text_width, area.height / height)
    if single_size >= MIN_SIZE:
        first = area.top + high * single_size
        last = area.bottom + low * single_size
        baseline = min(max(area.baseline, first), last)
        return NameLayout((text,), (baseline,), single_size)

    def best_split(cuts):
        options = []
        for cut in cuts:
            left, right = text[:cut].strip(), text[cut:].strip()
            if not left or not right:
                continue
            a, b = advance(left), advance(right)
            if max(a, b) <= 0:
                continue
            size = min(area.preferred_size, width / max(a, b),
                       (area.height - LINE_GAP) / (2 * height))
            if size >= MIN_SIZE:
                options.append((size, -abs(a - b), left, right))
        return max(options) if options else None

    # Prefer word boundaries. Split a single oversized word only if necessary.
    split = best_split(i for i, char in enumerate(text) if char == " ")
    if split is None:
        split = best_split(i for i in range(1, len(text))
                           if not combining(text[i]) and text[i] != "\u200d"
                           and text[i - 1] != "\u200d")
    if split is None:
        raise NameLayoutError("Nama peserta tidak muat dalam dua baris pada ukuran minimum 16 pt.")

    size, _, left, right = split
    block_height = 2 * height * size + LINE_GAP
    first = area.top + (area.height - block_height) / 2 + high * size
    second = first + height * size + LINE_GAP
    return NameLayout((left, right), (first, second), size)


def draw_name(page, text: str, font: EmbeddedFont, area: NameArea, color) -> NameLayout:
    layout = fit_name(text, font.font, area)
    center = (area.left + area.right) / 2
    for line, baseline in zip(layout.lines, layout.baselines):
        width = font.font.text_length(line, fontsize=layout.size)
        page.insert_text((center - width / 2, baseline), line, fontname=font.alias,
                         fontsize=layout.size, color=color)
    return layout
