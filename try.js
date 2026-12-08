// 오늘의책 가입 없이 체험(첫 화면): 출발지 1곳 → 날짜 → 상황·누구와(선택) → 오늘의책 추천받기(서버 POST /v1/demo/plan).
// 결과는 '걷기 지수·날씨 + 걷기 코스 1곳 + 책 1권'까지만 보여 주고, 나머지(코스·책 더, 오디오 워킹, 주변 서점·관광지·실내 독서 공간)는
// 제목만 두고 내용을 비워 가입으로 안내한다. 서버가 그 데이터를 아예 보내지 않으므로 화면에서 가린 게 아니라 원래 없는 것이다.
// 구성은 frontend-tail-trail 의 try.js 를 따른다. 로그인·토큰은 쓰지 않는다.
import { api } from './auth.js?v=0.5.1';
import { bindRadioGroup, syncRoving } from './radio-group.js?v=0.5.1';
import { evidenceHtml } from './evidence.js?v=0.5.1';

const $ = s => document.querySelector(s);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const safeUrl = u => /^https:\/\//.test(u ?? '') ? u : null;
const errText = e => String(e?.message || '').trim() || '잠시 후 다시 시도해 주세요.';

// ---------- app.js 의 날씨 카드를 그대로 옮긴 부분(같은 class 라 style.css 모양이 같다) ----------
const WX_ICON = {
  sun: '<circle cx="12" cy="12" r="4.2" class="i-sun"/><path class="i-ray" d="M12 2.5v2.2M12 19.3v2.2M2.5 12h2.2M19.3 12h2.2M5.3 5.3l1.6 1.6M17.1 17.1l1.6 1.6M5.3 18.7l1.6-1.6M17.1 6.9l1.6-1.6"/>',
  moon: '<path class="i-moon" d="M19 14.5A7.5 7.5 0 0 1 9.5 5a7.5 7.5 0 1 0 9.5 9.5z"/>',
  partly: '<circle cx="9" cy="9" r="3.4" class="i-sun"/><path class="i-ray" d="M9 2.8v1.5M2.8 9h1.5M4.6 4.6l1 1M13.4 4.6l-1 1"/><path class="i-cloud" d="M8 19h9a3.5 3.5 0 0 0 0-7 5 5 0 0 0-9.6 1.3A2.9 2.9 0 0 0 8 19z"/>',
  cloud: '<path class="i-cloud" d="M7 18.5h10a4 4 0 0 0 .4-8 5.6 5.6 0 0 0-10.8 1.5A3.3 3.3 0 0 0 7 18.5z"/>',
  rain: '<path class="i-cloud" d="M7 15h10a3.8 3.8 0 0 0 .4-7.6 5.4 5.4 0 0 0-10.4 1.4A3.1 3.1 0 0 0 7 15z"/><path class="i-drop" d="M8.5 18l-1 2.5M12.5 18l-1 2.5M16.5 18l-1 2.5"/>',
  snow: '<path class="i-cloud" d="M7 15h10a3.8 3.8 0 0 0 .4-7.6 5.4 5.4 0 0 0-10.4 1.4A3.1 3.1 0 0 0 7 15z"/><path class="i-snow" d="M8 19h.01M12 20.5h.01M16 19h.01"/>',
};
const wxKind = h => { const p = h.precip && h.precip !== '없음' ? h.precip : ''; if (/눈/.test(p) && !/비/.test(p)) return 'snow'; if (p) return 'rain';
  if (h.sky === '흐림') return 'cloud'; if (h.sky === '구름많음') return 'partly'; return h.hour >= 18 || h.hour < 6 ? 'moon' : 'sun'; };
const wxSvg = k => `<svg class="wx-ico" viewBox="0 0 24 24" aria-hidden="true">${WX_ICON[k]}</svg>`;
const GATE_ICON = { go: '<path d="M7 12.5l3.2 3.2L17 9"/>', caution: '<path d="M12 7.5v5.5M12 16.5h.01"/>', indoor: '<path d="M8 8l8 8M16 8l-8 8"/>' };
function weatherCard(w, hours) {
  const reasons = w.reasons.length ? w.reasons : w.gate === 'caution' ? [`걷기 지수 ${w.score}점: 기온·바람 조건이 조금 아쉬워요`] : [];
  const chips = reasons.map(r => `<span class="wx-chip ${esc(w.gate)}"><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="10"/>${GATE_ICON[w.gate] ?? GATE_ICON.go}</svg>${esc(r)}</span>`).join('');
  const tips = w.tips.map(t => `<li><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 18h6M10 21h4M12 3a6 6 0 0 0-3.5 10.9c.6.5 1 1.2 1 2V16h5v-.1c0-.8.4-1.5 1-2A6 6 0 0 0 12 3z"/></svg>${esc(t)}</li>`).join('');
  const cols = hours.map((h, i) => `<div class="wx-hour${i === 0 ? ' now' : ''}"><span class="t">${esc(h.time)}</span>${wxSvg(wxKind(h))}<b>${h.temp ?? '-'}°</b><span class="sky">${esc(h.precip && h.precip !== '없음' ? h.precip : h.sky ?? '')}</span><span class="pop"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3.5s-6 6.6-6 10.8a6 6 0 0 0 12 0C18 10.1 12 3.5 12 3.5z"/></svg>${h.pop == null ? '미제공' : esc(h.pop) + '%'}</span></div>`).join('');
  if (!chips && !tips && !cols) return '';
  return `<section class="wx-card" aria-label="산책 예정일의 날씨"><h3>산책 예정일의 날씨</h3>${chips || tips ? `<div class="wx-status">${chips}${tips ? `<ul class="wx-tips">${tips}</ul>` : ''}</div>` : ''}${cols ? `<div class="wx-hours" style="--n:${hours.length}">${cols}</div>` : ''}</section>`;
}

// ---------- 체험 전용 ----------
function toast(msg, ms = 3200) { const t = $('#toast'); t.textContent = msg; t.hidden = false; clearTimeout(toast.t); toast.t = setTimeout(() => { t.hidden = true; }, ms); }
const kstDate = (offset = 0) => new Date(Date.now() + 9 * 3600000 + offset * 86400000).toISOString().slice(0, 10);
const nextSaturday = () => { const d = new Date(Date.now() + 9 * 3600000); return kstDate((6 - d.getUTCDay() + 7) % 7); };
const todayKst = () => kstDate(0);
const COMPANIONS = [{ id: 'solo', emoji: '🚶', label: '혼자' }, { id: 'pair', emoji: '👫', label: '둘이' }, { id: 'family', emoji: '👨‍👩‍👧', label: '아이·가족' }, { id: 'group', emoji: '👥', label: '여럿이' }];
const sel = { date: 'today', situation: null, companion: null };
let origin = null; // { value: '서울 성동구 성수동', label }
let busy = false;

// ---------- 체험 → 가입 전환 측정: 체험 화면 방문·출발지·가입 안내 창·'가입하기' 누름·공유(같은 날 같은 사람은 서버가 1번만 센다) ----------
// 체험 실행·가입 완료는 서버가 성공했을 때 직접 센다. 실패해도 화면에는 아무 영향이 없다.
const step = s => { try { api('/v1/funnel', { method: 'POST', noAuth: true, keepalive: true, timeoutMs: 5000, body: JSON.stringify({ step: s }) }).catch(() => {}); } catch { /* 무시 */ } };
const whenShown = fn => { if (document.prerendering) document.addEventListener('prerenderingchange', fn, { once: true }); else fn(); };
whenShown(() => step('try_view'));
document.addEventListener('click', e => { if (e.target.closest('a[href="register.html"]')) step('try_cta'); }, true);

// ---------- 체험 횟수: 하루 5번(서버가 판정, 화면은 남은 횟수를 보여 주기만) ----------
const DEMO_MAX = 5, LIMIT_MSG = `오늘의책 체험은 하루 ${DEMO_MAX}번까지예요. 가입하면 횟수 걱정 없이 코스·책을 더 받고 기록까지 남길 수 있어요.`;
function getLeft() { try { const v = JSON.parse(localStorage.getItem('bookwalking.demoLeft') || 'null'); return v?.day === todayKst() && Number.isInteger(v.left) ? v.left : DEMO_MAX; } catch { return DEMO_MAX; } }
function setLeft(n) { try { localStorage.setItem('bookwalking.demoLeft', JSON.stringify({ day: todayKst(), left: n })); } catch { /* 저장 못 해도 서버가 판정 */ } drawLeft(); }
function drawLeft() {
  const n = getLeft(), btn = $('#btnTry');
  $('#tryLeft').innerHTML = n > 0 ? `오늘 체험 <b>${DEMO_MAX}번 중 ${n}번</b> 남았어요` : `오늘 체험 ${DEMO_MAX}번을 모두 썼어요 · 내일 다시 ${DEMO_MAX}번`;
  if (!busy) btn.textContent = n > 0 ? '📚 오늘의책 추천받기' : '가입하고 계속 추천받기';
}
// 가입 안내 창(잠긴 기능·잠긴 섹션·하루 5번 초과에서 열린다)
function openBeta(reason) {
  step('try_lock');
  $('#betaReason').textContent = reason;
  const d = $('#betaDialog'); if (!d.open) d.showModal();
}
$('#betaClose').onclick = () => $('#betaDialog').close();
$('#btnMorePlace').onclick = () => openBeta('체험에서는 출발지 1곳만 쓸 수 있어요. 가입하면 자주 걷는 곳을 저장해 두고 골라 쓸 수 있어요.');
$('#btnMessage').onclick = () => openBeta("'토요일에 아이랑 가볍게 걷고 그림책도 읽고 싶어요'처럼 한마디로 말하면 AI가 상황을 알아듣고 길과 책을 골라 드려요. 가입하면 바로 쓸 수 있어요.");
for (const d of document.querySelectorAll('dialog')) d.addEventListener('click', e => { if (e.target === d) d.close(); }); // 바깥을 누르면 닫기
// 이미 로그인한 사람은 체험이 아니라 앱으로
try { if (sessionStorage.getItem('bookwalking.auth')) location.replace('index.html'); } catch { /* 저장소를 못 읽으면 체험 그대로 */ }
// 앱에서 로그아웃하고 온 경우: 한 번 알려 주고 주소에서 표시를 지운다(새로 고침해도 다시 뜨지 않게)
if (new URLSearchParams(location.search).has('logout')) { history.replaceState(null, '', location.pathname); setTimeout(() => toast('로그아웃했어요. 다시 쓰려면 오른쪽 위 로그인을 눌러 주세요.', 4500), 300); }

// ---------- 의견 보내기(로그인 후 '의견' 화면과 같은 별점 + 500자, 하루 5번). 아이디가 없어 서버가 IP 해시로 구분한다 ----------
let rating = null;
function setRating(v) { rating = rating === v ? null : v; document.querySelectorAll('#opinionDialog .star').forEach(b => { b.classList.toggle('on', !!rating && Number(b.dataset.v) <= rating); b.setAttribute('aria-pressed', String(Number(b.dataset.v) === rating)); }); }
document.querySelectorAll('#opinionDialog .star').forEach(b => b.onclick = () => setRating(Number(b.dataset.v)));
function openOpinion() { $('#opinionMsg').textContent = ''; const d = $('#opinionDialog'); if (!d.open) d.showModal(); }
$('#btnOpinion').onclick = openOpinion;
$('#opinionClose').onclick = () => $('#opinionDialog').close();
$('#opinionText').addEventListener('input', () => { $('#opinionCount').textContent = `${$('#opinionText').value.length}/500`; });
$('#opinionForm').onsubmit = async e => {
  e.preventDefault(); const text = $('#opinionText').value.trim(), m = $('#opinionMsg');
  if (!text) { m.textContent = '의견을 한 줄이라도 적어 주세요.'; return; }
  $('#opinionSend').disabled = true; m.textContent = '';
  try {
    await api('/v1/demo/opinion', { method: 'POST', noAuth: true, timeoutMs: 15000, body: JSON.stringify({ rating, text }) });
    $('#opinionText').value = ''; $('#opinionCount').textContent = '0/500'; rating = null; setRating(null); $('#opinionDialog').close();
    toast('소중한 의견 감사합니다! 더 나은 오늘의책으로 보답할게요.');
  } catch (err) { m.textContent = errText(err); }
  finally { $('#opinionSend').disabled = false; }
};

// ---------- 링크 공유 ----------
const SHARE_URL = (window.BOOKWALKING_PUBLIC_URL || 'https://jaegyunkim.github.io/frontend-book-walking/') + 'try.html?from=share';
async function shareLink(p) {
  const text = p?.book ? `오늘 걷기 ${p.walk.gateName}(${p.walk.score}점) · 오늘의 책 『${p.book.title}』 📚 가입 없이 1분, 나도 추천받아 보세요` : '가입 없이 1분, 오늘 걷기 좋은 길과 어울리는 책을 추천받아 보세요 📚';
  const data = { title: '오늘의책 · 오늘 어디를 걷고, 무슨 책을 읽을까요?', text, url: SHARE_URL };
  try {
    if (navigator.share) { await navigator.share(data); step('try_share'); return; }
    await navigator.clipboard.writeText(`${text} ${SHARE_URL}`); step('try_share'); toast('링크를 복사했어요. 카카오톡·문자에 붙여 넣어 보세요!');
  } catch (e) { if (e?.name !== 'AbortError') toast('링크를 복사하지 못했어요: ' + SHARE_URL, 6000); }
}
// 공유 링크로 들어온 방문은 따로 센다(같은 날 같은 사람 1번). 주소에서 표시는 지운다
if (new URLSearchParams(location.search).get('from') === 'share') { whenShown(() => step('share_view')); history.replaceState(null, '', location.pathname); }

// ---------- 칩(app.js 와 같은 모양·방향키) ----------
function chips(el, items, current, onPick, toggle = false) {
  el.innerHTML = items.map(i => `<button type="button" class="chip${i.sub ? ' two' : ''}" role="radio" aria-checked="${i.id === current}" data-id="${esc(i.id)}">${i.emoji ? `<span class="chip-emo" aria-hidden="true">${i.emoji}</span>` : ''}${i.sub ? `<span class="chip-main">${esc(i.label)}</span><span class="chip-sub">${esc(i.sub)}</span>` : esc(i.label)}</button>`).join('');
  el.onclick = e => { const b = e.target.closest('.chip'); if (!b) return; const next = toggle && b.dataset.id === current ? null : b.dataset.id; current = next; el.querySelectorAll('.chip').forEach(c => c.setAttribute('aria-checked', String(c.dataset.id === next))); syncRoving(el); onPick(next); };
  bindRadioGroup(el); syncRoving(el);
}
const md = d => `${+d.slice(5, 7)}/${+d.slice(8)} ${'일월화수목금토'[new Date(d + 'T00:00:00Z').getUTCDay()]}`;
const sat = nextSaturday(), sun = kstDate(Math.round((Date.parse(sat) - Date.parse(kstDate(0))) / 86400000) + 1);
const DATES = { today: kstDate(0), tomorrow: kstDate(1), after: kstDate(2), sat, sun };
chips($('#dateChips'), [{ id: 'today', label: '오늘', sub: md(DATES.today) }, { id: 'tomorrow', label: '내일', sub: md(DATES.tomorrow) }, { id: 'after', label: '모레', sub: md(DATES.after) }, { id: 'sat', label: '토요일', sub: md(sat) }, { id: 'sun', label: '일요일', sub: md(sun) }], sel.date, v => { sel.date = v ?? 'today'; });
chips($('#companionChips'), COMPANIONS, sel.companion, v => { sel.companion = v; }, true);
(async () => {
  let list = [];
  try { list = (await api('/v1/situations', { noAuth: true, timeoutMs: 10000 })).situations ?? []; } catch { /* 상황 없이도 체험 가능 */ }
  chips($('#situationChips'), list, sel.situation, v => { sel.situation = v; }, true);
  $('#situationChips').removeAttribute('aria-busy');
  if (!list.length) $('#situationChips').innerHTML = '<p class="muted">상황 목록을 불러오지 못했어요. 고르지 않아도 날씨에 맞춰 골라 드려요.</p>';
})();

// ---------- 출발지(1곳): 주소로 찾기(카카오 우편번호) 또는 동네 이름 직접 입력 ----------
let originStepSent = false;
function setOrigin(value, label) {
  origin = { value, label };
  if (!originStepSent) { originStepSent = true; whenShown(() => step('try_origin')); } // 체험 전환 '출발지 정함'
  $('#originNow').innerHTML = `<b>${esc(label)}</b> <span class="muted">에서 출발해요</span>`;
  $('#tryMsg').textContent = '';
}
// 체험판에서는 현재 위치로를 끄고 주소로 찾기만 쓴다(try.html 의 disabled)
$('#btnGps').onclick = () => openBeta('현재 위치로 출발지를 정하는 기능은 가입하면 쓸 수 있어요. 체험에서는 주소로 찾아 주세요.');
let postcodeLoading = null;
function loadPostcode() {
  if (window.daum?.Postcode) return Promise.resolve();
  return postcodeLoading ??= new Promise((ok, no) => {
    const urls = ['https://t1.kakaocdn.net/mapjsapi/bundle/postcode/prod/postcode.v2.js', 'https://t1.daumcdn.net/mapjsapi/bundle/postcode/prod/postcode.v2.js'];
    const next = i => { if (i >= urls.length) { postcodeLoading = null; return no(new Error('주소 검색을 불러오지 못했어요.')); }
      const s = document.createElement('script'); s.src = urls[i]; s.async = true; s.onload = () => window.daum?.Postcode ? ok() : (s.remove(), next(i + 1)); s.onerror = () => { s.remove(); next(i + 1); }; document.head.appendChild(s); };
    next(0);
  });
}
/** 고른 주소를 동 단위까지만 서버에 기록(어느 지역에서 체험하는지). 실패해도 체험은 그대로 */
function saveAddress(d) {
  api('/v1/demo/address', { method: 'POST', noAuth: true, timeoutMs: 8000, body: JSON.stringify({ sido: d.sido || '', sigungu: d.sigungu || '', dong: d.bname1 || d.bname || '' }) }).catch(() => {});
}
const coarseAddress = d => [d.sido, d.sigungu, d.bname1 || d.bname || ''].filter(Boolean).join(' ');
$('#addrClose').onclick = () => $('#addrDialog').close();
const MANUAL_RE = /^[가-힣0-9A-Za-z .·-]{2,40}$/;
function showManual(focus = true) { $('#addrManual').hidden = false; $('#addrManualOpen').hidden = true; if (focus) $('#addrManualInput').focus(); }
$('#addrManualOpen').onclick = () => showManual();
$('#addrManual').onsubmit = async e => {
  e.preventDefault();
  const v = $('#addrManualInput').value.trim().replace(/\s+/g, ' '), btn = $('#addrManual button[type=submit]'), m = $('#addrMsg');
  if (!MANUAL_RE.test(v)) { m.textContent = '동네 이름을 2~40자로 적어 주세요(한글·숫자·영문)'; return; }
  if (btn.disabled) return; btn.disabled = true; m.textContent = '';
  // 정하기 전에 서버에서 실제 위치를 확인한다(체험할 때가 아니라 지금 틀린 이름을 알려 준다). 확인되면 동 단위로 주소 통계에도 남긴다
  try {
    const r = await api(`/v1/demo/resolve?q=${encodeURIComponent(v)}`, { noAuth: true, timeoutMs: 10000 });
    $('#addrDialog').close(); setOrigin(v, r.label ? `${v} · ${r.label}` : v); rememberOrigin(v);
    if (r.sido) saveAddress({ sido: r.sido, sigungu: r.sigungu, bname: r.dong });
  } catch (err) {
    const t = errText(err).replace(/([^.?!])$/, '$1.');
    m.textContent = err?.status === 400 ? `${t} 다른 이름(예: 구 이름과 함께)으로 다시 적어 주세요.` : `${t} 잠시 후 다시 시도해 주세요.`;
  } finally { btn.disabled = false; }
};
$('#btnAddr').onclick = async () => {
  const dlg = $('#addrDialog'), box = $('#postcodeBox'); $('#addrMsg').textContent = ''; box.innerHTML = ''; box.hidden = false;
  $('#addrManual').hidden = true; $('#addrManualOpen').hidden = false; $('#addrManualInput').value = ''; dlg.showModal();
  try { await loadPostcode(); } catch (e) { box.hidden = true; $('#addrMsg').textContent = `${errText(e)} 아래에 동네 이름을 직접 적어 주세요.`; showManual(); return; }
  new window.daum.Postcode({ width: '100%', height: '100%', oncomplete: d => { dlg.close(); const a = coarseAddress(d); setOrigin(a, a); saveAddress(d); rememberOrigin(a); } }).embed(box, { autoClose: false });
};
// 지난번 주소를 이 기기에만 기억(30일). 다시 오면 출발지에 미리 채운다(서버 기록은 다시 보내지 않음)
const ORIGIN_KEY = 'bookwalking.trialOrigin', ORIGIN_DAYS = 30;
function rememberOrigin(a) { try { localStorage.setItem(ORIGIN_KEY, JSON.stringify({ value: a, at: Date.now() })); } catch { /* 저장소가 없으면 기억만 빠진다 */ } }
function restoreOrigin() {
  try {
    const o = JSON.parse(localStorage.getItem(ORIGIN_KEY) || 'null');
    if (!o || typeof o.value !== 'string' || !o.value || o.value.length > 100 || !(Date.now() - o.at < ORIGIN_DAYS * 86400000)) { localStorage.removeItem(ORIGIN_KEY); return; }
    if (origin) return;
    setOrigin(o.value, o.value);
    $('#originNow').innerHTML = `<b>${esc(o.value)}</b> <span class="muted">에서 출발해요 · 지난번 주소</span>`;
  } catch { /* 무시 */ }
}
restoreOrigin();

// ---------- 체험 → 가입 이어지기: 체험에 성공한 출발지·상황·누구와를 이 기기에만 저장. 가입·로그인 뒤 앱(app.js)이 한 번 가져가 폼에 채운다 ----------
function saveCarry() {
  try {
    if (!localStorage.getItem('bookwalking.origin')) localStorage.setItem('bookwalking.origin', origin.value); // 앱의 '지난 출발지'(app.js drawForm)
    localStorage.setItem('bookwalking.trialCarry', JSON.stringify({ at: Date.now(), date: sel.date, situation: sel.situation, companion: sel.companion }));
  } catch { /* 저장소가 없으면 이어지기만 빠진다 */ }
}

// ---------- 추천받기 ----------
$('#tryForm').onsubmit = async e => {
  e.preventDefault(); if (busy) return;
  const msg = $('#tryMsg'); msg.textContent = '';
  if (getLeft() <= 0) { openBeta(LIMIT_MSG); return; }
  if (!origin) { msg.textContent = "출발지를 골라 주세요('주소로 찾기')"; return; }
  const btn = $('#btnTry'); busy = true; btn.disabled = true; btn.textContent = '날씨와 걷기 코스, 책을 살피는 중…';
  try {
    const { plan, limit } = await api('/v1/demo/plan', { method: 'POST', noAuth: true, timeoutMs: 30000, body: JSON.stringify({ origin: origin.value, date: DATES[sel.date], situation: sel.situation, companion: sel.companion }) });
    renderTry(plan);
    if (limit) setLeft(limit.left);
    saveCarry();
  } catch (err) { if (err?.code === 'DEMO_LIMIT') { setLeft(0); openBeta(LIMIT_MSG); } else msg.textContent = errText(err); }
  finally { busy = false; btn.disabled = false; drawLeft(); }
};

/** 잠긴 섹션: 제목만 보이고 내용은 빈 칸. 누르면 가입 안내 */
const lockedSection = s => `<div class="sec locked"><h3>${s.icon} ${esc(s.title)} <small>${esc(s.note)}</small></h3>
  <button type="button" class="lock-body" data-lock="${esc(s.title)}" aria-label="${esc(s.title)} · 가입하면 볼 수 있어요"><span class="blank" aria-hidden="true">${'<i></i><i></i>'.repeat(s.rows)}</span><span class="lock-hint">🔒 가입하면 볼 수 있어요</span></button></div>`;
function lockedFor(p) {
  const L = p.locked ?? {}, out = [];
  out.push({ icon: '🎧', title: '2분 오디오 워킹', note: '날씨·코스·책을 엮은 AI 대본과 음성', rows: 2 });
  if (L.books) out.push({ icon: '📚', title: `책 ${L.books}권 더`, note: 'AI가 상황에 맞춰 순서를 골라요', rows: 2 });
  if (L.courses) out.push({ icon: '🚶', title: `걷기 코스 ${L.courses}곳 더`, note: '두루누비 · 해안길 안전 확인', rows: 2 });
  out.push({ icon: '🏬', title: '코스 근처 서점·관광지', note: '카카오 로컬 · 한국관광공사', rows: 1 });
  out.push({ icon: '☔', title: '실내에서 읽기', note: '가까운 도서관·북카페', rows: 1 });
  return out;
}
const bookCard = b => `<div class="book">${safeUrl(b.cover) ? `<img src="${esc(b.cover)}" alt="" loading="lazy">` : '<div></div>'}<div><div class="t">${esc(b.title)}</div><div class="a">${esc(b.author)}${b.category ? ' · ' + esc(b.category) : ''}</div>${safeUrl(b.link) ? `<div class="links"><a href="${esc(b.link)}" target="_blank" rel="noopener">예스24에서 보기<b aria-hidden="true">↗</b></a></div>` : ''}</div></div>`;
const courseCard = c => `<div class="course"><div><b>${esc(c.name)}</b> ${c.coastal ? '<span class="tag caution">해안길</span>' : ''}</div>
  <div class="meta">출발지에서 ${c.travelKm ?? '-'}km · 코스 ${c.distanceKm ?? '-'}km · ${c.minutes ? Math.round(c.minutes / 6) / 10 + '시간' : '-'} · ${esc(c.levelName ?? '')} · ${esc(c.sigun ?? '')}</div>
  ${c.summary ? `<p>${esc(String(c.summary).split('\n')[0].replace(/^-\s*/, ''))}</p>` : ''}
  ${c.start && Number.isFinite(+c.start.lat) ? `<div class="links"><a href="https://map.kakao.com/link/map/${encodeURIComponent(c.name + ' 시작점')},${c.start.lat},${c.start.lon}" target="_blank" rel="noopener"><span aria-hidden="true">🗺️</span>지도<b aria-hidden="true">↗</b></a></div>` : ''}</div>`;

function renderTry(p) {
  const w = p.walk, s = p.weather.short;
  const hours = s?.hourly?.filter(h => h.hour % 2 === 0 || (h.precip && h.precip !== '없음')).slice(0, 9) ?? [];
  $('#tryResult').innerHTML = `
    <h2 class="visually-hidden">오늘의책 체험 결과</h2>
    <p class="try-when">${esc(p.dateLabel)} · ${esc(p.place)} · ${esc(p.situation.emoji)} ${esc(p.situation.label)}</p>
    <div class="metric-strip">
      <div class="metric"><div class="metric-num ${esc(w.gate)}">${w.score}</div><div class="metric-label">${esc(w.gateName)}</div></div>
      <div class="metric"><div class="metric-num">${s?.temp ? `${s.temp.min}~${s.temp.max}°` : p.weather.mid?.temp?.min != null ? `${p.weather.mid.temp.min}~${p.weather.mid.temp.max}°` : '-'}</div><div class="metric-label">${esc(p.dateLabel.slice(5))} 기온</div></div>
      <div class="metric"><div class="metric-num">${p.weather.air ? esc(p.weather.air.gradeName) : s?.popMax != null ? s.popMax + '%' : '-'}</div><div class="metric-label">${p.weather.air ? `미세먼지 PM10 ${p.weather.air.pm10 ?? '-'}` : '강수확률 최대'}</div></div>
    </div>
    ${evidenceHtml(w.evidence)}
    ${weatherCard(w, hours)}
    <div class="sec"><h3>📚 오늘의 책 <small>${esc(p.situation.emoji)} ${esc(p.situation.label)} · 예스24 베스트</small></h3>${p.book ? bookCard(p.book) : '<p class="empty">책을 불러오지 못했어요</p>'}</div>
    <div class="sec"><h3>🚶 걷기 코스 <small>두루누비</small></h3>${p.course ? courseCard(p.course) : w.gate === 'indoor' ? '<p class="empty">오늘은 날씨 때문에 야외 코스를 추천하지 않아요. 가까운 도서관·북카페에서 읽는 날이에요.</p>' : '<p class="empty">가까운 걷기 코스를 찾지 못했어요</p>'}</div>
    <div class="actions try-save"><button type="button" class="act" data-save="마음에 드는 책을 내 책장에 담아 두려면">📚 내 책장에 담기</button><button type="button" class="act" data-save="걸은 코스와 읽은 책을 걷기 일기에 남기려면">✍️ 걷기 일기에 남기기</button></div>
    ${lockedFor(p).map(lockedSection).join('')}
    <section class="try-cta-card" aria-label="가입하기"><h3>여기부터는 가입하면 볼 수 있어요</h3>
      <p>AI가 고른 코스 3곳·책 3권, 걷기 직전에 듣는 2분 오디오 워킹, 코스 근처 서점과 비 오는 날 읽을 곳까지 보여 드려요. <b>지금 고른 출발지가 그대로 이어져서</b> 가입하자마자 바로 써 볼 수 있어요.</p>
      <a class="primary block try-cta" href="register.html">1분 만에 가입하기</a>
      <a class="try-login-link" href="index.html?login=1">이미 계정이 있어요 · 로그인</a></section>
    <div class="actions try-share"><button type="button" class="act" data-share-link>🔗 친구에게 공유하기</button><button type="button" class="act" data-opinion>💬 의견 보내기</button></div>
    <div class="sources">${(p.sources ?? []).map(x => `<span class="${x.status === 'ok' ? '' : 'bad'}">${esc(x.provider)} ${x.status === 'ok' ? '✓' : esc(x.status)}</span>`).join('')}<p>${esc(p.attribution)}</p></div>`;
  $('#tryResult').querySelectorAll('[data-lock]').forEach(b => b.onclick = () => openBeta(`'${b.dataset.lock}'부터는 가입하면 볼 수 있어요. 1분이면 바로 가입하고 이어서 쓸 수 있어요.`));
  $('#tryResult').querySelectorAll('[data-save]').forEach(b => b.onclick = () => openBeta(`${b.dataset.save} 계정이 필요해요. 가입하면 내 책장·걷기 일기·추천 기록이 남아요.`));
  $('#tryResult').querySelector('[data-opinion]').onclick = openOpinion;
  $('#tryResult').querySelector('[data-share-link]').onclick = () => shareLink(p);
  // 화면 읽기: 결과 전체를 한꺼번에 읽지 않게 짧게 알리고, 초점을 결과로 옮겨 이어서 읽게 한다
  $('#tryStatus').textContent = ''; setTimeout(() => { $('#tryStatus').textContent = '오늘의책 추천 결과가 나왔어요.'; }, 50);
  $('#tryResult').focus({ preventScroll: true });
  $('#tryResult').scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth', block: 'start' });
}
drawLeft();
// 서비스 워커는 페이지를 다 받은 뒤 등록(첫 화면을 받는 동안 설치가 끼어들지 않게)
if ('serviceWorker' in navigator && location.protocol === 'https:') { const reg = () => navigator.serviceWorker.register('sw.js').catch(() => {}); if (document.readyState === 'complete') reg(); else addEventListener('load', reg, { once: true }); }
