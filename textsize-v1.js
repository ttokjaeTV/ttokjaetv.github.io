/*!
 * 똑재TV 계산기 공용 '글씨 크기' 버튼 (textsize-v1.js)
 * ------------------------------------------------------------
 * 오른쪽 아래에 [가−] 100% [가+] 버튼을 띄워 화면 전체를 100 → 115 → 130% 로 키운다.
 * 고른 크기는 이 브라우저(localStorage 'tj-textsize-v1')에 저장해, 다른 계산기를 열어도 같은 크기로 보인다.
 * 모든 계산기가 ttokjaetv.github.io 한 주소 아래라 저장소를 같이 쓴다. 서버로는 아무것도 보내지 않는다.
 *
 * ■ 배포 후 고치지 않는다. 바꿀 일이 생기면 textsize-v2.js 로 낸다(profile-v1.js 와 같은 정책).
 *
 * ■ 계산기에서 쓰는 법: <head> 에 한 줄만 (가능하면 head 앞쪽, 깜빡임 방지)
 *     <script src="https://ttokjaetv.github.io/textsize-v1.js"></script>
 *
 * ■ 방식: <html> 에 CSS zoom 을 건다. 계산기 CSS 가 모두 px 글꼴이라 루트 font-size(rem) 방식은 안 먹는다.
 *   @media(max-width)·window.innerWidth 는 zoom 영향을 받지 않는다(375px 화면이면 130%에서도 375px 기준 규칙이 돈다).
 *   대신 내용이 쓸 수 있는 폭은 줄어들어(375px 화면에서 130% = 약 288px) 그만큼 줄바꿈이 늘어난다.
 *   zoom 을 모르는 브라우저에서는 아무것도 하지 않는다(버튼도 안 보임). 인쇄할 때는 100%로 돌리고 버튼을 숨긴다.
 *   이 파일이 안 불러와지거나 저장소가 막혀 있어도 계산기는 그대로 동작한다.
 *
 * ■ 끄기: <html data-tj-textsize-off> 이면 아무것도 하지 않는다.
 * ■ 다른 코드에서: window.tjTextsize.get() → 1 | 1.15 | 1.3,  window.tjTextsize.set(1) (저장·화면 반영까지)
 *   버튼 상자에는 data-html2canvas-ignore 가 붙어 있어 화면 캡처에 찍히지 않는다.
 */
(function () {
  'use strict';
  var KEY = 'tj-textsize-v1';
  var LEVELS = [1, 1.15, 1.3];
  var html = document.documentElement;
  if (!html || !('zoom' in html.style) || html.hasAttribute('data-tj-textsize-off')) return;

  function read() {
    var v = null;
    try { v = parseFloat(localStorage.getItem(KEY)); } catch (e) {}
    return LEVELS.indexOf(v) >= 0 ? v : 1;
  }
  function save(v) { try { localStorage.setItem(KEY, String(v)); } catch (e) {} }

  var cur = read();
  function apply() { html.style.zoom = cur === 1 ? '' : String(cur); }
  apply();   // head 에서 바로: 첫 화면부터 고른 크기로

  /* Chart.js 바로잡기: zoom 이 걸리면 마우스 위치(화면 px)와 그래프 크기(레이아웃 px)가 어긋나
     커서보다 오른쪽 점의 툴팁이 뜬다(4.4.0 실측). 화면 폭 ÷ 레이아웃 폭 비율로 나눠 맞춘다. 배율 100%면 아무것도 안 함. */
  var chartFix = {
    id: 'tjTextsize',
    beforeEvent: function (chart, args) {
      if (cur === 1) return;
      var e = args.event, c = chart.canvas;
      // replay: update() 때 이미 고친 같은 이벤트가 다시 와서, 또 나누면 툴팁이 왼쪽으로 밀린다
      if (args.replay || !e || e.x == null || !c || !c.offsetWidth) return;
      var k = c.getBoundingClientRect().width / c.offsetWidth;
      if (Math.abs(k - 1) < 0.01) return;
      e.x /= k; e.y /= k;
      var a = chart.chartArea;
      if (chart.isPointInArea) args.inChartArea = chart.isPointInArea(e);
      else if (a) args.inChartArea = e.x >= a.left && e.x <= a.right && e.y >= a.top && e.y <= a.bottom;
    }
  };
  function hookChart(C) { try { if (C && C.register) C.register(chartFix); } catch (e) {} }
  try {
    if (window.Chart) hookChart(window.Chart);
    else Object.defineProperty(window, 'Chart', {   // Chart.js 가 이 파일보다 뒤에 불러와져도 첫 그래프 전에 끼운다
      configurable: true, enumerable: false,
      get: function () { return undefined; },
      set: function (v) {
        Object.defineProperty(window, 'Chart', { value: v, writable: true, configurable: true, enumerable: true });
        hookChart(v);
      }
    });
  } catch (e) {}

  var CSS =
    '#tj-ts{position:fixed;right:12px;bottom:calc(12px + env(safe-area-inset-bottom,0px));z-index:2147481000;' +
    'display:flex;align-items:center;gap:2px;padding:3px;border-radius:999px;background:rgba(251,247,240,.96);' +
    'border:1px solid #D6CCBA;box-shadow:0 4px 14px rgba(58,47,38,.18);' +
    'font:700 13px/1 "Pretendard",-apple-system,BlinkMacSystemFont,"Apple SD Gothic Neo","Malgun Gothic",sans-serif;color:#3A2F26}' +
    '#tj-ts button{appearance:none;-webkit-appearance:none;width:44px;height:44px;margin:0;padding:0;border:0;border-radius:999px;' +
    'background:#3A2F26;color:#FBF7F0;font:inherit;font-size:15px;cursor:pointer;touch-action:manipulation}' +
    '#tj-ts button:hover{background:#D9542B}' +
    '#tj-ts button:focus-visible{outline:3px solid #F8E04A;outline-offset:1px}' +
    '#tj-ts button:disabled{background:#CFC5B5;color:#F5EFE6;cursor:default}' +
    '#tj-ts output{min-width:40px;text-align:center;font-variant-numeric:tabular-nums}' +
    '#tj-ts-pad{height:64px}' +
    '@media print{html{zoom:1!important}#tj-ts,#tj-ts-pad{display:none!important}}';

  var show = function () {};   // 버튼이 생기면 바뀐다
  function setLevel(v) {
    v = Number(v);
    if (LEVELS.indexOf(v) < 0) return false;
    cur = v; save(cur); apply(); show();
    try { window.dispatchEvent(new Event('resize')); } catch (er) {}   // 손으로 그리는 그래프 다시 그리기
    return true;
  }
  window.tjTextsize = { get: function () { return cur; }, set: setLevel };

  function build() {
    if (document.getElementById('tj-ts')) return;
    var st = document.createElement('style'); st.textContent = CSS; document.head.appendChild(st);
    var box = document.createElement('div');
    box.id = 'tj-ts'; box.setAttribute('role', 'group'); box.setAttribute('aria-label', '글씨 크기');
    box.setAttribute('data-html2canvas-ignore', '');
    box.innerHTML = '<button type="button" data-d="-1" aria-label="글씨 작게">가−</button>' +
      '<output aria-live="polite"></output>' +
      '<button type="button" data-d="1" aria-label="글씨 크게">가+</button>';
    var pad = document.createElement('div'); pad.id = 'tj-ts-pad'; pad.setAttribute('aria-hidden', 'true');
    pad.setAttribute('data-html2canvas-ignore', '');
    var out = box.querySelector('output'), btns = box.querySelectorAll('button');
    show = function () {
      out.textContent = Math.round(cur * 100) + '%';
      box.style.zoom = String(1 / cur);          // 버튼 자체 크기는 늘 같게
      var i = LEVELS.indexOf(cur);
      btns[0].disabled = i <= 0; btns[1].disabled = i >= LEVELS.length - 1;
    };
    box.addEventListener('click', function (e) {
      var b = e.target.closest && e.target.closest('button');
      if (!b || b.disabled) return;
      var i = LEVELS.indexOf(cur) + Number(b.getAttribute('data-d'));
      if (i >= 0 && i < LEVELS.length) setLevel(LEVELS[i]);
    });
    show();
    document.body.appendChild(pad);
    document.body.appendChild(box);
  }
  if (document.body) build();
  else document.addEventListener('DOMContentLoaded', build);
})();
