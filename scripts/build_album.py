#!/usr/bin/env python3
"""album/ 폴더의 사진 이름을 읽어 album/album.json 을 만든다.

브라우저는 폴더 안 파일 목록을 읽을 수 없으므로, 이 스크립트가 목록(album.json)을
대신 만든다. GitHub Actions 가 album/ 에 사진이 push 될 때마다 자동으로 실행한다.
(직접 돌리려면:  python3 scripts/build_album.py)

────────────────────────────────────────────────────────────────────────────
파일 이름 규칙  (적고 싶은 것만 적으면 된다. 날짜 외에는 전부 생략 가능)

    날짜[_순번][_label_글귀].확장자

  날짜   2025-11-06 또는 20251106   연-월-일
         2025-11    또는 202511     연-월      (일을 모를 때)
         2025                       연         (월도 모를 때)
         ※ 하이픈이 있어도 없어도 된다(한 파일 안에서는 한 방식으로).
         ※ 날짜가 없는 사진은 맨 뒤로 간다.

  순번   같은 날짜(또는 같은 연/연-월) 안에서의 순서. 1~3자리 숫자.
         01 이 먼저 나온다. 없으면 파일 이름 순.

  글귀   `_label_` 뒤에 쓴 글이 사진 아래 글귀가 된다. 없으면 사진만 나온다.
         글귀 안에는 한글, 공백, 하이픈, 밑줄(_) 모두 써도 된다.

  예)
    2024-10-24_label_제20회 한국대학생 산업공학 프로젝트 경진대회.jpg
    2025-11_01_label_KIIE 대전.jpg
    2025-11_02.jpg              (글귀 없음, 2025-11 의 두 번째 사진)
    20190418_1.jpg              (하이픈 없는 형식도 가능, 2019-04-18 의 첫 번째 사진)
    2018.webp                   (연도만 아는 사진)

정렬: 최신 날짜가 위. 월/일을 모르면 00 으로 보고 같은 해의 가장 뒤에 둔다.
      같은 날짜면 순번 오름차순 → 파일 이름 순.
────────────────────────────────────────────────────────────────────────────
옵션
    --suggest   날짜가 이름에 없는 사진에 대해, 촬영 정보(EXIF)가 있으면 추천 이름을 출력
                (사진은 바꾸지 않는다. 메신저로 받은 사진은 EXIF 가 없을 수 있다.)
"""
import datetime
import json
import re
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
ALBUM = ROOT / "album"
OUT = ALBUM / "album.json"
EXTS = {".jpg", ".jpeg", ".png", ".webp", ".gif", ".avif"}

# 날짜 [_순번] [_label_글귀]
# 날짜는 2025-11-06 / 2025-11 / 20251106 / 202511 / 2025 모두 허용
# 201X 처럼 십 년 단위만 아는 사진은 그 연대의 가장 오래된 사진으로 취급(해당 연대 첫 해보다 앞)
NAME_RE = re.compile(
    r"^(?P<date>\d{4}-\d{2}-\d{2}|\d{4}-\d{2}|\d{8}|\d{6}|\d{4}|\d{3}X)"
    r"(?:_(?P<seq>\d{1,3}))?"
    r"(?:_label_(?P<label>.+))?$"
)

try:
    from PIL import Image, ImageOps  # 사진 비율(레이아웃용)과 EXIF 읽기에 사용
except ImportError:  # Pillow 가 없어도 목록은 만든다
    Image = ImageOps = None


def parse_date(text):
    """'2025' / '2025-11' / '2025-11-06' / '202511' / '20251106' -> (y, m, d). 잘못된 날짜면 None."""
    if re.fullmatch(r"\d{3}X", text):  # 201X -> 2010 보다 앞(= 같은 연대에서 가장 오래됨)
        return int(text[:3] + "0"), -1, 0
    digits = text.replace("-", "")
    y = int(digits[:4])
    m = int(digits[4:6]) if len(digits) >= 6 else 0
    d = int(digits[6:8]) if len(digits) >= 8 else 0
    try:
        datetime.date(y, m or 1, d or 1)
    except ValueError:
        return None
    return y, m, d


def normalize(key):
    """(y, m, d) -> '2025' / '2025-11' / '2025-11-06'  (album.json 에는 이 형식으로 저장)"""
    y, m, d = key
    if m == -1:
        return f"{y // 10}X"
    return f"{y:04d}" + (f"-{m:02d}" if m else "") + (f"-{d:02d}" if d else "")


def aspect(path):
    """높이/너비. 읽을 수 없으면 0.75."""
    if Image is None:
        return 0.75
    try:
        with Image.open(path) as im:
            im = ImageOps.exif_transpose(im)
            w, h = im.size
            return round(h / w, 3) if w else 0.75
    except Exception:
        return 0.75


def exif_date(path):
    if Image is None:
        return None
    try:
        with Image.open(path) as im:
            ex = im.getexif()
            v = ex.get_ifd(0x8769).get(36867) or ex.get(306)
            if v:
                return datetime.datetime.strptime(v[:10], "%Y:%m:%d").date().isoformat()
    except Exception:
        pass
    return None


def main():
    suggest = "--suggest" in sys.argv
    files = sorted(p for p in ALBUM.iterdir() if p.suffix.lower() in EXTS)
    items, warnings = [], []

    for p in files:
        m = NAME_RE.match(p.stem)
        date = seq = label = None
        key = None
        if m:
            key = parse_date(m["date"])
            if key is None:
                warnings.append(f"날짜가 올바르지 않음: {p.name}")
            else:
                date = normalize(key)
                seq = int(m["seq"]) if m["seq"] else None
                label = m["label"].strip() if m["label"] else None
        else:
            warnings.append(f"이름 규칙에 맞지 않아 맨 뒤에 둠: {p.name}")
            if suggest:
                d = exif_date(p)
                if d:
                    print(f"  추천: {p.name}  ->  {d}_{p.name}")
        items.append({"file": p.name, "date": date, "seq": seq, "label": label,
                      "r": aspect(p), "_key": key})

    def sort_key(it):
        if it["_key"] is None:  # 날짜 없음: 맨 뒤
            return (1, 0, 0, 0, 0, it["file"])
        y, mo, d = it["_key"]
        # 최신이 위(내림차순). 순번은 오름차순, 없으면 맨 앞이 아니라 순번 0 으로 본다.
        return (0, -y, -mo, -d, it["seq"] or 0, it["file"])

    items.sort(key=sort_key)
    out = [{k: v for k, v in it.items() if k not in ("_key", "seq")} for it in items]
    OUT.write_text(json.dumps(out, ensure_ascii=False, indent=1) + "\n", encoding="utf-8")

    print(f"{len(out)}장 -> {OUT.relative_to(ROOT)}")
    for w in warnings:
        print("  주의:", w)


if __name__ == "__main__":
    main()
