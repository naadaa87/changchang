# 창창 (CHANGCHANG FACTORY)

샷시·창호·유리도어 비교견적 플랫폼 홈페이지입니다.
고객은 그림 선택형 요청서로 견적을 요청하고, 운영자는 관리자 화면에서 요청을 확인해 파트너 견적을 **표준견적서** 형식으로 입력합니다. 고객은 접수번호로 진행 상황과 견적 비교표를 확인합니다.

## 구조

```
public/            배포되는 정적 파일 (Cloudflare Pages 출력 폴더)
  *.html           build.py 로 생성된 페이지
  assets/          style.css, app.js, home.js, request.js, track.js, admin.js
  img/             홈페이지 이미지 (구글 드라이브 '창창팩토리_홈페이지_이미지' 01~19)
  media/           브랜드 영상 changchang-brand.mp4 (홈 첫 화면·영상 팝업·소개 페이지)
functions/api/     Cloudflare Pages Functions (서버 API)
  requests.js      POST 견적 요청 접수 (사진 최대 4장)
  track.js         POST 접수번호 + 휴대폰 뒤 4자리로 조회
  partners.js      POST 파트너 입점 신청
  inquiries.js     POST 기업 고객 문의
  admin/[[path]].js 관리자 API (x-admin-key 필요)
lib/db.js          D1 스키마(자동 생성)·공통 함수
src/layout.html    공통 머리글·바닥글
src/pages/*.html   페이지 본문 (첫 줄 <!--{json}--> 에 제목·설명)
build.py           src → public 빌드 (python3 build.py)
```

## 페이지

| 주소 | 내용 |
|---|---|
| `/` | 홈 (우리 집 창호 / 매장 유리문 전환) |
| `/request` | 그림 선택형 견적 요청 (6단계) |
| `/track` | 내 견적 조회 · 표준견적서 비교표 |
| `/services` | 서비스 안내 (W-01~S-01, B-01) |
| `/repair` | 수리·증상으로 찾기 |
| `/products` | 자재·부품 가이드 |
| `/process` | 시공 과정 · 시공 기록 리포트 |
| `/compare` | 표준견적서 비교 예시 |
| `/guide` | 견적 준비 · 그린리모델링 이자지원 |
| `/partners` | 파트너 입점 안내 · 신청 |
| `/b2b` | 기업 고객 유지관리 · 문의 |
| `/about` · `/privacy` · `/terms` | 소개 · 개인정보처리방침 · 이용약관 |
| `/admin` | 관리자 (검색 노출 안 됨) |

## Cloudflare Pages 설정

- 프로젝트: `changchangfactory` (주소 https://changchangfactory.pages.dev) · 프로덕션 브랜치 `main`
- 빌드 명령: 없음 · 빌드 출력 디렉터리: `public`
- 바인딩: D1 데이터베이스 `changchang-db` → 변수 이름 **`DB`**
- 비밀값: **`ADMIN_KEY`** (관리자 로그인 키)
- 테이블은 첫 요청 때 자동으로 만들어집니다.

## 수정할 때

1. `src/pages/*.html` 또는 `public/assets/*` 를 고칩니다.
2. `python3 build.py` 로 `public/*.html` 을 다시 만듭니다.
3. `main` 에 push 하면 Cloudflare 가 자동으로 배포합니다.

사이트의 사진은 서비스 이해를 돕기 위한 연출 이미지입니다.

## 관리자 키(ADMIN_KEY) 설정

1. Cloudflare → Workers & Pages → `changchangfactory` → Settings → Variables and secrets → **Add**
2. Type **Secret**, Variable name **ADMIN_KEY**, Value 에 관리자 키 입력 → Save
3. Deployments 탭에서 최신 배포의 `…` → **Retry deployment** (또는 main 에 새 커밋 push)
4. https://changchangfactory.pages.dev/admin 에서 그 키로 로그인
