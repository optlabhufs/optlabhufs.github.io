# Optimization Lab @HUFS 웹사이트

글은 **`content/` 안의 마크다운(.md) 파일**에 있고, 페이지(.html)는 그 파일을 읽어 화면에 그립니다.
글을 고칠 때는 `.md` 파일만 열어서 고치고 push 하면 됩니다. 코드는 건드리지 않습니다.

## 폴더 구조

```
index.html  members.html  publications.html  research.html  awards.html  album.html  contact.html
                  ← 페이지 틀. 보통 고칠 일 없음
content/
  home.md                 홈: 제목 아래 소개 문장 + Research 소개
  members/professor.md    교수님 소개 (사진, 연락처, 학력, 경력, 수상)
  members/students.md     현재 학생 (표)
  members/alumni.md       졸업생·인턴 (표)
  publications.md         논문 목록 (홈의 Recent Publications 도 여기서 자동으로 가져감)
  awards.md               수상 목록 (Awards 페이지, 홈의 Recent Awards 도 여기서 자동으로 가져감)
  research.md             Patents, Projects
  contact.md              이메일, 호실, 주소
album/                    앨범 사진 (이름 규칙: album/README.md)
images/                   로고, 메인 그림, 교수님 사진 (페이지 꾸미는 이미지)
assets/                   site.css(색·글꼴), site.js(메뉴·불러오기), vendor/marked(마크다운 변환기)
scripts/                  build_album.py(앨범 목록), prepare_photos.sh(사진 변환)
```

## 무엇을 고치려면?

| 하고 싶은 것 | 고칠 파일 |
|---|---|
| 새 논문 추가 | `content/publications.md` 맨 위(해당 구분)에 한 줄 |
| 새 수상 추가 | `content/awards.md` 맨 위(해당 연도)에 항목 추가 |
| 학생 입학·졸업 | `students.md` 에서 줄 삭제 → `alumni.md` 에 줄 추가 |
| 교수님 약력 수정 | `content/members/professor.md` |
| 교수님 사진 교체 | `images/professor.jpg` 파일 교체 |
| 연락처·주소 | `content/contact.md` |
| 상단 메뉴 이름·순서 | `assets/site.js` 맨 위 `NAV` |
| 색, 글꼴 | `assets/site.css` 맨 위 `:root` 변수 |
| 앨범 사진 | `album/` 에 사진 넣기 (`album/README.md`) |

## 마크다운 쓰는 법 (이 사이트에서 쓰는 것만)

- `## 제목` : 섹션 제목.  `**굵게**` : 굵은 글씨.  `[글자](https://주소)` : 링크.
- **`- 라벨 | 내용`** 줄들 : 왼쪽에 라벨, 오른쪽에 내용이 놓이는 목록 (논문, 경력, 연락처 등).
  - 논문: `- 2026 | **Jaegwan Joo** and **Chungmok Lee**, “제목,” 학술지, …`
  - 연구실 구성원 이름은 `**이름**` 으로 감싸면 굵게 나옵니다.
- **표**(학생·졸업생): 맨 윗줄은 제목 줄, 그 아래 `|---|---|` 줄, 그다음부터 한 사람이 한 줄.
  제목(`## Master Students`) 옆 숫자는 표의 줄 수로 **자동 계산**됩니다.
- `<!-- ... -->` 로 감싼 글은 화면에 나오지 않는 **메모**입니다. 각 파일 맨 위 메모에 그 파일의 형식이 적혀 있습니다.

### 수상 항목 형식 (`awards.md`)
```
## 2024
### 제20회 한국대학생 산업공학 프로젝트 경진대회 | 동상
- 수상자: **최서여**, 이의진, **이충목**\*
- 작품: 작품 제목          ← 없으면 이 줄 생략
- 주관: 대한산업공학회(KIIE)  ← 없으면 이 줄 생략
- 링크: https://...         ← 있으면 대회명에 링크가 걸림
```
'수상자:' '작품:' '주관:' '링크:' 글자는 그대로 써야 합니다. 지도교수 표시 `*` 는 `\*` 로 씁니다.

## 내 컴퓨터에서 미리보기
브라우저는 파일을 더블클릭해서 열면 `.md` 를 못 읽습니다. 터미널에서:
```
cd lab-site
python3 -m http.server
```
그다음 http://localhost:8000 을 엽니다. 글을 고치고 새로고침하면 바로 반영됩니다.
(앨범 사진을 추가·이름 변경했을 때만 `python3 scripts/build_album.py` 를 한 번 실행)

## 깃허브에 올리기
- 저장소 Settings → Pages 에서 branch 를 `main`, 폴더를 `/ (root)` 로 지정하면 사이트가 열립니다.
- 앨범 목록(`album/album.json`)은 사진을 push 하면 GitHub Actions 가 자동으로 다시 만듭니다.
  (Settings → Actions → General → Workflow permissions 가 "Read and write" 여야 합니다.)

## 알아 둘 점
- 이 사이트는 브라우저가 `.md` 를 읽어서 그리는 방식입니다. 인터넷 연결이 없어도 동작하도록 마크다운 변환기는 `assets/vendor/` 에 같이 들어 있습니다. 구글 글꼴과 구글 지도만 인터넷이 필요합니다.
- 연구실 구성원이 아닌 사람의 이름까지 굵게 하고 싶으면 마크다운에서 그 이름을 `**` 로 감싸면 됩니다.
