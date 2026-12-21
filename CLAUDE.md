# frontend-book-walking

오늘의책 모바일 웹(GitHub Pages, 정적, 키 없음)

## 하네스: frontend-book-walking 작업

**목표:** 이 레포의 기능 추가·수정·검증을 구현 → 검증 순서로 일관되게 처리한다.

**에이전트:** `frontend-book-walking-dev`(구현), `frontend-book-walking-qa`(검증, 읽기 전용)

**트리거:** 이 레포의 코드 변경·버그 수정·기능 추가·검증 요청 시 `frontend-book-walking-harness` 스킬을 사용한다. 단순 질문은 직접 답한다.

**공통 규칙:** 상위 `~/dev/CLAUDE.md`(이미지 폴백, ElevenLabs/JEV 스킵, fallback-harness)를 따른다. 키·토큰은 노출하지 않는다.

**주의:** 백엔드 `backend-book-walking`과 API 계약 연동. 키·비밀값을 프런트에 넣지 않는다. GitHub Pages 배포 반영 확인.

**변경 이력:**
| 날짜 | 변경 내용 | 대상 | 사유 |
|------|----------|------|------|
| 2026-12-21 | 초기 구성(에이전트 2, 스킬 1) | 전체 | 하네스 도입 |
