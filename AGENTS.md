# Repository Guidelines

## 프로젝트 구조
- `src/`: Playwright 크롤러, 페이지 모델, 유틸(셀렉터, 파서, 레이트 리밋 헬퍼).
- `tests/`: E2E 스펙(`*.spec.ts`)과 픽스처; `src/` 구조를 거울처럼 맞춘다.
- `scripts/`: 일회성 유지보수/데이터 내보내기 헬퍼; 프로덕션 크롤러는 슬림하게 유지.
- `data/`(git-무시): 스냅샷/CSV 등 임시 산출물; 용량 큰 파일은 푸시 전 정리.
- `docs/` + 루트 `*.md`: 문서와 런북; 워크플로 예시는 최신 상태로 유지.

## 빌드·테스트·개발 명령
- 설치: `npm install` && `npx playwright install`
- 전체 테스트: `npx playwright test` (리포트: `npx playwright show-report`)
- 디버그 실행: `npx playwright test tests/<file>.spec.ts --project=chromium --headed --debug`
- 린트/포맷: `npm run lint`(ESLint), `npm run format`(Prettier); 스크립트 없으면 추가.

## 코딩 스타일 & 네이밍
- TypeScript, ES modules, async/await 권장.
- 들여쓰기 2스페이스, 최대 라인 길이 120자.
- 파일: 모듈 `kebab-case`, 테스트 `*.spec.ts`, 공유 셋업 `*.fixtures.ts`.
- 셀렉터: `data-test-id`나 role 기반 선호; 불안정한 CSS 체인 지양.
- 린트/포맷은 푸시 전 필수; 규칙 비활성화는 근거를 인라인으로 남긴다.

## 테스트 가이드
- 각 크롤러: 행복 경로 + 실패/빈 상태 검증.
- 가능하면 네트워크 모킹; 실시간 호출 시 robots.txt·레이트 리밋 준수.
- 어설션: `page.getByRole`, `expect.poll` 등 명시적 대기 사용; 슬립 남용 금지.
- 산출물(트레이스/스크린샷)은 git에 넣지 않는다.

## 커밋 & PR 가이드
- 커밋: 짧고 명령형; Conventional Commit 접두사(`feat:`, `fix:`, `chore:`) 권장.
- PR: 무엇/왜/검증법(명령·스크린샷) 명시, 관련 이슈 링크.
- 리뷰 전 테스트·린트·포맷 통과; 작은 단위로 올리고 알려진 갭을 적는다.

## 보안 & 구성
- 비밀: `.env`에 보관(커밋 금지); UA·스로틀·엔드포인트 포함 가능.
- 트래픽 위생: 스로틀링, 식별 가능한 UA, 대상 사이트 정책 준수.
- 데이터: PII 제거, 임시 산출물은 `data/`에 두고 주기적으로 정리.

## Playwright MCP 주식 대시보드 & 메모리뱅크
- 목표: TradingView Screener 기반 Playwright MCP 크롤러 + Streamlit 대시보드로 주가/등락률/거래량 시각화.
- 메모리뱅크: PRD·진행상황·트러블은 `memory-bank/` 문서(예: `stock-dashboard-prd.md`, `active-context.md`, `progress.md`)를 참고/업데이트.
- 참고: PRD와 기타 작업 지침은 항상 메모리뱅크 최신본을 우선 확인하고, 변경 시 함께 갱신한다.
