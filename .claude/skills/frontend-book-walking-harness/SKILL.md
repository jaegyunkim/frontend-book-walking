---
name: frontend-book-walking-harness
description: "frontend-book-walking에서 기능 추가·수정·버그 수정·검증이 필요할 때 frontend-book-walking-dev와 frontend-book-walking-qa를 순서대로 조율한다. 'frontend-book-walking 작업', '하네스로 처리', '변경 후 검증'에 사용한다. 단순 질문이나 읽기 전용 조회에는 쓰지 않는다."
---

# frontend-book-walking-harness — 오케스트레이터

실행 모드: 서브에이전트 위임(구현 → 검증, 필요 시 1회 재작업).

## 절차
1. 요청 범위를 확인한다. 게시·삭제·전송이 포함되면 사용자 승인을 먼저 받는다.
2. `frontend-book-walking-dev`에게 구현을 맡긴다. 프로젝트 개요: 오늘의책 모바일 웹(GitHub Pages, 정적, 키 없음)
3. `frontend-book-walking-qa`에게 검증을 맡긴다. 테스트: `npm test`
4. 실패 시 `frontend-book-walking-dev`에게 문제를 전달해 한 번 재작업하고 다시 검증한다. 그래도 실패하면 상황을 사용자에게 보고한다.
5. 결과를 변경 파일, 검증 결과, 남은 위험으로 요약한다. 커밋·푸시는 사용자가 요청할 때만 한다.

## 데이터 전달
- 에이전트 간 인계는 변경 파일 목록과 실행한 명령으로 한다. 비밀값은 전달하지 않는다.

## 주의
- 백엔드 `backend-book-walking`과 API 계약 연동. 키·비밀값을 프런트에 넣지 않는다. GitHub Pages 배포 반영 확인.
