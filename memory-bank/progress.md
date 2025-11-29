# Progress

## 완료
- PRD 작성/한글화: TradingView Screener 기반, Volume Top 50 크롤링 및 Streamlit 대시보드 요구사항 정의.
- AGENTS 업데이트: Playwright MCP + 메모리뱅크 사용 지침 반영.

## 진행 중
- 셀렉터/마켓 정렬 전략 수립: TradingView 테이블 DOM 확인 및 안정적 추출 방식 결정.
- Streamlit UI 설계: 테이블/필터/상승·하락 하이라이트 구조 초안 작성.

## 예정
- 크롤러 스켈레톤 구현(`src/screener-crawler.ts`) 및 캐시 연동.
- 테스트 추가(`tests/screener.spec.ts`): 정상/행 부족/레이트 리밋/차단 시나리오.
- Streamlit 연동 및 수동/주기 새로고침 구현.
