from dataclasses import dataclass
from pathlib import Path
from struct import unpack

ASSETS = Path(__file__).resolve().parents[2] / "assets"
PRINT_DPI = 288


@dataclass(frozen=True)
class NameArea:
    left: float
    top: float
    right: float
    bottom: float
    baseline: float
    preferred_size: float

    @property
    def width(self) -> float:
        return self.right - self.left

    @property
    def height(self) -> float:
        return self.bottom - self.top


@dataclass(frozen=True)
class Template:
    png: Path
    pixels: tuple[int, int]
    name_font: Path
    name_area: NameArea
    book_y: float
    event_y: float
    color: tuple[float, float, float]

    @property
    def page_size(self) -> tuple[float, float]:
        # PDF points at the native PNG print resolution. No resampling.
        return tuple(dimension * 72 / PRINT_DPI for dimension in self.pixels)


GRAY = (87 / 255, 87 / 255, 86 / 255)
BROWN = (164 / 255, 138 / 255, 122 / 255)
DESCRIPTION_FONT = ASSETS / "font/shared/GothamRnd-Bold.otf"
BOOK_FONT = ASSETS / "font/shared/GothamRnd-Book.otf"

# Coordinates in PDF points, scaled to each PNG's native print dimensions.
TEMPLATES = {
    2023: Template(ASSETS / "png/2023.png", (3523, 2492), ASSETS / "font/2023/CrayonHandRegular2016Demo.ttf",
                   NameArea(180.018, 307.453, 700.731, 347.273, 340.97, 30), 384.691, 397.698, GRAY),
    2024: Template(ASSETS / "png/2024.png", (3431, 2439), ASSETS / "font/2024/Gaegu-Bold.ttf",
                   NameArea(188.06, 338.134, 669.69, 377.75, 371.447, 35), 410.663, 423.668, BROWN),
    2025: Template(ASSETS / "png/2025.png", (3483, 2496), ASSETS / "font/2025/DarumadropOne-Regular.ttf",
                   NameArea(185.035, 315.532, 685.715, 354.436, 344.335, 29), 393.34, 406.342, BROWN),
    2026: Template(ASSETS / "png/2026.png", (3437, 2450), ASSETS / "font/2026/KirangHaerang-Regular.ttf",
                   NameArea(190.078, 312.911, 669.172, 349.124, 345.022, 33), 384.236, 397.241, BROWN),
}


class PdfError(Exception):
    pass


class AssetUnavailable(PdfError):
    pass


class UnsupportedYear(PdfError):
    pass


class RenderingFailed(PdfError):
    pass


class NameLayoutError(PdfError):
    pass


def get_template(year: int) -> Template:
    try:
        template = TEMPLATES[int(year)]
    except (KeyError, ValueError, TypeError):
        raise UnsupportedYear("Template tahun tidak didukung.") from None
    for path in (template.png, template.name_font, DESCRIPTION_FONT, BOOK_FONT):
        if not path.is_file():
            raise AssetUnavailable(f"Aset PDF atau font tidak tersedia: {path.name}")
    try:
        with template.png.open("rb") as image:
            header = image.read(24)
        if len(header) != 24 or header[:8] != b"\x89PNG\r\n\x1a\n" or header[12:16] != b"IHDR":
            raise ValueError
        if unpack(">II", header[16:24]) != template.pixels:
            raise ValueError
    except (OSError, ValueError):
        raise AssetUnavailable(f"PNG tidak valid atau ukurannya berubah: {template.png.name}") from None
    return template
