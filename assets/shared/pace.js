// [2026-11-23] 말 속도 한 곳(민구 님 '같은 규칙은 한 곳'): 대본 글자 수 ↔ 영상 길이. 서버·사이트(assets/shared/pace.js 사본)가 같이 쓴다.
//  초당글자(cps) 숫자는 관리자 설정 한 곳(초당글자_gemini — 사이트설정_조회 voice.cps, 접수가 행 '초당글자' 칸에 적어 뒤 단계가 같은 값을 씀).
//  세는 법 = 공백 포함 글자 수, 장면 쉼 포함 실측(92행: 203자 → 31초 ≈ 6.5~6.7). n8n 은 이 파일을 못 불러와 같은 식을 쓴다 — test/pace_test.js 가 같은지 확인.
function 초당값(cps) { const n = Number(cps); return n >= 3 && n <= 12 ? n : 6.05; }
function 속도값(s) { const n = Number(s); return n > 0 ? Math.min(2, Math.max(0.5, Math.round(n * 100) / 100)) : 1; }
// 글자 수 → 영상 길이(분, 초 단위 반올림 → 소수 셋째 자리), 최소 0.25분
function 영상분(글자수, cps, 말속도 = 1) { const 초 = Math.round(Math.max(0, Number(글자수) || 0) / (초당값(cps) * 속도값(말속도))); return Math.max(0.25, Math.round(초 / 60 * 1000) / 1000); }
// 영상 길이(초) → 대본 글자 수
function 대본글자(초, cps, 말속도 = 1) { return Math.max(0, Math.round((Number(초) || 0) * 초당값(cps) * 속도값(말속도))); }
// [2026-11-30 목소리별 초당글자] 설정 길이추정_방식 = 목소리별 일 때: 이 신청의 목소리(고른 Korean_* ID, 없으면 성별 기본 — 렌더링의 기본 목소리와 같음)의 초당글자.
//  표 = 사이트설정_조회 voice.cpsBy { 'Korean_CalmGentleman': 7.3, ... } (설정 행 '초당글자_<목소리ID>'), 값은 장면 쉼 포함 총 길이 기준. 표에 없으면 기본(초당글자_gemini).
function 목소리초당(기본, 표, 목소리, 성별) { const 고름 = String(목소리 || '').trim(), 여 = ['여성', '여'].includes(String(성별 || '').trim()), 읽기 = k => { const x = Number(표 && 표[k]); return x >= 3 && x <= 12 ? Math.round(x * 100) / 100 : 0; }; return (/^Korean_[A-Za-z]{3,40}$/.test(고름) ? 읽기(고름) : 0) || 읽기(여 ? 'Korean_SweetGirl' : 'Korean_CalmGentleman') || 기본; }
const 말속도내보내기 = { 초당값, 속도값, 영상분, 대본글자, 목소리초당 };
if (typeof module !== 'undefined' && module.exports) module.exports = 말속도내보내기; else this.RWPace = 말속도내보내기;
