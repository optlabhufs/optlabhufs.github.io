#!/bin/bash
# 새 사진을 웹용으로 바꿔서 album/ 에 넣는다. (macOS 전용: 기본 설치된 sips 사용)
#   - HEIC(아이폰), PNG, 대용량 JPG -> 긴 쪽 1600px 이하 JPG(품질 85)
#   - 확장자가 잘못된 파일(.gif 인데 내용은 JPEG 등)도 내용 기준으로 JPG 로 저장
#   - 파일 이름(날짜_순번_label_글귀)은 그대로 두고 확장자만 .jpg 로 바꾼다.
#
# 사용법:   scripts/prepare_photos.sh  사진이_든_폴더
# 이름 규칙은 album/README.md 참고. 원본 폴더는 건드리지 않는다.
set -e
SRC="${1:?사용법: scripts/prepare_photos.sh 사진이_든_폴더}"
DST="$(cd "$(dirname "$0")/.." && pwd)/album"
mkdir -p "$DST"
n=0
for f in "$SRC"/*; do
  [ -f "$f" ] || continue
  case "$(echo "${f##*.}" | tr 'A-Z' 'a-z')" in jpg|jpeg|png|gif|heic|heif|webp|tif|tiff) ;; *) continue ;; esac
  stem="$(basename "${f%.*}")"
  sips -s format jpeg -s formatOptions 85 -Z 1600 "$f" --out "$DST/$stem.jpg" >/dev/null
  n=$((n+1))
done
echo "$n장 -> $DST"
echo "다음: python3 scripts/build_album.py  (또는 push 하면 자동 실행)"
