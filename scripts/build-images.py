"""ヒーロー写真と料理写真を WebP に変換して images/ に書き出す。

使い方（リポジトリの直下で）:  python scripts/build-images.py
元の写真は images/ に置く（hero.* と food-1.* 〜 food-6.*。拡張子は jpg / jpeg / jfif / png のどれでもよい）。
ない写真は飛ばす。Pillow（pip install pillow）が必要。
"""
from pathlib import Path
from PIL import Image

ROOT = Path(__file__).resolve().parent.parent
SRC = ROOT / 'images'
OUT = ROOT / 'images'  # Cloudflare Pages はリポジトリをそのまま配信するので、/images/ はこのフォルダ
EXTS = ('.jpg', '.jpeg', '.jfif', '.png')


def find(stem):
    for ext in EXTS:
        p = SRC / (stem + ext)
        if p.exists():
            return p
    return None


def save(im, width, height, dest, quality):
    """中央で切り抜いて width×height にし、WebP で保存する。"""
    src_ratio = im.width / im.height
    ratio = width / height
    if src_ratio > ratio:  # 横が余る
        w = round(im.height * ratio)
        x = (im.width - w) // 2
        im = im.crop((x, 0, x + w, im.height))
    elif src_ratio < ratio:  # 縦が余る
        h = round(im.width / ratio)
        y = (im.height - h) // 2
        im = im.crop((0, y, im.width, y + h))
    im = im.resize((width, height), Image.LANCZOS)
    im.save(dest, 'WEBP', quality=quality, method=6)
    print(f'{dest.relative_to(ROOT)}  {width}x{height}  {dest.stat().st_size // 1024} KB')


def main():
    OUT.mkdir(parents=True, exist_ok=True)
    hero = find('hero')
    if hero:
        im = Image.open(hero).convert('RGB')
        if im.width < 1280:
            raise SystemExit(f'{hero.name} の幅が 1280 未満です（{im.width}px）')
        save(im, 1280, 720, OUT / 'hero-1280.webp', 76)
        save(im, 960, 540, OUT / 'hero-960.webp', 75)
        save(im, 640, 360, OUT / 'hero-640.webp', 74)
    for n in range(1, 7):
        p = find(f'food-{n}')
        if not p:
            print(f'food-{n}: 元の写真がないので飛ばします')
            continue
        im = Image.open(p).convert('RGB')
        # 帯の表示は1枚 154〜176px。画素密度 2〜3 の画面まで 400 / 800 で足りる
        save(im, 400, 400, OUT / f'food-{n}-400.webp', 74)
        save(im, 800, 800, OUT / f'food-{n}-800.webp', 72)


if __name__ == '__main__':
    main()
