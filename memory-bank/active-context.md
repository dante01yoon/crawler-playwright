# Active Context
- Playwright MCP + Streamlit 대시보드 작업 진행: TradingView Screener 거래량 Top 50 크롤링 → 캐시 → Streamlit 테이블/모버즈 뷰.
- 신규 작업: TypeScript 크롤러/캐시/CLI 스켈레톤, Streamlit 앱 뼈대, 테스트 스켈레톤 추가.
- DOM 확인: TradingView 테이블 헤더/행 구조 확인, Volume 헤더 클릭으로 내림차순 정렬 시도, K/M/B/T 단위 파서 반영.
- Streamlit 고도화: 자동 갱신 전광판 루프, Session State 기반 관심 티커 관리, Plotly 캔들 차트(샘플), 탭(시세/뉴스) 레이아웃 적용.
- 다음 할 일: 테스트 활성화(네트워크 허용 시), 셀렉터 안정성 재검증, lint/format 도입, 실데이터 캔들/뉴스 연동, 자동 갱신 루프 안전성 추가 검토.
