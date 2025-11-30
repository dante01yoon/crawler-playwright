# Implementation Plan

## 아키텍처 & 폴더 구조
- `src/`: Playwright 크롤러, 파서, 셀렉터 헬퍼, 레이트 리밋 유틸.
- `tests/`: E2E/통합 테스트 (`*.spec.ts`), 공유 픽스처.
- `streamlit/`: Streamlit 앱, 시각화 컴포넌트, 데이터 로더.
- `scripts/`: 일회성 유지보수/데이터 내보내기 스크립트.
- `data/` (git-무시): 캐시, CSV/trace 임시 파일.
- `docs/`: 런북과 운영 가이드.
- `memory-bank/`: 컨텍스트, PRD, 진행/트러블 기록.

## 기술 스택 & 규칙
- Playwright MCP (TypeScript, ES modules, async/await), Streamlit (Python) 연동.
- 셀렉터: `data-*` 또는 role 기반; UI 체인 의존 최소화.
- 스타일: 2-space indent, 120 chars 이하, kebab-case 파일명, `*.spec.ts` 테스트.
- 설정: `.env`에 UA, 스로틀 값, 마켓 코드; 비밀 커밋 금지.
- 로깅/캐싱: 크롤 결과를 `data/` 캐시 후 Streamlit에 전달; 불필요한 재호출 방지.

## 주요 컴포넌트
- `src/screener-crawler.ts`: TradingView Screener에서 Volume Top 50 추출.
- `src/news-crawler.ts`: TradingView 티커 뉴스 패널에서 최신 5~10건 추출(제목/링크/소스/시간) 및 캐시.
- `src/parsers/screener.ts`: 테이블 행 파싱/유효성 검사.
- `streamlit/app.py`: 테이블/필터/하이라이트/스파크라인(가능 시) 렌더링, 수동/주기 새로고침, 실시간 전광판(`st.empty` + 루프), 관심 티커(Session State), Plotly 캔들 탭, 뉴스 탭(TradingView 뉴스 캐시 표시).
- `tests/screener.spec.ts`: 정상 흐름, 50개 미만 행, 차단/백오프 시나리오 검증. 뉴스 크롤러 테스트 추가 예정.
