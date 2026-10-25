#!/usr/bin/env node
/* 길찾기(guide.js) 시험:  node tests/guide-test.js
 *  1. 경로의 계산기(slug)가 모두 허브 카드에 있다
 *  2. 허브 카드가 모두 길찾기 어딘가에 들어 있다 (새 계산기를 빠뜨리지 않게)
 *  3. 질문 노드의 다음 칸이 모두 있고, 모든 경로에 닿을 수 있으며 3번 안에 끝난다
 *  4. PASS(값 이어받기)는 앞 계산기 코드에 다음 계산기로 가는 ?쿼리 링크가 실제로 있다
 *     (계산기 폴더가 허브 옆에 있을 때만 — 자동 검사에서는 건너뜀)
 */
'use strict';
const fs = require('fs');
const path = require('path');
const G = require('../guide.js');
const ROOT = path.join(__dirname, '..');
const html = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8');
let fail = 0, n = 0;
const ok = (name, cond, msg) => { n++; if (!cond) { fail++; console.log(`✗ ${name}${msg ? ': ' + msg : ''}`); } };

const cards = [...html.matchAll(/<a class="tool[^"]*" href="https:\/\/ttokjaetv\.github\.io\/([^/"]+)\/"/g)].map(m => m[1]);
ok('허브 카드 읽기', cards.length > 0, '카드를 찾지 못함');

const used = new Set();
for (const [k, r] of Object.entries(G.ROUTES)) {
  ok(`${k} 단계 있음`, r.steps.length > 0);
  r.steps.forEach(st => { used.add(st.s); ok(`${k} → ${st.s} 카드`, cards.includes(st.s), '허브에 없는 계산기'); ok(`${k} → ${st.s} 이유`, !!st.w); });
}
cards.forEach(s => ok(`카드 ${s} 길찾기 포함`, used.has(s), 'ROUTES 어디에도 없음'));

// 노드 연결·도달·깊이
const reached = new Set();
(function walk(key, depth) {
  const node = G.NODES[key];
  ok(`노드 ${key}`, !!node, '없는 노드');
  if (!node) return;
  node.opts.forEach(o => {
    if (o.go.startsWith('r:')) { const rk = o.go.slice(2); ok(`${key} → 경로 ${rk}`, !!G.ROUTES[rk], '없는 경로'); ok(`${rk} 깊이`, depth <= 3, `${depth}번째 질문`); reached.add(rk); }
    else walk(o.go, depth + 1);
  });
})('start', 1);
Object.keys(G.ROUTES).forEach(k => ok(`경로 ${k} 도달`, reached.has(k), '어느 질문에서도 갈 수 없음'));

// 값 이어받기 링크가 실제 코드에 있는지 (로컬에 계산기 폴더가 있을 때만)
const GH = path.join(ROOT, '..');
let checked = 0;
G.PASS.forEach(p => {
  const [from, to] = p.split('>');
  const files = [path.join(GH, from, 'index.html'), path.join(GH, from, 'src', 'template.html')].filter(f => fs.existsSync(f));
  if (!files.length) return;
  checked++;
  const src = files.map(f => fs.readFileSync(f, 'utf8')).join('\n');
  const re = new RegExp(`github\\.io/${to}/[^\\n]{0,40}\\?|github\\.io/${to}/'\\s*\\+|github\\.io/${to}/\\?`);
  ok(`값 이어받기 ${p}`, re.test(src), `${from} 코드에 ${to}로 값을 넘기는 링크가 안 보임`);
});

console.log(`${fail ? '실패' : 'ALL PASS'} — ${n}건 (실패 ${fail}) · 카드 ${cards.length} · 경로 ${Object.keys(G.ROUTES).length} · 값 이어받기 확인 ${checked}/${G.PASS.length}`);
process.exit(fail ? 1 : 0);
