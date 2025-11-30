# crawler-playwright

TradingView 스크리너(거래량 Top 50)를 Playwright(TypeScript)로 크롤링하고, Streamlit 대시보드로 시각화하는 프로젝트입니다. PRD·진행 내역은 `memory-bank/`를 참고하세요.

## 요구사항
- Node.js 18+ (Playwright, ts-node, TypeScript)
- Python 3.9+ (Streamlit, pandas)

## 설치
```bash
npm install
```
Playwright 브라우저가 필요하면(기본 번들 설치):
```bash
pnpm exec playwright install chromium
```
시스템 크롬을 쓰려면 `PLAYWRIGHT_CHROMIUM_PATH=/Applications/Google\\ Chrome.app/Contents/MacOS/Google\\ Chrome` 처럼 실행 파일 경로를 지정하세요.
Python 의존성(uv 권장):
```bash
uv venv .venv
source .venv/bin/activate  # Windows: .venv\Scripts\activate
uv pip install -r requirements.txt
```

## 실행
- 크롤링(캐시 생성 `data/screener-cache.json`):  
  ```bash
  npm run crawl
  ```
- 대시보드 실행:  
  ```bash
  npm run start:dashboard
  ```
  (사이드바의 “크롤 새로고침” 버튼이 `npm run crawl`을 호출합니다.)
- 캐시 파일: `data/screener-cache.json` (크롤 시 자동 생성)

## 구조
- `src/`: 크롤러(`screener-crawler.ts`), 캐시/타입, CLI(`index.ts`)
- `tests/`: E2E 스펙(네트워크 필요, 기본 skip)
- `streamlit/`: Streamlit 앱(`app.py`)
- `data/`: 크롤 결과 캐시(JSON, git 무시)
- `memory-bank/`: PRD, 진행, 트러블 기록

## 참고
- 크롤러는 테이블 헤더 텍스트를 기반으로 컬럼을 매핑하고 Volume 헤더 클릭으로 내림차순 정렬을 시도합니다.
- K/M/B/T 단위를 숫자로 변환합니다.
- 목표/범위/마일스톤은 `memory-bank/stock-dashboard-prd.md` 참조.
