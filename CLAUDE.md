# 리와인드 사이트 — 에이전트 규칙

이 저장소(A-DOMES/rewind-site)는 **공개** GitHub Pages 사이트다. 리와인드 전체의 규칙·설계도·결정 기록은 비공개 본부 저장소 **A-DOMES/rewind-render** 에 있다. 작업 전에 반드시 그 저장소를 가져와 읽는다:
1. `CLAUDE.md` (지휘 규칙 — 이 사이트에도 그대로 적용)
2. `docs/마스터_설계도.md` (지금 집중 중인 일 1개 · 다음 순서 · 멈춤 목록)
3. `docs/결정기록.md` (이미 정한 것 — 다시 묻거나 뒤집지 않는다)
4. 화면 규칙: `docs/디자인규칙.md`, `docs/영상구성_진행현황.md`

## 이 사이트만의 규칙
- **공개 저장소**: 프롬프트·비밀키·시트 ID·내부 비용 정보를 넣지 않는다.
- 승인 후에만 고치고, main 에 직접 커밋·푸시한 뒤 커밋 번호를 알린다. 관계없는 코드는 손대지 않는다.
- 주문 화면(new.html)은 신청 데이터(payload)를 바꾸지 않고 배치만 바꾼다. 바꾸면 이전/이후 payload 가 같은지 확인한다.
- **푸시 전 `node test/site_check.js`** (GitHub 에서도 자동 실행: 스크립트 문법·payload 항목 고정본·요금 기본값·비밀값). 빨간불이면 고치고 올린다. payload 항목을 일부러 바꿨다면 `--update` 로 고정본을 고치고 웹_신청_접수가 그 항목을 받는지 확인(본부 `test/site_payload_test.js`).
- **화면 확인 시험** `test/screen_check.js`(Playwright, GitHub 에서 자동 실행): 화면 오류·핵심 칸·가로 넘침. 화면을 바꾸면 필요한 확인 한 줄을 여기에 더한다(결과는 ✓/✗ 한 줄씩이라 읽는 글이 적다). 로컬: `PW_CHROME=/usr/bin/google-chrome node test/screen_check.js`.
- `assets/shared/*` 는 렌더 서버 원본의 사본이다. 여기서 직접 고치지 말고 서버 쪽을 고친 뒤 복사한다(서버 저장소 `test/site_sync_test.js` 가 확인).
- 요금 공식을 바꾸면 new.html · index.html · 전체 상담 Agent · 웹 신청 접수를 함께 바꾼다.
- 화면: 다빈치 리졸브식, 한눈에 판단, 다크는 순검정(#000), 영어로 옮기기 쉬운 단어, 슬라이더 가운데 = 원래 값, 모든 선택 항목은 마우스를 올리면 반응.
- **코드 지도(graphify) 먼저**(민구 님 2026-12-12): 코드를 찾을 때 파일을 통째로 읽기 전에 지도를 먼저 쓴다. 이 저장소는 지도를 커밋하지 않는다(공개 저장소·작음). 세션 시작에 `pip install graphifyy && graphify update .`(몇 초, 토큰 0)로 만들고 `graphify query "질문"`·`def 이름`·`outline 파일` 을 쓴다. 지도와 실제 코드가 다르면 코드가 맞다. ponytail 은 본부 CLAUDE.md 규칙과 같다(큰 새 코드 작업 때만 제안).
- 끝낼 때: 본부 저장소의 `docs/마스터_설계도.md` 현재 상태를 함께 고친다.
