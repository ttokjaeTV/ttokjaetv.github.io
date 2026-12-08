/*!
 * 똑재TV 계산기 길찾기 (guide.js)
 * ------------------------------------------------------------
 * 허브 첫 화면에서 버튼 2~3번으로 "어떤 계산기를 어떤 순서로 쓰면 되는지" 골라 준다.
 * 계산기 이름·질문은 허브의 도구 카드(a.tool)에서 읽으므로 여기에는 주소 이름(slug)만 쓴다.
 *
 * ■ 새 계산기를 허브에 올리면 ROUTES 어딘가에 slug를 넣는다.
 *   tests/guide-test.js 가 "모든 카드가 길찾기 어딘가에 있는지"를 검사한다.
 * ■ PASS 는 앞 계산기가 결과 값을 주소(?쿼리)에 실어 다음 계산기로 넘기는 링크만 적는다.
 *   (그냥 링크만 걸린 것은 넣지 않는다 — 결과 화면의 '값 이어받기' 표시가 사실이어야 한다)
 */
(function (root) {
  'use strict';

  // 질문 노드: q 질문, sub 보조 설명, opts 선택지 { t 글자, d 작은 설명, go 다음 노드 또는 'r:경로키' }
  var NODES = {
    start: { q: '무엇이 궁금하세요?', opts: [
      { t: '노후 자금이 충분할까', d: '얼마가 필요한지 · 몇 살까지 버틸지 · 매달 얼마인지', go: 'stage' },
      { t: '연금', d: '국민연금 · 연금저축 · IRP · ISA · 주택연금', go: 'pension' },
      { t: '세금 · 건보료 줄이기', d: '연말 절세 · 배당 세금 · 해외주식 · 증여', go: 'tax' },
      { t: '배당으로 현금흐름 만들기', d: '월배당 목표 · 종목 섞기 · 커버드콜', go: 'div' },
      { t: 'ETF · 증권사 고르기, 매매', d: '계좌 고르기 · ETF 비교 · 평단 · 수수료', go: 'etf' }
    ] },
    stage: { q: '지금 어느 단계예요?', profile: true, opts: [
      { t: '모으는 중', d: '은퇴까지 10년 넘게 남았어요', go: 'save', st: 'save' },
      { t: '은퇴 10년 안', d: '은퇴가 가까워졌어요', go: 'near', st: 'near' },
      { t: '은퇴 후', d: '이미 은퇴했거나 연금을 받고 있어요', go: 'after', st: 'after' }
    ] },
    save: { q: '무엇이 더 궁금하세요?', opts: [
      { t: '언제 일을 그만둘 수 있을까', go: 'r:save.when' },
      { t: '노후에 얼마가 있어야 할까', go: 'r:save.need' }
    ] },
    near: { q: '무엇이 더 궁금하세요?', opts: [
      { t: '무엇을 점검해야 할까', go: 'r:near.check' },
      { t: '노후에 얼마가 있어야 할까', go: 'r:near.need' }
    ] },
    after: { q: '무엇이 더 궁금하세요?', opts: [
      { t: '내 돈이 몇 살까지 버틸까', go: 'r:after.last' },
      { t: '매달 통장에 얼마씩 들어올까', go: 'r:after.monthly' }
    ] },
    pension: { q: '어떤 연금이 궁금하세요?', opts: [
      { t: '국민연금, 매달 얼마 받을까', go: 'r:pension.nps' },
      { t: '연금저축·IRP, 연말에 넣고 돌려받기', go: 'r:pension.credit' },
      { t: '연금 꺼낼 때 세금', go: 'r:pension.withdraw' },
      { t: '집으로 연금 받기 (주택연금)', go: 'r:pension.house' },
      { t: 'ISA 만기, 연금으로 옮길까', go: 'r:pension.isa' }
    ] },
    tax: { q: '어떤 세금이 궁금하세요?', opts: [
      { t: '12월 31일 전에 챙길 절세', go: 'r:tax.yearend' },
      { t: '배당이 많아 세금·건보료가 걱정', go: 'r:tax.dividend' },
      { t: '해외주식 팔 때 양도세', go: 'r:tax.overseas' },
      { t: '자녀·배우자에게 증여', go: 'r:tax.gift' }
    ] },
    div: { q: '배당에서 무엇이 궁금하세요?', opts: [
      { t: '월배당 목표, 언제쯤 될까', go: 'r:div.goal' },
      { t: '여러 종목을 섞으면 얼마 받을까', go: 'r:div.mix' },
      { t: '커버드콜 분배금으로 생활하기', go: 'r:div.cc' },
      { t: '미국 월분배 ETF, 실제 얼마 줬나', d: 'JEPQ · JEPI · SPYI · QQQI', go: 'r:div.tracker' }
    ] },
    etf: { q: '무엇을 고르거나 계산하고 싶으세요?', opts: [
      { t: '이 ETF, 어느 계좌에서 살까', go: 'r:etf.account' },
      { t: 'ETF끼리 비교 (보수·환헤지·레버리지)', go: 'r:etf.compare' },
      { t: '매매 (물타기·평단·손절)', go: 'r:etf.trade' },
      { t: '증권사 고르기', go: 'r:etf.broker' }
    ] }
  };

  // 경로: steps 순서대로 쓰는 계산기 { s: slug, w: 이 단계에서 쓰는 이유 }
  //       pick: true 면 순서 없이 "이 중에서 고르기"
  var ROUTES = {
    'save.when': { t: '일을 그만둘 시점 찾기', steps: [
      { s: 'freedom', w: '지금 자산·저축으로 몇 살에 경제적 자유에 닿는지 먼저 봅니다.' },
      { s: 'human-capital', w: '앞으로 벌 돈을 지금 돈 가치로 바꿔, 일을 더 하는 값어치를 확인합니다.' },
      { s: 'goal-calc', w: '목표금액까지 매달 얼마씩 몇 년이 걸리는지 계획을 세웁니다.' }
    ] },
    'save.need': { t: '노후에 필요한 돈 정하기', steps: [
      { s: 'retirement', w: '원하는 생활비로 은퇴 때 필요한 자산을 거꾸로 계산합니다.' },
      { s: 'goal-calc', w: '그 금액을 목표로 매달 얼마씩 모으면 되는지 봅니다.' },
      { s: 'freedom', w: '지금 속도라면 몇 살에 닿는지 확인합니다.' }
    ] },
    'near.check': { t: '은퇴 전 점검하기', steps: [
      { s: 'retire-check', w: '은퇴 5년 전에 챙길 일(소득 공백기·국민연금 시기·연금 인출·건보료)을 단계별로 점검합니다.' },
      { s: 'retire-report', w: '국민연금·연금계좌·자산을 한 장으로 모아 봅니다.' },
      { s: 'retire-calendar', w: '은퇴 뒤 매달 들어올 돈을 달력으로 확인합니다.' }
    ] },
    'near.need': { t: '노후에 필요한 돈 정하기', steps: [
      { s: 'nps-calc', w: '국민연금 예상 월액부터 확인합니다.' },
      { s: 'retirement', w: '국민연금을 뺀 나머지를 채우려면 자산이 얼마 필요한지 계산합니다.' },
      { s: 'retire-drawdown', w: '그 돈을 꺼내 쓰면 몇 살까지 버티는지 시험해 봅니다.' }
    ] },
    'after.last': { t: '내 돈이 버티는 기간 보기', steps: [
      { s: 'retire-drawdown', w: '지금 자산과 생활비로 몇 살까지 버티는지 봅니다.' },
      { s: 'retire-calendar', w: '연금·배당이 매달 얼마씩 들어오는지 맞춰 봅니다.' },
      { s: 'house-pension', w: '모자라면 집으로 매달 받는 주택연금을 더해 봅니다.' }
    ] },
    'after.monthly': { t: '매달 들어오는 돈 정리하기', steps: [
      { s: 'nps-calc', w: '국민연금 월액을 확인합니다.' },
      { s: 'retire-calendar', w: '국민연금·연금계좌 인출·배당을 합쳐 달마다 얼마인지 봅니다.' },
      { s: 'pension-tax-sim', w: '연금계좌에서 꺼낼 때 세금이 덜 나가는 순서를 찾습니다.' }
    ] },
    'pension.nps': { t: '국민연금 확인하기', steps: [
      { s: 'nps-calc', w: '가입 기간·소득으로 매달 받을 국민연금을 계산합니다.' },
      { s: 'retire-calendar', w: '국민연금을 다른 노후 소득과 합쳐 매달 얼마인지 봅니다.' },
      { s: 'retirement', w: '국민연금으로 모자란 만큼 자산이 얼마 필요한지 봅니다.' }
    ] },
    'pension.credit': { t: '연말 연금 납입 정하기', steps: [
      { s: 'pension-credit', w: '연말까지 얼마 더 넣으면 얼마 돌려받는지 계산합니다.' },
      { s: 'yearend-tax', w: '연금 말고도 12월 31일 전에 챙길 절세를 확인합니다.' },
      { s: 'isa-maturity', w: 'ISA 만기 자금을 연금으로 옮길지 비교합니다(옮기면 세액공제가 더 붙습니다).' }
    ] },
    'pension.withdraw': { t: '연금 꺼내는 순서 정하기', steps: [
      { s: 'pension-tax-sim', w: '연금계좌 돈을 바구니별로 나눠 세금이 덜 나가는 인출 방법을 찾습니다.' },
      { s: 'retire-calendar', w: '꺼내는 금액을 국민연금·배당과 합쳐 달마다 얼마인지 봅니다.' },
      { s: 'retire-drawdown', w: '그렇게 꺼내 쓰면 몇 살까지 버티는지 확인합니다.' }
    ] },
    'pension.house': { t: '주택연금 따져 보기', steps: [
      { s: 'house-pension', w: '나이·집값으로 매달 받을 주택연금을 계산합니다.' },
      { s: 'retire-calendar', w: '주택연금을 다른 노후 소득과 합쳐 봅니다.' },
      { s: 'retire-drawdown', w: '주택연금이 있으면 자산이 얼마나 더 버티는지 봅니다.' }
    ] },
    'pension.isa': { t: 'ISA 만기 자금 정하기', steps: [
      { s: 'isa-maturity', w: '만기마다 연금으로 옮길지, 계속 둘지 비교합니다.' },
      { s: 'pension-credit', w: '옮긴 금액으로 돌려받는 세액공제를 확인합니다.' },
      { s: 'etf-selector', w: '새로 살 ETF를 어느 계좌에서 사는 게 유리한지 봅니다.' }
    ] },
    'tax.yearend': { t: '연말 절세 챙기기', steps: [
      { s: 'yearend-tax', w: '12월 31일 전에 할 수 있는 절세를 체크리스트로 확인합니다.' },
      { s: 'pension-credit', w: '연금저축·IRP를 얼마 더 넣을지 정합니다.' },
      { s: 'isa-maturity', w: 'ISA 만기 자금 활용도 같이 따져 봅니다.' }
    ] },
    'tax.dividend': { t: '배당 세금·건보료 줄이기', steps: [
      { s: 'fin-income-tax', w: '배당이 금융소득종합과세 기준을 넘을 때 늘어나는 세금·건보료를 계산합니다.' },
      { s: 'etf-vs-direct', w: '국내상장 ETF와 미국 직투 중 세후로 어디가 나은지 비교합니다.' },
      { s: 'etf-selector', w: 'ISA·연금계좌에서 사면 금융소득에서 빠지는지 계좌별로 봅니다.' }
    ] },
    'tax.overseas': { t: '해외주식 양도세 줄이기', steps: [
      { s: 'overseas-stock-tax', w: '팔면 양도세가 얼마인지, 연말에 손실 종목을 같이 팔면 얼마나 줄지 봅니다.' },
      { s: 'spouse-gift', w: '배우자에게 증여하고 팔면 양도세가 얼마나 줄어드는지 봅니다.' },
      { s: 'usd-return', w: '환율까지 넣으면 원화로 실제 얼마 벌었는지 확인합니다.' }
    ] },
    'tax.gift': { t: '증여 계획 세우기', steps: [
      { s: 'child-gift', w: '자녀에게 언제·얼마씩 주면 증여세가 없는지 계획합니다.' },
      { s: 'spouse-gift', w: '배우자에게 증여한 뒤 팔아 양도세를 줄이는 방법을 봅니다.' }
    ] },
    'div.goal': { t: '월배당 목표 세우기', steps: [
      { s: 'ttokjae-div', w: '배당을 다시 굴리면 언제 월배당 목표에 닿는지 봅니다.' },
      { s: 'rediv', w: '실제 종목을 섞은 포트폴리오로 다시 계산합니다.' },
      { s: 'retire-calendar', w: '그 배당이 노후에 매달 얼마씩 들어오는지 달력으로 봅니다.' }
    ] },
    'div.mix': { t: '배당 포트폴리오 짜기', steps: [
      { s: 'rediv', w: '여러 종목을 섞어 20년 뒤 자산과 월배당을 계산합니다.' },
      { s: 'montly-div', w: '월배당 ETF가 실제로 매달 얼마씩 줬는지 확인합니다.' },
      { s: 'schd-tracker', w: 'SCHD형 배당이 해마다 얼마나 늘었는지 봅니다.' }
    ] },
    'div.cc': { t: '커버드콜로 생활비 만들기', steps: [
      { s: 'covered-call', w: '분배금으로 생활할 때 본주보다 자산이 남는지 비교합니다.' },
      { s: 'fin-income-tax', w: '분배금이 많아지면 세금·건보료가 얼마나 늘지 봅니다.' },
      { s: 'montly-div', w: '월배당 ETF들의 실제 분배금 기록을 확인합니다.' }
    ] },
    'div.tracker': { t: '미국 월분배 ETF 분배금 보기', pick: true, steps: [
      { s: 'jepq-tracker', w: 'JEPQ(나스닥 프리미엄 인컴)의 월 분배금 기록.' },
      { s: 'jepi-tracker', w: 'JEPI(S&P500 중심 프리미엄 인컴)의 월 분배금 기록.' },
      { s: 'spyi-tracker', w: 'SPYI(S&P500 하이인컴)의 월 분배금 기록.' },
      { s: 'qqqi-tracker', w: 'QQQI(나스닥100 하이인컴)의 월 분배금 기록.' }
    ] },
    'etf.account': { t: 'ETF 살 계좌 고르기', steps: [
      { s: 'etf-selector', w: '이 ETF를 ISA·연금저축·IRP·일반계좌 중 어디서 사야 유리한지 봅니다.' },
      { s: 'etf-vs-direct', w: '국내상장 ETF와 미국 직투를 세후로 비교합니다.' },
      { s: 'portfolio-sheet-data', w: '여러 계좌에 흩어진 ETF를 한눈에 모아 관리합니다.' }
    ] },
    'etf.compare': { t: 'ETF 비교하기', pick: true, steps: [
      { s: 'etf-fee-calc', w: '총보수 차이가 20년 뒤 얼마가 되는지.' },
      { s: 'fx-hedge-calc', w: '환헤지(H)와 환노출, 어느 쪽이 유리했는지.' },
      { s: 'leverage-calc', w: '레버리지 ETF가 지수보다 손해 보는 구간.' },
      { s: 'usd-return', w: '달러 수익률과 원화 수익률의 차이.' },
      { s: 'backtest', w: '그때 샀다면 지금 얼마인지.' }
    ] },
    'etf.trade': { t: '매매 계산하기', pick: true, steps: [
      { s: 'Water-Calc', w: '하락장에서 더 사면 평단이 얼마로 내려가는지.' },
      { s: 'split-trade', w: '나눠 사고판 뒤 평단과 실현손익.' },
      { s: 'loss-recovery', w: '손실을 메우려면 몇 % 올라야 하는지.' },
      { s: 'target-stop', w: '목표가와 손절가를 어디에 둘지.' },
      { s: 'trading-cost', w: '사고팔 때 나가는 수수료·거래세.' }
    ] },
    'etf.broker': { t: '증권사 고르기', pick: true, steps: [
      { s: 'trading-fee', w: '국내·해외 주식 매매 수수료가 싼 곳.' },
      { s: 'tax-account-compare', w: 'ISA·연금저축·IRP 수수료가 싼 곳.' },
      { s: 'cma-compare', w: '잠깐 둘 돈, CMA 금리가 높은 곳.' }
    ] }
  };

  // 앞 계산기 → 다음 계산기로 결과 값을 주소에 실어 넘기는 링크 (계산기 쪽 코드에 실제로 있는 것만)
  var PASS = [
    'nps-calc>retire-calendar', 'nps-calc>retirement', 'nps-calc>fin-income-tax',
    'pension-tax-sim>retire-calendar', 'overseas-stock-tax>spouse-gift',
    'freedom>human-capital', 'freedom>retire-drawdown', 'human-capital>freedom',
    'retire-check>pension-tax-sim', 'retire-check>retirement', 'retire-report>retire-drawdown',
    'retirement>fin-income-tax', 'retirement>goal-calc',
    'backtest>goal-calc', 'backtest>loss-recovery', 'covered-call>fin-income-tax'
  ];
  function passes(from, to) { return PASS.indexOf(from + '>' + to) !== -1; }

  var API = { NODES: NODES, ROUTES: ROUTES, PASS: PASS, passes: passes };
  if (typeof module === 'object' && module.exports) { module.exports = API; return; }
  root.TJGuide = API;

  /* ---------- 화면 ---------- */
  var BASE = 'https://ttokjaetv.github.io/';
  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }

  // 허브 카드에서 계산기 정보 읽기
  function card(slug) {
    var a = document.querySelector('a.tool[href="' + BASE + slug + '/"]');
    if (!a) return null;
    var g = function (c) { var e = a.querySelector('.' + c); return e ? e.textContent.trim() : ''; };
    return { href: a.getAttribute('href'), q: g('tool-q'), name: g('tool-name'), kind: g('kind') };
  }

  // 내 정보(다른 계산기에서 저장한 나이·은퇴 나이)로 단계 짐작 — 이 브라우저 저장소만 읽는다
  function stageFromProfile() {
    try {
      var o = JSON.parse(root.localStorage.getItem('tj-profile-v1') || 'null');
      if (!o || !o.v || o.off) return null;
      var birth = +o.v.birth, ra = +o.v.retireAge;
      if (!birth || !ra) return null;
      var left = ra - (new Date().getFullYear() - birth);
      return left <= 0 ? 'after' : left <= 10 ? 'near' : 'save';
    } catch (e) { return null; }
  }

  function init() {
    var box = document.getElementById('guide-box');
    if (!box) return;
    var hist = [];   // 지나온 노드 키
    var cur = 'start';

    function setHash(v) {
      if (!v && location.hash.indexOf('#guide=') !== 0) return;
      try { history.replaceState(null, '', v ? '#guide=' + v : location.pathname + location.search); } catch (e) {}
    }

    function dots(n) {
      var h = '<div class="g-dots" aria-hidden="true">';
      for (var i = 0; i < 3; i++) h += '<span class="' + (i < n ? 'on' : '') + '"></span>';
      return h + '</div>';
    }

    function nav() {
      return hist.length
        ? '<div class="g-nav"><button type="button" class="g-back">← 뒤로</button><button type="button" class="g-reset">처음부터</button></div>'
        : '';
    }

    function showNode(key) {
      cur = key;
      var n = NODES[key];
      var guess = n.profile ? stageFromProfile() : null;
      var h = dots(hist.length + 1) + '<h3 class="g-q">' + esc(n.q) + '</h3><div class="g-opts">';
      n.opts.forEach(function (o, i) {
        var mark = guess && o.st === guess;
        h += '<button type="button" class="g-opt' + (mark ? ' guess' : '') + '" data-i="' + i + '">' +
          '<span class="g-opt-t">' + esc(o.t) + (mark ? ' <em>내 정보 기준</em>' : '') + '</span>' +
          (o.d ? '<span class="g-opt-d">' + esc(o.d) + '</span>' : '') + '</button>';
      });
      box.innerHTML = h + '</div>' + nav();
      setHash(null);
    }

    function showRoute(rk) {
      var r = ROUTES[rk];
      var h = dots(3) + '<h3 class="g-q">' + esc(r.t) + '</h3>' +
        '<p class="g-sub">' + (r.pick ? '순서 없이, 궁금한 것부터 골라 쓰세요.' : '이 순서로 써 보세요. 앞 계산기의 결과가 다음 계산의 재료가 됩니다.') + '</p>' +
        '<ol class="g-route' + (r.pick ? ' pick' : '') + '">';
      r.steps.forEach(function (st, i) {
        var c = card(st.s);
        if (!c) return;
        var pass = !r.pick && i > 0 && passes(r.steps[i - 1].s, st.s);
        h += '<li><a class="g-step" href="' + esc(c.href) + '">' +
          (r.pick ? '' : '<span class="g-num">' + (i + 1) + '</span>') +
          '<span class="g-body"><span class="g-step-q">' + esc(c.q) + '</span>' +
          '<span class="g-step-name">' + esc(c.name) + (pass ? ' <span class="g-pass">값 이어받기</span>' : '') + '</span>' +
          '<span class="g-step-w">' + esc(st.w) + '</span></span><span class="g-arrow">→</span></a></li>';
      });
      box.innerHTML = h + '</ol>' + nav().replace('</div>', '<button type="button" class="g-share">이 길 링크 복사</button></div>');
      setHash(rk);
    }

    function go(target) {
      if (target.indexOf('r:') === 0) { hist.push(cur); cur = target; showRoute(target.slice(2)); }
      else { hist.push(cur); showNode(target); }
    }

    box.addEventListener('click', function (e) {
      var b = e.target.closest('button');
      if (!b) return;
      if (b.classList.contains('g-opt')) go(NODES[cur].opts[+b.dataset.i].go);
      else if (b.classList.contains('g-back')) showNode(hist.pop());
      else if (b.classList.contains('g-reset')) { hist = []; showNode('start'); }
      else if (b.classList.contains('g-share')) {
        var url = location.href.split('#')[0] + location.hash;
        var done = function () { b.textContent = '복사했어요'; setTimeout(function () { b.textContent = '이 길 링크 복사'; }, 1600); };
        if (navigator.clipboard) navigator.clipboard.writeText(url).then(done, function () { prompt('이 주소를 복사하세요', url); });
        else prompt('이 주소를 복사하세요', url);
      }
    });

    // 공유 링크(#guide=경로키)로 열면 바로 결과
    var m = /#guide=([a-z.]+)/.exec(location.hash);
    if (m && ROUTES[m[1]]) {
      var key = m[1];
      // 뒤로 가기가 자연스럽게 되도록 그 경로로 가는 노드들을 찾아 hist 를 채운다
      var path = findPath('start', 'r:' + key, []);
      hist = path || ['start'];
      cur = 'r:' + key;
      showRoute(key);
    } else showNode('start');
  }

  function findPath(node, target, acc) {
    var n = NODES[node];
    for (var i = 0; i < n.opts.length; i++) {
      var g = n.opts[i].go;
      if (g === target) return acc.concat(node);
      if (g.indexOf('r:') !== 0) { var p = findPath(g, target, acc.concat(node)); if (p) return p; }
    }
    return null;
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})(typeof window !== 'undefined' ? window : this);
