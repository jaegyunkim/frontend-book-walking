// 가입 없이 체험(try.html) → 가입 유도 (v0.5.2). 구성은 frontend-tail-trail 체험판을 따른다.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
const read = f => fs.readFileSync(new URL('../' + f, import.meta.url), 'utf8');

test('첫 방문은 체험 화면으로, 로그인은 ?login=1, 직접 로그아웃하면 체험 화면으로', () => {
  const a = read('app.js');
  assert.match(a, /if \(!new URLSearchParams\(location\.search\)\.has\('login'\)\) return location\.replace\('try\.html'\);\n  showLogin\(\);/);
  assert.match(a, /if \(reason === 'logout'\) location\.replace\('try\.html\?logout=1'\);/);
  assert.match(read('try.js'), /sessionStorage\.getItem\('bookwalking\.auth'\)\) location\.replace\('index\.html'\)/, '로그인한 사람은 앱으로');
});

test('체험 화면: 출발지 1곳(주소로 찾기) → 날짜 → 상황·누구와(선택) → 추천받기, 하루 5번', () => {
  const h = read('try.html'), j = read('try.js');
  for (const id of ['btnAddr', 'dateChips', 'situationChips', 'companionChips', 'btnTry', 'tryLeft', 'tryResult', 'addrDialog', 'betaDialog', 'opinionDialog']) assert.match(h, new RegExp(`id="${id}"`), id);
  assert.match(h, /id="btnGps" class="ghost" disabled/);
  assert.match(j, /api\('\/v1\/demo\/plan', \{ method: 'POST', noAuth: true/);
  assert.match(j, /DEMO_MAX = 5/); assert.match(j, /err\?\.code === 'DEMO_LIMIT'/);
  assert.doesNotMatch(j, /Authorization|state\.auth/, '체험은 토큰을 쓰지 않는다');
});

test('결과: 걷기 지수·날씨·책 1권·코스 1곳만 보여 주고, 오디오 워킹·책/코스 더·주변은 잠금 → 가입 안내', () => {
  const j = read('try.js');
  assert.match(j, /\$\{weatherCard\(w, hours\)\}/); assert.match(j, /p\.book \? bookCard\(p\.book\)/); assert.match(j, /p\.course \? courseCard\(p\.course\)/);
  for (const t of ['2분 오디오 워킹', '책 ${L.books}권 더', '걷기 코스 ${L.courses}곳 더', '코스 근처 서점·관광지', '실내에서 읽기']) assert.ok(j.includes(`title: \`${t}\``) || j.includes(`title: '${t}'`), t);
  assert.match(j, /data-lock[\s\S]*openBeta/);
  assert.match(j, /<a class="primary block try-cta" href="register\.html">1분 만에 가입하기<\/a>/);
  assert.match(read('try.html'), /<a class="primary block try-cta" href="register\.html">1분 만에 가입하기<\/a>/);
});

test('전환 측정: 방문·출발지·안내 창·가입하기·공유는 화면이, 체험 실행·가입 완료는 서버가 센다', () => {
  const j = read('try.js');
  for (const s of ['try_view', 'try_origin', 'try_lock', 'try_cta', 'try_share', 'share_view']) assert.match(j, new RegExp(`step\\('${s}'\\)`), s);
  assert.doesNotMatch(j, /step\('(try_plan|register_done)'\)/);
  assert.match(j, /api\('\/v1\/funnel'/);
});

test('체험 → 가입 이어지기: 출발지는 앱의 지난 출발지로, 날짜·상황·누구와는 한 번만 채운다', () => {
  assert.match(read('try.js'), /localStorage\.setItem\('bookwalking\.origin', origin\.value\)/);
  const a = read('app.js');
  assert.match(a, /const CARRY_KEY = 'bookwalking\.trialCarry'/); assert.match(a, /localStorage\.removeItem\(CARRY_KEY\)/);
  assert.match(a, /if \(takeTrialCarry\(\)\) \{ drawForm\(\);/);
});

test('즉시 가입: 비밀번호를 정하면 바로 가입·자동 로그인, 체험 화면으로 돌아가는 링크', () => {
  const h = read('register.html'), r = read('register.js');
  assert.match(h, /name="password" type="password" minlength="10"/); assert.match(h, /name="password2"/);
  assert.match(h, /href="try\.html">가입 없이 먼저 체험해 보기/);
  assert.match(r, /if\(out\.joined\)\{/); assert.match(r, /await login\(fields\.loginId\.trim\(\)\.toLowerCase\(\),fields\.password\);location\.replace\('index\.html'\)/);
  assert.doesNotMatch(h + r, /오늘의하루|꼬리|우리 아이/);
});

test('관리자: 체험 전환·주소 통계 메뉴', () => {
  assert.match(read('admin.html'), /<button data-v="funnel">체험 전환<\/button><button data-v="addresses">주소 통계<\/button>/);
  const a = read('admin.js');
  assert.match(a, /api\(`\/v1\/admin\/funnel\?days=\$\{days\}`\)/); assert.match(a, /api\(`\/v1\/admin\/demo-addresses\?days=\$\{days\}`\)/);
});

test('체험 화면 스크립트·스타일 버전이 같고, 서비스 워커 셸에 들어 있다', () => {
  const v = [...read('try.html').matchAll(/\?v=([\d.]+)/g)].map(m => m[1]);
  assert.equal(new Set(v).size, 1); assert.equal(v[0], JSON.parse(read('package.json')).version);
  assert.match(read('sw.js'), /'\.\/try\.html'/);
  for (const f of ['try.html', 'try.js', 'try.css']) assert.doesNotMatch(read(f), /오늘의하루|꼬리|강아지|tailtrail/i, f);
});
