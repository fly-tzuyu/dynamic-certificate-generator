import pymupdf

from app.pdf.templates import RenderingFailed


class EmbeddedFont:
    def __init__(self, page, path, alias: str):
        self.alias = alias
        self.font = pymupdf.Font(fontfile=str(path))
        page.insert_font(fontname=alias, fontfile=str(path))

    def centered(self, page, text: str, y: float, size: float, minimum: float,
                 width: float, color: tuple[float, float, float]):
        draw_centered(page, [(self, text)], y, size, minimum, width, color)


def draw_centered(page, runs: list[tuple[EmbeddedFont, str]], y: float, size: float,
                  minimum: float, width: float, color: tuple[float, float, float]):
    """Center a line while preserving its individual font weights."""
    for font, text in runs:
        if any(not font.font.has_glyph(ord(char)) for char in text if not char.isspace()):
            raise RenderingFailed("Font tidak mendukung sebagian karakter teks.")

    def lengths(font_size):
        return [font.font.text_length(text, fontsize=font_size) for font, text in runs]

    total = sum(lengths(size))
    if total > width:
        size = max(minimum, size * width / total)
    widths = lengths(size)
    if sum(widths) > width + 0.1:
        raise RenderingFailed("Teks terlalu panjang untuk ruang template.")
    x = (page.rect.width - sum(widths)) / 2
    for (font, text), run_width in zip(runs, widths):
        if text:
            page.insert_text((x, y), text, fontname=font.alias, fontsize=size, color=color)
        x += run_width
