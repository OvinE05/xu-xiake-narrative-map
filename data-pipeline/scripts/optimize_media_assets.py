"""Run after gallery cleanup with Python 3 and Pillow (WebP enabled)."""

from pathlib import Path

from PIL import Image, ImageOps


ASSETS = Path(__file__).resolve().parents[2] / "frontend" / "public" / "assets"
PHOTOS = ASSETS / "photos"


def webp(image: Image.Image, target: Path, width: int, quality: int) -> int:
    # Never enlarge a small original. Both sizes derive from the same decoded source.
    if image.width > width:
        height = round(image.height * width / image.width)
        image = image.resize((width, height), Image.Resampling.LANCZOS)
    image.save(target, "WEBP", quality=quality, method=5)
    return target.stat().st_size


def main() -> None:
    photos = sorted(p for p in PHOTOS.iterdir()
                    if p.is_file() and p.suffix.lower() in {".jpg", ".jpeg", ".png", ".webp"})
    if not photos or len({p.stem for p in photos}) != len(photos):
        raise ValueError("Expected photos with unique basenames")
    for folder in ("thumbs", "medium"):
        (PHOTOS / folder).mkdir(exist_ok=True)

    thumbs = medium = 0
    for path in photos:
        name = path.stem + ".webp"
        with Image.open(path) as source:
            image = ImageOps.exif_transpose(source).convert("RGB")
            thumbs += webp(image, PHOTOS / "thumbs" / name, 320, 58)
            medium += webp(image, PHOTOS / "medium" / name, 960, 74)
    total = sum(p.stat().st_size for p in photos)
    print(f"{len(photos)} photos (bytes): originals={total}, thumbs={thumbs}, medium={medium}")

    panorama = ASSETS / "prologue_panorama.png"
    with Image.open(panorama) as source:
        desktop = webp(source, panorama.with_suffix(".webp"), source.width, 78)
        mobile = webp(source, ASSETS / "prologue_panorama_mobile.webp", 768, 70)
    print(f"Panorama (bytes): original={panorama.stat().st_size}, desktop={desktop}, mobile={mobile}")


if __name__ == "__main__":
    main()
