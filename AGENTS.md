# 프론트엔드 개발 규칙

## 작업 시작과 구조

- 이 폴더는 독립된 Git 저장소다. npm과 Git 명령은 이 폴더를 기준으로 실행한다.
- README, 해당 앱의 AGENTS.md, 관련 화면·API 클라이언트·테스트를 먼저 확인한다.
- 이전 채팅은 결정 배경 확인에 사용하고 현재 구현은 소스와 API 계약으로 확인한다.
- 앱 내부의 Next.js 안내에 따라 설치된 버전의 관련 로컬 문서를 확인한다.
- Next.js App Router / React / TypeScript / Tailwind CSS / Turbopack을 유지한다.
- npm workspace의 `apps/admin`, `apps/user`를 유지하고 Vite로 전환하지 않는다.
- 공통 디자인 토큰은 `styles/theme.css`, 화면별 스타일은 Tailwind 유틸리티를 사용한다.
- 기존 컴포넌트와 API 클라이언트를 재사용하고 기능 단위로 필요한 범위만 확장한다.

## 화면·API·권한

- 내 정보·권한은 상단 로그아웃 옆 내 정보 버튼으로 접근하는 현재 구성을 유지한다.
- 메뉴 추가 시 기존 메뉴 구성, 반응형 동작, 키보드 접근성과 권한 표시 방식을 확인한다.
- RBAC + 세부 Permission을 사용하고 `/api/admin/auth/me`의 permissions로 메뉴·버튼·요청을 제어한다.
- 권한이 없는 데이터는 불필요한 조회 요청도 하지 않는다. UI 제한과 백엔드 인가를 함께 확인한다.
- API 계약은 백엔드의 OpenAPI와 `docs/authorization.md`로 확인한다. 응답 구조를 추측하지 않는다.
- Access JWT는 메모리, Refresh는 HttpOnly 쿠키로 유지하고 localStorage에 토큰을 저장하지 않는다.
- 기존 토큰 갱신·세션 복원·401/403 처리를 재사용한다.
- 브라우저는 같은 출처의 `/api/*`로 요청하고 백엔드 주소는 Next.js 서버의 BACKEND_URL 설정을 사용한다.
- 비밀번호·토큰·실제 환경 비밀값을 문서, 소스, 로그, 커밋에 넣지 않는다.

## 검증과 완료

- 변경에 맞게 `npm run typecheck`, `npm run lint`, `npm run test:admin`, `npm run build`로 검증한다.
- 메뉴·권한 변경은 표시 여부, 조회 요청, 접근 거부, 로그인 복원에 미치는 영향도 확인한다.
- 기능·규칙·계약이 바뀌면 README를 갱신한다. 기획 요청만으로 기능을 구현하지 않는다.
- 사용자 변경과 실행 중인 서버를 보존한다. 커밋·푸시는 요청 범위에서 수행하고 한국어로 결과를 보고한다.
