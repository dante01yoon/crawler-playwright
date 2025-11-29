# Progress

## 완료
- PRD 한글화: TradingView Screener 기반, Volume Top 50 크롤링 및 Streamlit 대시보드 요구사항 정의.
- AGENTS 업데이트: Playwright MCP + 메모리뱅크 지침 반영.
- 초기 구현: TypeScript 크롤러/캐시/CLI 스켈레톤(`src/`), Streamlit 앱 뼈대(`streamlit/app.py`), 테스트 스켈레톤(`tests/screener.spec.ts`), 패키지/tsconfig 및 gitignore 정리.

## 진행 중
- Streamlit UI 보강: 필터/검색, 스파크라인(가능 시) 추가 설계.

## 예정
- 크롤러 검증 및 보강(실제 DOM 기준), 캐시 TTL/에러 핸들링 강화, Volume 정렬 확인.
- 테스트 활성화 및 시나리오 추가(행 부족/차단/레이트 리밋).
- Streamlit 기능 확장 및 자동 새로고침 옵션, lint/format 도입.
