#!/usr/bin/env node
// 休闲博彩拆解站 · 生成器：数据 JSON + 渲染库 → 静态页面（仓库根目录即站点根目录）
// 用法：node _src/build.js（只读仓库内 data/，输出到仓库根目录）
const fs = require('fs'), path = require('path');
const SRC = __dirname, OUT = path.resolve(SRC, '..');
const L = require('./lib/lib.js');
const { REN } = require('./lib/tl.js');
const { DECKS } = require('./lib/deck.js');
const J = (p) => JSON.parse(fs.readFileSync(p, 'utf8'));
const IDS = L.GAMES.map((g) => g.id), M = L.MODELS;
const D = {}, X = {}, IT = {};
const STORE = fs.readdirSync(`${OUT}/data/store`).filter((f) => /^itunes-lookup-.*\.json$/.test(f)).sort().pop();
const ITALL = STORE ? J(`${OUT}/data/store/${STORE}`) : {};
IDS.forEach((id) => { D[id] = J(`${OUT}/data/9model/${id}.json`); X[id] = J(`${OUT}/data/dims/${id}.json`); IT[id] = ITALL[id] || {}; });
const COMMON = J(`${OUT}/data/9model/common.json`);
const ED = J(`${SRC}/site-data.json`);

// ---------- 统计（全部由数据现算，不手填） ----------
const tot = {}, s3 = {}, top = {};
M.forEach((m) => { tot[m.id] = 0; s3[m.id] = 0; top[m.id] = 0; });
IDS.forEach((id) => M.forEach((m) => {
  const c = D[id].cells[m.id]; tot[m.id] += c.sev; if (c.sev === 3) s3[m.id]++; if (D[id].top3.some((t) => t.id === m.id)) top[m.id]++;
}));
const EVC = { 核实: 0, 推演: 0, 示意: 0, 结论: 0 };
IDS.forEach((id) => Object.values(X[id].dims).forEach((v) => { EVC[v.ev] = (EVC[v.ev] || 0) + 1; }));
const EVSUM = Object.values(EVC).reduce((a, b) => a + b, 0);
const RATING = IDS.reduce((s, id) => s + (IT[id].userRatingCount || 0), 0);
const SLOT = ['slotomania', 'lightning', 'cashfrenzy', 'lotsa', 'hof', 'jackpotmaster'];
const WHEEL = IDS.filter((g) => !SLOT.includes(g));
const HOTCOL = Object.keys(tot).sort((a, b) => tot[b] - tot[a])[0];
const FOGG_SLOT3 = SLOT.filter((g) => D[g].cells.fogg.sev === 3).length;
const FOGG_WHEEL3 = WHEEL.filter((g) => D[g].cells.fogg.sev === 3).length;
const SEVCN = ['一级', '二级', '三级'];
const GCOLOR = { slotomania: '#ff4b3e', lightning: '#ffd60a', cashfrenzy: '#35c759', lotsa: '#ff9f0a', crazyfox: '#ff7a3d', toptycoon: '#5ac8fa', hof: '#ff5c8a', jackpotmaster: '#bf5af2', coinmaster: '#ffd60a', monopolygo: '#30d158' };
const GICON = L.GAMES.reduce((o, g) => (o[g.id] = g.icon, o), {});
const END_SHORT = { slotomania: '余额耗尽', lightning: '余额耗尽', cashfrenzy: '破产长等待', lotsa: '金币耗尽', crazyfox: '加载卡住', toptycoon: '领奖前闪退', hof: '余额耗尽', jackpotmaster: '金币耗尽', coinmaster: '转数耗尽', monopolygo: '骰子耗尽' };
const ENDS = IDS.map((g) => { const s = D[g].cells.peak.now; const m = s.match(/终＝(.+)$/); const end = (m ? m[1] : s).replace(/。$/, ''); return { id: g, end, short: END_SHORT[g] || end, exhaust: /耗尽|破产/.test(end) }; });
const EXHAUST = ENDS.filter((e) => e.exhaust).length;

// ---------- 小工具 ----------
const esc = (s) => String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const fmt = (n) => Number(n).toLocaleString('en-US');
const wan = (n) => (n >= 1e8 ? (n / 1e8).toFixed(2) + ' 亿' : (n / 1e4).toFixed(n >= 1e6 ? 0 : 1) + ' 万');
const pad = (n) => String(n).padStart(2, '0');
const EVCLS = { 核实: 'ev-fact', 推演: 'ev-infer', 示意: 'ev-mock', 结论: 'ev-concl' };
const ev = (k) => `<span class="ev ${EVCLS[k] || 'ev-infer'}">${esc(k)}</span>`;
const sev = (n, label) => `<span class="sev" data-s="${n}" role="img" aria-label="烈度${['一', '二', '三'][n - 1]}级"><i></i><i></i><i></i></span>` + (label ? `<span class="sev-lv">${['一级', '二级', '三级'][n - 1]}</span>` : '');
const gname = (id) => L.GAMES[IDS.indexOf(id)].cn;
const nn = (id) => pad(IDS.indexOf(id) + 1);
const gcolor = (id) => GCOLOR[id] || '#ff5a36';
const clip = (s, n) => { s = String(s || '').replace(/\s+/g, ' ').trim(); return s.length > n ? s.slice(0, n - 1) + '…' : s; };
let rel = '';
const gicon = (id, cls, size) => `<img${cls ? ` class="${cls}"` : ''} src="${rel}assets/icons/${id}.png" width="${size || 48}" height="${size || 48}" alt="" loading="lazy" decoding="async">`;
function ico(name, cls) {
  return `<svg class="${cls || 'ico'}" viewBox="0 0 48 48" aria-hidden="true"><g fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round">${L.ICONS[name] || ''}</g></svg>`;
}
const PATTERNS = (() => { // 只取 lib.js 里的四个图案定义，不取手绘滤镜
  const src = fs.readFileSync(`${SRC}/lib/lib.js`, 'utf8');
  return (src.match(/<pattern [\s\S]*?<\/pattern>/g) || []).join('');
});

// 主题感知的图片：默认墨色，脚本按主题切换 src
function tw(l, d, w, h, alt, extra) {
  return `<img src="${d}" data-l="${l}" data-d="${d}" width="${w}" height="${h}" alt="${esc(alt)}" loading="lazy" decoding="async"${extra ? ' ' + extra : ''}>`;
}

// ---------- 口语化：把黑话换成说法（只动文案，不动数据文件） ----------
const JARGON = [
  ['核心抓手', '核心入手点'], ['抓手', '入手点'], ['做到极致', '做得很顺'], ['换卡生态', '换卡环境'], ['全链路', '整条链路'],
  // 2026-12-14 对照 ASA 裁定原文后的修正（数据文件未改，看板图里仍是旧句）
  ['广告承诺「10 转内中 10 万亿」，实际极难命中，英国 ASA 已裁定误导；落差让玩家觉得被操控。',
   '买量广告承诺「10 转内中 10 万亿」，实际极难命中。英国 ASA 在 2024 年 9 月裁定这条广告误导，理由是它暗示能赢取并提现真钱，而不是审查中奖难度。落差让玩家觉得被操控。'],
  ['英国 ASA 已裁定广告误导，口碑反噬是运营的最大风险。', '其中一条广告已被英国 ASA 裁定误导（暗示可提现真钱），口碑反噬是运营的最大风险。'],
  ['破产等待长到被集体诉讼和解条款点名要缩短。', '破产等待长到和解条款专门要求缩短（据 Settlement Insight 整理）。'],
  ['破产后的等待时间很长，和解协议都专门要求缩短；', '破产后的等待时间很长，据二手来源，和解协议专门要求缩短；'],
  ['Cash Frenzy 的诉讼和解条款已把「缩短破产等待」列为整改项。', '据 Settlement Insight 整理，Cash Frenzy 所涉和解的非现金条款里包含「缩短破产等待」。'],
  ['英国 ASA 的两份广告裁决；Zeroo Gravity 与 SpinX 的和解记录；', '英国 ASA 的两份广告裁决；Zeroo Gravity 的和解官网。SpinX 的和解只找到二手整理（Settlement Insight），相关句子已按二手来源标注；'],
];
const humanize = (html) => JARGON.reduce((s, w) => s.split(w[0]).join(w[1]), html);

// ---------- 页面外壳 ----------
const NAV = [['index.html#games', '10 款游戏', 'games'], ['compare.html', '横向对照', 'compare'], ['method.html', '方法与来源', 'method'], ['verify.html', '怎么验证', 'verify']];
const SEGICON = {
  auto: '<circle cx="12" cy="12" r="8" fill="none" stroke="currentColor" stroke-width="2"/><path d="M12 4a8 8 0 0 1 0 16z" fill="currentColor"/>',
  light: '<circle cx="12" cy="12" r="4.2" fill="none" stroke="currentColor" stroke-width="2"/><path d="M12 2.5v3M12 18.5v3M2.5 12h3M18.5 12h3M5.3 5.3l2.1 2.1M16.6 16.6l2.1 2.1M5.3 18.7l2.1-2.1M16.6 7.4l2.1-2.1" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>',
  dark: '<path d="M20 14.5A8.5 8.5 0 0 1 9.5 4a8.5 8.5 0 1 0 10.5 10.5z" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/>',
};
const FAVI = "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 64 64'%3E%3Cdefs%3E%3ClinearGradient id='g' x1='0' y1='0' x2='1' y2='1'%3E%3Cstop offset='0' stop-color='%23ff9b42'/%3E%3Cstop offset='.55' stop-color='%23ff5a36'/%3E%3Cstop offset='1' stop-color='%23ff2f5e'/%3E%3C/linearGradient%3E%3C/defs%3E%3Crect width='64' height='64' rx='16' fill='url(%23g)'/%3E%3Ctext x='32' y='45' font-size='36' text-anchor='middle' fill='%231c0b05' font-family='sans-serif' font-weight='800'%3E拆%3C/text%3E%3C/svg%3E";
function shell(o) {
  const r = o.rel || '';
  const nav = `<header class="site-head"><div class="wrap"><div class="dock">
<a class="brand" href="${r}index.html"><span class="mark" aria-hidden="true">拆</span><span class="bt"><b>休闲博彩拆解</b><small>TEARDOWN · 2026</small></span></a>
<nav class="topnav" aria-label="站内导航">${NAV.map((n) => `<a href="${r}${n[0]}"${o.active === n[2] ? ' aria-current="page"' : ''}>${n[1]}</a>`).join('')}</nav>
<div class="seg" role="radiogroup" aria-label="主题"><span class="thumb" aria-hidden="true" style="transform:translateX(64px)"></span>${['auto', 'light', 'dark'].map((k, i) => `<button type="button" role="radio" aria-checked="${i === 2}" data-mode="${k}" aria-label="${['跟随系统', '浅色主题', '深色主题'][i]}" title="${['跟随系统', '浅色', '深色'][i]}"><svg viewBox="0 0 24 24" aria-hidden="true">${SEGICON[k]}</svg></button>`).join('')}</div>
</div></div></header>`;
  const foot = `<footer class="foot"><div class="wrap"><div class="row"><span class="fb"><span class="mark" aria-hidden="true">拆</span>休闲博彩拆解 · 第三版 · ${ED.updated} · 独立研究项目（AI 辅助）</span><span><a href="${r}method.html">方法与来源</a> · <a href="${r}verify.html">怎么验证</a> · <a href="https://github.com/linjunwu985-alt/social-casino-teardown">GitHub</a></span></div>
<p>独立研究，与各发行商无关。游戏名称与图标归各自权利人所有，这里只用来指认对象。机制描述来自公开资料，烈度与改法是推断；每一格都标了证据等级，示意格没有一手数据。</p></div></footer>`;
  const defs = `<svg width="0" height="0" style="position:absolute" aria-hidden="true" focusable="false"><defs>${PATTERNS}</defs></svg>`;
  const lb = o.lightbox ? `<dialog class="lightbox" aria-label="看板大图"><img alt=""><div class="cap"></div><button class="x" type="button" aria-label="关闭">✕</button></dialog>` : '';
  return `<!doctype html>
<html lang="zh-CN">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title>${esc(o.title)}</title>
<meta name="description" content="${esc(o.desc)}">
<meta property="og:title" content="${esc(o.title)}">
<meta property="og:description" content="${esc(o.desc)}">
<meta property="og:type" content="website">
<meta property="og:image" content="${r}assets/og.jpg">
<meta name="theme-color" content="#050507">
<meta name="color-scheme" content="dark light">
<link rel="icon" href="${FAVI}">
<link rel="stylesheet" href="${r}assets/style.css">
<script>try{var t=localStorage.getItem('sct-theme')||'dark';if(t==='auto')t=matchMedia('(prefers-color-scheme: light)').matches?'light':'dark';document.documentElement.setAttribute('data-theme',t)}catch(e){document.documentElement.setAttribute('data-theme','dark')}document.documentElement.classList.add('js')</script>
<script src="${r}assets/app.js" defer></script>
</head>
<body>
<div class="ambient" aria-hidden="true"></div>
${nav}
<main>
${o.body}
</main>
${foot}
${defs}
${lb}
</body>
</html>
`;
}
const W = (inner) => `<div class="wrap">${inner}</div>`;

// ---------- 可复用部件 ----------
const LEGEND = `<div class="legend"><span><i class="lg"></i>一级</span><span><i class="lg k2"></i>二级</span><span><i class="lg k3"></i>三级</span><span><i class="lg ktop"></i>该款前三大</span></div>`;

function compactHeat() {
  return `<table class="heat"><caption class="sr">十款游戏在九个模型上的痛点烈度速览，点击任意格跳到下方交互矩阵</caption>
<thead><tr><th></th>${M.map((m) => `<th scope="col" class="${m.id === HOTCOL ? 'hotcol' : ''}">${esc(m.s)}</th>`).join('')}</tr></thead><tbody>
${IDS.map((g) => `<tr><th scope="row" class="row">${esc(gname(g))}</th>${M.map((m) => { const c = D[g].cells[m.id], hot = D[g].top3.some((t) => t.id === m.id); return `<td><a class="hcell${hot ? ' top' : ''}${m.id === HOTCOL ? ' hotcol-cell' : ''}" href="#matrix" data-tg="${g}" data-tm="${m.id}" data-s="${c.sev}" data-top="${hot ? 1 : 0}" aria-label="${esc(gname(g))} · ${esc(m.cn)} · ${SEVCN[c.sev - 1]}${hot ? '，前三大痛点' : ''}，跳到矩阵查看"></a></td>`; }).join('')}</tr>`).join('\n')}
</tbody></table>${LEGEND}`;
}

function mxDetailHTML(g, mid) {
  const c = D[g].cells[mid], m = M.find((x) => x.id === mid), isTop = D[g].top3.some((t) => t.id === mid);
  return `<div class="mxd-head hd">${gicon(g, '', 40)}<div class="who"><a href="${rel}games/${g}.html#models">${esc(gname(g))}</a><span>${esc(m.cn)} · ${esc(m.en)}</span></div><a class="go" href="${rel}games/${g}.html#models">完整拆解 →</a></div>
<div class="mxd-sev">${sev(c.sev, true)}${isTop ? '<span class="tag acc">前三大痛点</span>' : ''}${ev('推演')}</div>
<div class="mxd-block"><span>现状</span><p>${esc(c.now)}</p></div>
<div class="mxd-block pain"><span>痛点</span><p>${esc(c.pain)}</p></div>
<div class="mxd-block dir"><span>方向</span><p>${esc(c.dir)}</p></div>`;
}

function matrix(id) {
  const data = Object.fromEntries(IDS.flatMap((g) => M.map((m) => [`${g}/${m.id}`, { g: gname(g), m: m.cn, en: m.en, s: D[g].cells[m.id].sev, top: D[g].top3.some((t) => t.id === m.id), now: D[g].cells[m.id].now, pain: D[g].cells[m.id].pain, dir: D[g].cells[m.id].dir, href: `${rel}games/${g}.html#models`, icon: `${rel}assets/icons/${g}.png` }])));
  return `<div class="mx-shell bento">
<div class="mx-topbar"><span class="tile-kicker">INTERACTIVE · 点任意一格</span>${LEGEND}</div>
<div class="mx-grid"><div class="mx"><div class="mx-swipe">← 左右滑动表格，看全 9 个模型 →</div><table id="${id}"><caption class="sr">十款游戏在九个模型上的痛点烈度，一级到三级；带圆点的是该游戏的前三大痛点</caption><thead><tr><th scope="col" class="row">游戏</th>${M.map((m) => `<th scope="col" class="col${m.id === HOTCOL ? ' hotcol' : ''}">${esc(m.s)}</th>`).join('')}</tr></thead><tbody>
${IDS.map((g) => `<tr><th scope="row" class="row"><a href="${rel}games/${g}.html#models">${gicon(g, '', 24)}<span>${esc(gname(g))}</span></a></th>${M.map((m) => { const c = D[g].cells[m.id], hot = D[g].top3.some((t) => t.id === m.id); return `<td><button type="button" class="cell${hot ? ' top' : ''}" data-s="${c.sev}" data-g="${g}" data-m="${m.id}" aria-pressed="false" aria-label="${esc(gname(g))} · ${esc(m.cn)} · ${SEVCN[c.sev - 1]}${hot ? '，前三大痛点' : ''}"></button></td>`; }).join('')}</tr>`).join('\n')}
</tbody></table></div>
<div class="mx-d" id="mxdetail" aria-live="polite">${mxDetailHTML('jackpotmaster', 'vr')}</div></div>
<div class="mx-key"><span>悬停预览 · 点击锁定 · 方向键可切换</span></div>
<script type="application/json" id="mxdata">${JSON.stringify(data).replace(/</g, '\\u003c')}</script>
</div>`;
}

function evbar(c) {
  const t = Object.values(c).reduce((a, b) => a + b, 0);
  return `<div class="evbar" role="img" aria-label="${Object.entries(c).map(([k, v]) => `${k} ${v} 格`).join('，')}">${Object.entries(c).map(([k, v]) => `<i class="e-${EVCLS[k].slice(3)}" style="width:${(v / t * 100).toFixed(2)}%"></i>`).join('')}</div>`;
}

function archetypes(full) {
  return `<div class="arch-grid">${COMMON.map((a, i) => `<article class="bento arch-card rv" style="--i:${i % 2}">
<div class="ac-top"><span class="ac-num">${pad(i + 1)} / 08</span><span class="en">${esc(a.en)}</span></div>
<h3>${esc(a.t)}</h3>
<p><b>为什么是坑：</b>${esc(a.why)}</p>
<p><b>怎么改：</b>${esc(a.how)}</p>${full ? `<p><b>做得相对好的：</b>${esc(a.best)}</p>` : ''}
<div class="gs">${a.games.map((g) => `<span>${esc(g)}</span>`).join('')}</div>
</article>`).join('')}</div>`;
}

function srcList(id) {
  const it = IT[id], list = [];
  if (it.trackViewUrl) list.push({ k: '商店', t: 'App Store 美区商店页', u: it.trackViewUrl, s: 'seller · 评分 · 版本历史' });
  if (it.sellerUrl) list.push({ k: '官方', t: '发行商官网（商店登记）', u: it.sellerUrl });
  const seen = new Set(list.map((s) => s.u.replace(/^https?:\/\/(www\.)?/, '').replace(/\/$/, '')));
  (ED.sources[id] || []).forEach((s) => { const k = s.u.replace(/^https?:\/\/(www\.)?/, '').replace(/\/$/, ''); if (!seen.has(k)) { seen.add(k); list.push(s); } });
  return `<div class="srcs">${list.map((s) => `<a href="${esc(s.u)}" target="_blank" rel="noopener noreferrer"><span class="k">${esc(s.k)}</span><span class="t"><b>${esc(s.t)}</b><span>${esc(String(s.u).replace(/^https?:\/\//, '').replace(/\/$/, ''))}</span></span></a>`).join('')}</div>`;
}
function srcListFromList(list) {
  return `<div class="srcs">${list.map((s) => `<a href="${esc(s.u)}" target="_blank" rel="noopener noreferrer"><span class="k">链接</span><span class="t"><b>${esc(s.t)}</b><span>${esc(s.s)}</span></span></a>`).join('')}</div>`;
}

// ---------- 首页 ----------
function rankChart() {
  const order = M.slice().sort((a, b) => tot[b.id] - tot[a.id]);
  return `<div class="bento rank rv"><div class="rank-head"><span>#</span><span>模型</span><span></span><span class="r">分</span><span class="r">三级 / 前三大</span></div>
${order.map((m, i) => `<div class="rank-row${m.id === HOTCOL ? ' hot' : ''}"><span class="p">${pad(i + 1)}</span><span class="n">${esc(m.cn)}<small>${esc(m.s)}</small></span><div class="rank-bar"><span class="rank-track"><i class="rank-fill" style="width:${(tot[m.id] / 30 * 100).toFixed(1)}%"></i></span></div><span class="rank-score num">${tot[m.id]}</span><span class="meta num"><b>${s3[m.id]}</b> / <b>${top[m.id]}</b></span></div>`).join('\n')}
</div>`;
}

function home() {
  rel = '';
  const vr = M.find((m) => m.id === HOTCOL);
  const statDots = IDS.map((g) => `<i class="${D[g].cells[HOTCOL].sev === 3 ? 'on' : ''}"></i>`).join('');
  const f1Tiles = IDS.map((g) => { const c = D[g].cells[HOTCOL]; return `<a class="gtile${c.sev === 3 ? ' hot' : c.sev <= 1 ? ' dim' : ''}" href="games/${g}.html#models" title="${esc(gname(g))} · ${SEVCN[c.sev - 1]}">${gicon(g, '', 34)}<b>${esc(gname(g))}</b>${sev(c.sev)}</a>`; }).join('');
  const foggTile = (g) => { const c = D[g].cells.fogg; return `<a class="gtile${c.sev === 3 ? ' hot' : c.sev <= 1 ? ' dim' : ''}" href="games/${g}.html#models" title="${esc(gname(g))} · 福格行为 ${SEVCN[c.sev - 1]}">${gicon(g, '', 30)}<b>${esc(gname(g))}</b>${sev(c.sev)}</a>`; };
  const peakRows = ENDS.map((e) => `<a class="peak-row${e.exhaust ? ' exhaust' : ''}" href="games/${e.id}.html#models" title="${esc(gname(e.id))} · 会话终点：${esc(e.end)}">${gicon(e.id, '', 22)}<span class="pn">${esc(gname(e.id))}</span><span class="pe">${esc(e.short)}</span><span class="pp">${e.exhaust ? '耗尽' : '其他'}</span></a>`).join('');

  const body = `
<section class="hero">${W(`<div class="hero-grid">
<div class="hero-copy">
  <span class="eyebrow-pill"><i></i>独立拆解 · 第三版 · ${ED.updated}</span>
  <h1>随机奖励是引擎，<br>也是<span class="grad">最大的痛点</span>。</h1>
  <p class="lede">9 个体验模型 × 42 个产品维度 × 10 款欧美头部休闲博彩游戏。${EVSUM} 个判断，逐格标注证据等级——先看热力矩阵，再读结论。</p>
  <div class="actions"><a class="btn" href="#matrix">直接看 10 × 9 矩阵 <span class="ar">↓</span></a><a class="btn ghost" href="#findings">先读三条结论</a></div>
  <div class="hero-fine"><span><b>${IDS.length}</b> 款游戏</span><span><b>${EVSUM}</b> 个判断</span><span><b>${Math.round(RATING / 1e4)} 万</b> 条美区评分</span><span><b>${EVC['核实']}</b> 格可核实</span></div>
</div>
<div class="hero-bento" aria-label="核心数据速览">
  <div class="bento hero-heat">
    <div class="tile-head"><div><span class="tile-kicker">10 × 9 · 痛点热力矩阵</span><b>哪一格最红？</b></div><a class="tile-link" href="#matrix">点格看解释 →</a></div>
    ${compactHeat()}
  </div>
  <div class="bento hero-stat hot">
    <div class="s-label"><span>最重的一格</span><span>${esc(vr.cn)}</span></div>
    <div><div class="s-num num">${tot[HOTCOL]}<small>/ 30</small></div><div class="s-dots" aria-hidden="true">${statDots}</div></div>
    <p><b>${s3[HOTCOL]} / 10</b> 款三级 · ${top[HOTCOL]} 款前三大</p>
  </div>
  <div class="bento hero-stat">
    <div class="s-label"><span>判断总数</span><span>EVIDENCE</span></div>
    <div class="s-num num" data-n="${EVSUM}">${EVSUM}</div>
    <p>核实 ${EVC['核实']} · 推演 ${EVC['推演']}<br>示意 ${EVC['示意']} · 结论 ${EVC['结论']}</p>
  </div>
  <div class="bento hero-stat">
    <div class="s-label"><span>美区评分</span><span>APP STORE</span></div>
    <div class="s-num num"><span data-n="${Math.round(RATING / 1e4)}">${Math.round(RATING / 1e4)}</span><small>万条</small></div>
    <p>10 款合计 · ${ED.retrieved} 查询</p>
  </div>
</div>
</div>`)}</section>

<section class="ev-strip" aria-label="证据等级分布">${W(`<div class="bento ev-board rv">
<div class="ev-copy"><span class="tile-kicker">EVIDENCE · 证据等级</span><h3><b class="num">${EVSUM}</b> 个判断，逐格可查。</h3><p>有公开机制或监管记录可对照的才算「核实」；其余明确标成推演、示意或结论。点开任意一格，都能看到它属于哪一档。</p></div>
<div class="ev-viz">${evbar(EVC)}<div class="evtiles">
  <div class="evtile">${ev('核实')}<b class="num">${EVC['核实']}</b><span class="d">公开机制可对照</span></div>
  <div class="evtile">${ev('推演')}<b class="num">${EVC['推演']}</b><span class="d">结构推断</span></div>
  <div class="evtile">${ev('示意')}<b class="num">${EVC['示意']}</b><span class="d">无一手数据</span></div>
  <div class="evtile">${ev('结论')}<b class="num">${EVC['结论']}</b><span class="d">每款三条铁律</span></div>
</div></div>
</div>`)}</section>

<section class="sec" id="findings">${W(`<div class="sec-head rv"><div><p class="kicker">01 · 三个横切结论</p><h2>先看这三条，<br>再进单款。</h2></div><p class="sub">三条都从 ${EVSUM} 个判断里数出来，数的是我自己标的烈度，属于推演。点进每条下面的链接能看到原始判断。</p></div>
<div class="findings">
<article class="bento finding rv">
  <div class="f-copy">
    <div class="f-index"><b>01</b><span>ISSUE 01 · ${esc(vr.en)}</span></div>
    <h3>可变比率拿了 28 分，满分 30</h3>
    <div class="f-tags"><span class="tag acc">${s3[HOTCOL]} / 10 款三级</span><span class="tag">${top[HOTCOL]} / 10 款列入前三大</span>${ev('推演')}</div>
    <p>10 款里有 ${s3[HOTCOL]} 款把「<strong>随机奖励</strong>」标成三级痛点，同样是 ${top[HOTCOL]} 款把它列进前三大。玩家连着几十转落空之后，读到的不是概率，是「被操控」。MONOPOLY GO! 的 13 连 Shutdown、Top Tycoon 的「200 转没有奖励」，都落在这一格。</p>
    <p>我的判断：这类落差多半不是概率值的问题，缺的是让落空可预期——保底、看得见的进度、下一档还差多远。</p>
    <a class="f-note" href="#matrix">在矩阵里看「变率」这一列 <span aria-hidden="true">→</span></a>
  </div>
  <div class="f-viz"><div class="viz">
    <div class="viz-head"><div><span class="tile-kicker">${esc(vr.cn)} · 10 款打分</span><div class="viz-big">${tot[HOTCOL]}<small>/ 30</small></div></div><div class="viz-side"><b>${s3[HOTCOL]} / 10</b><span>款列为三级痛点</span><b>${top[HOTCOL]} / 10</b><span>款列入前三大</span></div></div>
    <div class="gtiles ten">${f1Tiles}</div>
  </div></div>
</article>

<article class="bento finding rev rv">
  <div class="f-copy">
    <div class="f-index"><b>02</b><span>ISSUE 02 · 福格行为</span></div>
    <h3>三级的弹窗痛点，四个都在老虎机里</h3>
    <div class="f-tags"><span class="tag acc">福格行为</span><span class="tag">${FOGG_SLOT3} 款三级</span>${ev('推演')}</div>
    <p>福格行为上是三级痛点的四款——<strong>Slotomania、House of Fun、Cash Frenzy、Lotsa Slots</strong>——全是老虎机。四款转盘、骰子类最高只有二级。我的推断：老虎机的转轴本身不带进度，空档只能靠促销和活动来填，弹窗于是成了默认的填充物。</p>
    <a class="f-note" href="#matrix">在矩阵里看「福格」这一列 <span aria-hidden="true">→</span></a>
  </div>
  <div class="f-viz"><div class="viz">
    <div class="viz-head"><div><span class="tile-kicker">FOGG · 促销弹窗三级痛点</span><div class="viz-big">${FOGG_SLOT3}<small>/ ${SLOT.length}</small></div></div><div class="viz-side"><b>${FOGG_WHEEL3} / ${WHEEL.length}</b><span>转盘 · 骰子类最高只有二级</span></div></div>
    <div class="fogg-split">
      <div class="fogg-col"><div class="fogg-head"><b>老虎机</b><span class="pill hot">${FOGG_SLOT3} / ${SLOT.length} 三级</span></div><div class="gtiles">${SLOT.map(foggTile).join('')}</div></div>
      <div class="fogg-col"><div class="fogg-head"><b>转盘 · 骰子</b><span class="pill">${FOGG_WHEEL3} / ${WHEEL.length} 三级</span></div><div class="gtiles">${WHEEL.map(foggTile).join('')}</div></div>
    </div>
  </div></div>
</article>

<article class="bento finding rv">
  <div class="f-copy">
    <div class="f-index"><b>03</b><span>ISSUE 03 · 峰终定律</span></div>
    <h3>${EXHAUST} 款的会话终点，<br>是资源耗尽</h3>
    <div class="f-tags"><span class="tag acc">峰终定律</span><span class="tag">${tot.peak} / 30 分</span>${ev('推演')}</div>
    <p>峰终定律这一格里，10 款有 ${EXHAUST} 款的「终」写的是余额、骰子或体力耗尽。耗尽是付费意愿最高的一刻，所以没人愿意在它前面放东西。10 款里我给的方向是同一个：<strong>先结算今天的收获，再给一条免费路，商店排第三。</strong></p>
    <a class="f-note" href="#matrix">在矩阵里看「峰终」这一列 <span aria-hidden="true">→</span></a>
  </div>
  <div class="f-viz"><div class="viz">
    <div class="viz-head"><div><span class="tile-kicker">PEAK–END · 会话的「终」</span><div class="viz-big">${EXHAUST}<small>/ 10</small></div></div><div class="viz-side"><b>耗尽</b><span>余额 · 金币 · 骰子 · 转数</span></div></div>
    <div class="peak-list">${peakRows}</div>
    <div class="steps-mini"><span>先结算今日收获</span><i>→</i><span>再给一条免费路</span><i>→</i><span>商店排第三</span></div>
  </div></div>
</article>
</div>`)}</section>

<section class="sec" id="matrix">${W(`<div class="sec-head rv"><div><p class="kicker">02 · 全局扫描</p><h2>十款 × 九格，<br>哪一格最重？</h2></div><p class="sub">行是游戏，列是模型。颜色越红烈度越高，带圆点的是该款前三大痛点。悬停或点击任意一格，右边会显示那一格的现状、痛点和改法。</p></div>
${matrix('mx-home')}`)}</section>

<section class="sec" id="games">${W(`<div class="sec-head rv"><div><p class="kicker">03 · 逐款拆解</p><h2>每一款，一张体检卡。</h2></div><p class="sub">评分与版本来自 App Store 美区，${ED.retrieved} 查询。底部九格是九个模型的烈度：红是三级、白是二级、空心是一级。点任意一张看完整拆解。</p></div>
<div class="game-grid">${IDS.map((g, i) => { const d = D[g], it = IT[g]; return `<a class="bento gamecard rv" href="games/${g}.html" style="--i:${i % 2};--g:${gcolor(g)}">
  <div class="gc-top"><span class="gc-icon">${gicon(g, '', 62)}</span><span class="gc-meta"><span class="idx">${pad(i + 1)} / 10</span><span class="dev">${esc(d.dev)} · ${esc(d.type)}</span></span><span class="gc-rate"><b>${it.averageUserRating ? '★ ' + it.averageUserRating.toFixed(2) : '—'}</b>${it.userRatingCount ? wan(it.userRatingCount) + '条评分' : ''}</span></div>
  <div class="gc-body"><div class="gc-title"><h3>${esc(gname(g))}</h3><span class="gc-arrow" aria-hidden="true">↗</span></div><p class="gc-verdict">${esc(d.verdict)}</p></div>
  <div class="gc-foot"><span class="gc-sev"><span class="sevstrip" role="img" aria-label="九个模型的烈度：${M.map((m) => m.s + SEVCN[d.cells[m.id].sev - 1]).join('，')}">${M.map((m) => `<i data-s="${d.cells[m.id].sev}"></i>`).join('')}</span><small>9 模型烈度</small></span><span class="gc-hot"><span>Top 3 · ${esc(d.top3.map((t) => t.t).join(' / '))}</span></span></div>
</a>`; }).join('\n')}</div>`)}</section>

<section class="sec" id="common">${W(`<div class="sec-head rv"><div><p class="kicker">04 · 八个跨游戏原型</p><h2>反复出现的坑，<br>跨游戏看。</h2></div><p class="sub">同一类问题在四到五款里都出现过。每一款游戏页只讲它自己，这一节讲它们共用的部分。</p></div>${archetypes(false)}
<p class="mt-32"><a class="btn ghost" href="compare.html#common">看八个原型的完整改法与整版看板 <span class="ar">→</span></a></p>`)}</section>

<section class="sec" id="how">${W(`<div class="sec-head rv"><div><p class="kicker">05 · 怎么读</p><h2>三步，十分钟读完重点。</h2></div></div>
<div class="how-grid">
  <div class="bento how-card rv"><span class="hn">1</span><div class="hc"><h3>先读每款的一句话结论</h3><p>游戏页最上面那句。它回答的是「这款游戏的结构是什么、最该先改哪一件事」。</p></div></div>
  <div class="bento how-card rv" style="--i:1"><span class="hn">2</span><div class="hc"><h3>再点最红的那个模型</h3><p>九个模型里烈度最高的那一个，默认已经替你选好。每格都分现状、痛点、方向，下面还收着具体的机制、交互和指标。</p></div></div>
  <div class="bento how-card rv" style="--i:2"><span class="hn">3</span><div class="hc"><h3>最后看整版看板</h3><p>每款 8 张 1920×1080 的手绘看板，按产品、系统、运营、交互四个岗位排。想核对我的依据，去「方法与来源」。</p></div></div>
</div>
<div class="how-foot"><a class="btn" href="method.html">我用了什么数据，哪些没核实 <span class="ar">→</span></a><span class="small">全站共 ${EVSUM} 个判断 · 证据分级逐格可查 · 最后更新 ${ED.updated}</span></div>`)}</section>

<section class="cta-wrap">${W(`<div class="bento cta-panel rv">
<div><p class="kicker">继续往下看</p><h2>十款放在一起，差在哪？</h2><p>横向对照页把 9 个模型总分、10 × 9 矩阵、8 个跨游戏原型和 3 张总图放在同一屏里。</p></div>
<div class="actions"><a class="btn" href="compare.html">打开横向对照 <span class="ar">→</span></a><a class="btn ghost" href="method.html">方法与来源</a></div>
</div>`)}</section>`;
  return shell({ title: '休闲博彩拆解 · 10 款游戏 × 9 个模型 × 42 个维度', desc: '用 9 个体验模型和 42 个产品维度拆 10 款欧美休闲博彩游戏，430 个判断逐格标注证据等级。', body, active: 'games', rel: '' });
}

// ---------- 横向对照 ----------
function compare() {
  rel = '';
  const extraLenses = ED.lenses.filter((l) => l.en2).length;
  const board = (l, d, t, cap) => `<figure class="board rv"><button type="button" data-zoom data-cap="${esc(cap)}" aria-label="放大查看：${esc(t)}">${tw(`assets/boards/${l}.webp`, `assets/boards/${d}.webp`, 1920, 1080, t)}</button><figcaption><div class="l1"><h4>${esc(t)}</h4></div><div class="l2">${esc(cap)}</div></figcaption></figure>`;
  const body = `
<section class="page-hero">${W(`<nav class="crumbs" aria-label="面包屑"><a href="index.html">首页</a><i>/</i><span>横向对照</span></nav>
<p class="kicker">COMPARE · 横向对照</p>
<h1>把 10 款，<br><span class="grad">放在一张表里。</span></h1>
<p class="lede">单款页面回答「它是什么」。这一页回答「它们像在哪、差在哪」：九个模型的总分、10 × 9 的矩阵、八个跨游戏的原型，最后是我用来核对这些结论的 20 个思维模型。</p>
<div class="hero-chips"><span class="chip"><b>9</b> 个模型</span><span class="chip"><b>8</b> 个跨游戏原型</span><span class="chip"><b>3</b> 张总图</span><span class="chip"><b>20 + ${extraLenses}</b> 个思维模型</span><span class="chip"><b>${EVSUM}</b> 个判断</span></div>`)}</section>

<section class="sec" id="totals">${W(`<div class="sec-head rv"><div><p class="kicker">01 · 模型总分</p><h2>引擎最重，社交最轻。</h2></div><p class="sub">每个模型在 10 款上的烈度合计，满分 30。持续动机只有 ${tot.sdt} 分：不是这类游戏社交做得好，是玩家对它没有期待。</p></div>
<div class="totals-grid">
  <div class="bento totals-copy rv">
    <div><span class="tile-kicker">TOTAL PAIN SCORE · 满分 30</span><h3>可变比率 ${tot[HOTCOL]} 分，<br>最后一名 ${tot.sdt} 分。</h3><p>九个模型里，只有可变比率拿到 ${s3[HOTCOL]} 款三级；它被列入前三大痛点的比例也是 ${top[HOTCOL]} / 10，比最后一名高 ${tot[HOTCOL] - Math.min(...Object.values(tot))} 分。持续动机排最后：不是这类游戏社交做得好，是玩家对它没有期待。</p></div>
    <div class="big-pair"><div class="hi"><b class="num">${tot[HOTCOL]}</b><span>可变比率 · 最高</span></div><div><b class="num">${tot.sdt}</b><span>持续动机 · 最低</span></div></div>
  </div>
  ${rankChart()}
</div>`)}</section>

<section class="sec" id="matrix">${W(`<div class="sec-head rv"><div><p class="kicker">02 · 10 × 9 矩阵</p><h2>哪款在哪一格最重？</h2></div><p class="sub">行是游戏，列是模型。颜色越红烈度越高，带圆点的是该款前三大痛点。悬停或点击任意一格，右侧显示现状、痛点和改法。</p></div>${matrix('mx-compare')}`)}</section>

<section class="sec" id="common">${W(`<div class="sec-head rv"><div><p class="kicker">03 · 八个原型</p><h2>同一类坑，<br>不同的写法。</h2></div><p class="sub">八个跨游戏反复出现的模式。每张卡里放了为什么是坑、怎么改，以及相对做得好的参照。</p></div>${archetypes(true)}`)}</section>

<section class="sec" id="boards">${W(`<div class="sec-head rv"><div><p class="kicker">04 · 整版看板</p><h2>三张总图，<br>一眼看全。</h2></div><p class="sub">1920×1080，手绘风。点开看原图；浅色 / 深色主题会自动切换对应版本。</p></div>
<div class="boards">
  ${board('all-matrix-light', 'all-matrix-dark', '全景矩阵', '10 款 × 9 模型的痛点全景，红格为前三大痛点')}
  ${board('all-common-light', 'all-common-dark', '共性痛点与解法', '八个跨游戏原型，各自的代价、改法和相对做得好的一款')}
  ${board('all-tools-light', 'all-tools-dark', '42 维度工具全景地图', '四个岗位、42 个维度分别对应哪张图、哪个模型，什么时候用')}
</div>`)}</section>

<section class="sec" id="lenses">${W(`<div class="sec-head rv"><div><p class="kicker">20 + ${extraLenses} · 思维模型</p><h2>我拿它们核对结论。</h2></div><p class="sub">九个模型是用来诊断的，这 20 个是用来挑毛病的：同一个现象换一个镜头看，结论还站不站得住。最后三个是我发现原清单不够用时补的。</p></div>
<div class="lens-grid">${ED.lenses.map((l, i) => `<article class="bento lens-card rv${l.en2 ? ' extra' : ''}" style="--i:${i % 2}"><div class="lh"><span class="ln num">${pad(i + 1)}</span><h3>${esc(l.n)}<small>${esc(l.en)}${l.en2 ? ' · ' + esc(l.en2) : ''}</small></h3></div><p>${l.say}</p></article>`).join('\n')}</div>`)}</section>

<section class="cta-wrap">${W(`<div class="bento cta-panel rv"><div><p class="kicker">看单款</p><h2>想从一款游戏看起？</h2><p>首页有 10 张体检卡，每一张都直接连到那款游戏的 9 个模型与 42 个维度。</p></div><div class="actions"><a class="btn" href="index.html#games">回到 10 款游戏 <span class="ar">→</span></a><a class="btn ghost" href="method.html">方法与来源</a></div></div>`)}</section>`;
  return shell({ title: '横向对照 · 休闲博彩拆解', desc: '九个模型的总分、10×9 矩阵、八个跨游戏原型，以及用来核对结论的 20 个思维模型。', body, active: 'compare', rel: '', lightbox: true });
}

// ---------- 游戏页 ----------
function loopHTML(id) {
  const lp = ED.loops[id];
  return `<div class="bento loop-card rv">
<div class="loop-flow">${lp.steps.map((s, j) => `<div class="loop-node"><span class="lstep"><i>${j + 1}</i>STEP 0${j + 1}</span><b>${esc(s)}</b><span class="ldot" aria-hidden="true"></span></div>`).join('')}<div class="loop-node end"><span class="lstep"><i>终</i>SESSION END</span><b>${esc(lp.end)}</b><span class="ldot" aria-hidden="true"></span></div></div>
<div class="loop-after"><b>之后</b><span>${esc(lp.next)}</span></div>
<p class="small loop-cap">四个主要环节取自这款游戏的业务架构（核实），最后一格是我在峰终定律里记下的会话终点（推演）。循环图是我的示意，节点名称来自「业务架构图」那一格的模块。</p>
</div>`;
}

function roleGroups() {
  const roles = [];
  DECKS.forEach((dk) => { let r = roles.find((x) => x.role === dk.role); if (!r) { r = { role: dk.role, decks: [] }; roles.push(r); } r.decks.push(dk); });
  return roles;
}

function game(id, i) {
  rel = '../';
  const d = D[id], x = X[id], it = IT[id], g = L.GAMES[i];
  const cells = d.cells;
  const version = it.version ? `v${esc(it.version)}` : '—';
  const versionDate = it.currentVersionReleaseDate ? String(it.currentVersionReleaseDate).slice(5, 10) : '';
  const store = [
    ['美区评分', it.averageUserRating ? `<span class="star">★</span> ${it.averageUserRating.toFixed(2)} <small>${fmt(it.userRatingCount || 0)} 条评分</small>` : '—', 'rating wide'],
    ['当前版本', version, ''],
    ['首发', it.releaseDate ? String(it.releaseDate).slice(0, 10) : '—', ''],
    ['安装包', it.fileSizeBytes ? `${Math.round(it.fileSizeBytes / 1048576)} MB` : '—', ''],
    ['年龄分级', it.contentAdvisoryRating ? `${esc(it.contentAdvisoryRating)} <small>美区</small>` : '—', ''],
    ['商店页', it.trackViewUrl ? `<a href="${esc(it.trackViewUrl)}" target="_blank" rel="noopener noreferrer">App Store ↗</a>` : '—', 'wide link'],
  ].filter((s) => s[1] !== '—' || s[0] === '商店页');
  const evc = {}; Object.values(x.dims).forEach((v) => { evc[v.ev] = (evc[v.ev] || 0) + 1; });
  const roles = roleGroups();
  const board = (l, d2, t, l2, cap, extraCls) => `<figure class="board rv${extraCls || ''}"><button type="button" data-zoom data-cap="${esc(cap)}" aria-label="放大查看：${esc(t)}">${tw(`../assets/boards/${l}.webp`, `../assets/boards/${d2}.webp`, 1920, 1080, t)}</button><figcaption><div class="l1"><h4>${esc(t)}</h4>${l2}</div><div class="l2">${esc(cap)}</div></figcaption></figure>`;

  const deckGroups = roles.map((r, ri) => `<div class="deck-group"><div class="role-h rv"><span class="role-chip">ROLE 0${ri + 1}</span><h3>${esc(r.role)}</h3><span class="rh-sub">${r.decks.map((dk) => esc(dk.en)).join(' · ')}</span></div><div class="boards">${r.decks.map((dk) => board(`${nn(id)}-${dk.id}-light`, `${nn(id)}-${dk.id}-dark`, dk.label, `<span class="tags"><span class="tag">${esc(dk.role)}</span>${x.foot[dk.id].map((f) => `<span class="tag">${esc(f)}</span>`).join('')}</span>`, x.verdicts[dk.id])).join('')}</div></div>`).join('\n');

  const dimGroups = roles.map((r, ri) => {
    const cards = r.decks.flatMap((dk) => dk.cards);
    return `<div class="role-h dims-role"><span class="role-chip">${r.decks.map((z) => z.id).join(' / ')}</span><h3>${esc(r.role)} · 逐维展开</h3><span class="rh-sub">${cards.length} 个维度</span></div><div class="dim-group">${r.decks.map((dk) => dk.cards.map((c) => {
      const v = x.dims[c.k]; let svg = '';
      try { const vw = dk.layout === 'g22' ? 864 : 560, vh = dk.layout === 'g31' ? 474 : dk.layout === 'g22' ? 178 : 176; svg = `<svg class="dchart" viewBox="0 0 ${vw} ${vh}" role="img" aria-label="${esc(c.t)}示意图">${REN[c.k](v.d, vw, vh).replace(/ filter="url\(#[^)]*\)"/g, '')}</svg>`; } catch (e) { svg = `<p class="small">这一格的小图渲染失败：${esc(e.message)}</p>`; }
      return `<details class="dim"><summary><span class="n num">${esc(c.n)}</span><span class="t">${esc(c.t)}<small>${esc(c.en)} · ${esc(c.use)}</small></span><span class="r">${ev(v.ev)}</span><span class="o">${esc(v.obs)}</span></summary><div class="bd">${svg}<div class="pa"><div class="pain"><b>发现</b>${esc(v.pain)}</div><div><b>建议</b>${esc(v.act)}</div></div></div></details>`;
    }).join('')).join('')}</div>`;
  }).join('\n');

  const body = `
<nav class="subnav" aria-label="本页章节"><div class="wrap"><a href="#verdict">结论</a><a href="#loop">核心循环</a><a href="#models">9 个模型</a><a href="#dims">42 个维度</a><a href="#sources">来源</a></div></nav>

<section class="ghero">${W(`<a class="back" href="../index.html#games"><span aria-hidden="true">←</span> 10 款游戏</a>
<div class="ghero-grid">
  <div class="bento ghero-main" style="--g:${gcolor(id)}">
    <div class="gtitle"><span class="g-icon">${gicon(id, '', 128)}</span><div><p class="kicker num">${pad(i + 1)} / 10 · ${esc(d.dev)}</p><h1>${esc(g.cn)}</h1><p class="t">${esc(d.type)}</p></div></div>
    <div class="ghero-tags">${d.top3.map((t) => `<span class="tag big${t.id === d.max ? ' hot' : ''}">${t.id === d.max ? '最重 · ' : ''}${esc(t.t)}</span>`).join('')}${ev('推演')}</div>
  </div>
  <dl class="bento ghero-side">${store.map((s) => `<div class="gstat ${s[2] || ''}"><dt>${s[0]}</dt><dd class="num">${s[1]}</dd></div>`).join('')}</dl>
</div>
${it.releaseNotes ? `<p class="small g-update">最近一次更新说明（${String(it.currentVersionReleaseDate).slice(0, 10)}）：${esc(clip(it.releaseNotes, 120))}</p>` : ''}`)}</section>

<section class="sec sec-tight" id="verdict">${W(`<div class="bento strategy-card rv"><div><p class="kicker">一句话结论</p><p class="verdict">${esc(d.verdict)}</p></div><div class="strategy-line"><p class="kicker">策略主线</p><p>${esc(d.strategy_line)}</p></div></div>
<div class="order" aria-label="整改顺序">${d.order.map((o, j) => `<div class="order-step rv" style="--i:${j}"><span>${esc(o)}</span><em>第 ${['一', '二', '三', '四'][j]} 步</em></div>`).join('')}</div>`)}</section>

<section class="sec" id="loop">${W(`<div class="sec-head rv"><div><p class="kicker">核心循环</p><h2>钱和进度，<br>怎么转一圈？</h2></div><p class="sub">四个主要环节取自这款游戏的业务架构（核实），最后一格是我在峰终定律里记下的会话终点（推演）。</p></div>${loopHTML(id)}`)}</section>

<section class="sec" id="models">${W(`<div class="sec-head rv"><div><p class="kicker">9 个模型</p><h2>哪里最重，<br>先改哪里。</h2></div><p class="sub">默认打开的是烈度最高的「${esc(M.find((m) => m.id === d.max).cn)}」。每一格的烈度和改法都是我的推断；带 TOP 的是这款游戏的前三大痛点。</p></div>
<div class="models-grid">
<div class="tabs rv" role="tablist" aria-label="九个模型" aria-orientation="vertical">${M.map((m) => { const c = cells[m.id], hot = d.top3.some((t) => t.id === m.id); return `<button type="button" role="tab" id="tab-${m.id}" aria-controls="panel-${m.id}" aria-selected="${m.id === d.max}" tabindex="${m.id === d.max ? 0 : -1}" data-hot="${hot ? 1 : 0}"><span class="mn num">${m.n}</span><span class="mt-name">${esc(m.cn)}<small>${esc(m.en)}</small></span><span class="tr">${hot ? '<span class="hotflag">TOP</span>' : ''}<span class="sev" data-s="${c.sev}" aria-hidden="true"><i></i><i></i><i></i></span></span></button>`; }).join('')}</div>
<div class="panels">${M.map((m) => { const c = cells[m.id]; return `<div class="tp" role="tabpanel" id="panel-${m.id}" aria-labelledby="tab-${m.id}" tabindex="0"${m.id === d.max ? '' : ' hidden'}>
<div class="hd">${ico(m.id, 'ico')}<h3>${esc(m.cn)}</h3><span class="en num">${esc(m.en)}</span>${sev(c.sev, true)}${d.top3.some((t) => t.id === m.id) ? '<span class="tag acc">前三大痛点</span>' : ''}${ev('推演')}</div>
<div class="grid3"><div><h4>现状</h4><p>${esc(c.now)}</p></div><div class="pain"><h4>痛点</h4><p>${esc(c.pain)}</p></div><div><h4>方向</h4><p>${esc(c.dir)}</p></div></div>
<details class="fix"><summary>具体改法、交互落点与观察指标</summary><div class="bd"><div><b>机制</b>${esc(c.mech)}</div><div><b>交互</b>${esc(c.ux)}</div><div><b>指标</b>${esc(c.metric)}</div></div></details>
<div class="tp-foot"><span class="small">烈度与改法是推断 · 证据等级：推演</span><a class="f-note" href="#dims">继续看 42 个维度 <span aria-hidden="true">→</span></a></div>
</div>`; }).join('\n')}</div>
</div>`)}</section>

<section class="sec" id="dims">${W(`<div class="sec-head rv"><div><p class="kicker">42 个维度</p><h2>四个岗位，<br>各看两张。</h2></div><p class="sub">整版看板是手绘风的 1920×1080，每张放 3 到 6 个维度。往下展开是逐维的文字和矢量小图，共 ${Object.keys(x.dims).length} 格。</p></div>
${deckGroups}
<details class="more-boards rv"><summary>上一版的两张总图：9 模型诊断 + 策略拆解</summary><p class="small" style="padding:0 2px 4px">9 个模型的痛点诊断和策略拆解，${ED.updated} 之前的版本。</p><div class="boards">${board(`${nn(id)}-diag-light`, `${nn(id)}-diag-dark`, '痛点诊断', '<span class="tag">9 模型</span>', '九个模型各一格的痛点与机制')}${board(`${nn(id)}-fix-light`, `${nn(id)}-fix-dark`, '策略拆解', '<span class="tag">9 模型</span>', '每一格对应的改法、交互落点与指标')}</div></details>
<div class="dims-title"><p class="kicker">逐维展开</p><h3>点开任意一维，看小图、发现与建议。</h3></div>
${dimGroups}
<div class="mt-32">${evbar(evc)}<div class="evleg">${Object.entries(evc).map(([k, v]) => `${ev(k)} <b class="num">${v}</b> 格`).join(' · ')}</div></div>`)}</section>

<section class="sec" id="sources">${W(`<div class="sec-head rv"><div><p class="kicker">来源</p><h2>这款游戏，<br>我看了什么。</h2></div><p class="sub">商店数据是 ${ED.retrieved} 从 Apple 的 iTunes 接口取的；其余链接在 ${ED.retrieved} 逐条确认过可达。监管与诉讼记录是一手来源，媒体与攻略是二手来源。</p></div>${srcList(id)}
<p class="mt-32"><a class="btn ghost" href="../method.html">全站的证据口径与更正记录 <span class="ar">→</span></a></p>`)}</section>`;
  return shell({ title: `${g.cn} 拆解 · 9 个模型与 42 个维度`, desc: clip(d.verdict, 90), body, active: 'games', rel: '../', lightbox: true });
}

// ---------- 方法页 ----------
function method() {
  rel = '';
  const rows = IDS.map((id) => { const it = IT[id]; return `<tr><td>${esc(gname(id))}</td><td class="w">${esc(it.sellerName || '')}</td><td class="num">${it.averageUserRating ? it.averageUserRating.toFixed(2) : ''}</td><td class="num">${fmt(it.userRatingCount || 0)}</td><td class="num">v${esc(it.version || '')}<br><span class="small">${String(it.currentVersionReleaseDate || '').slice(0, 10)}</span></td><td class="num">${String(it.releaseDate || '').slice(0, 10)}</td><td>${esc(it.contentAdvisoryRating || '')}</td><td><a href="https://itunes.apple.com/lookup?id=${esc(it.trackId)}&country=us" target="_blank" rel="noopener noreferrer">lookup</a></td></tr>`; }).join('');
  const evDesc = { 核实: ['公开机制', '规则、系统、版本信息能在商店页、官方帮助中心或监管记录里对上。'], 推演: ['结构推断', '从公开信息推出结构关系，没有内部数据佐证。九个模型的烈度全部属于这一档。'], 示意: ['相对档位', '没有一手数据，数值只表示相对高低：RICE 打分、漏斗、奖励分布、概率、热力图、分群、金字塔、甘特。'], 结论: ['一句话结论', '每款「产品三条铁律」那一格，是前 11 个产品维度的归纳，不是新证据。'] };
  const body = `
<section class="page-hero">${W(`<nav class="crumbs" aria-label="面包屑"><a href="index.html">首页</a><i>/</i><span>方法与来源</span></nav>
<p class="kicker">METHOD · 方法与来源</p>
<h1>哪些是事实，<br><span class="grad">哪些是我的推断。</span></h1>
<p class="lede">这一页说清楚三件事：证据怎么分级、数据从哪来、我在过程中改错过什么。不读这一页，前面的结论只能信一半。</p>
<div class="hero-chips"><span class="chip"><b>${EVSUM}</b> 个判断</span><span class="chip"><b>${EVC['核实']}</b> 个可核实</span><span class="chip"><b>10</b> 款商店数据</span><span class="chip"><b>${ED.corrections.length}</b> 条更正记录</span></div>`)}</section>

<section class="sec" id="evidence">${W(`<div class="sec-head rv"><div><p class="kicker">01 · 证据分级</p><h2>${EVSUM} 个判断，<br>${EVC['核实']} 个能核实。</h2></div><p class="sub">每个维度格的右上角有一个角标。四种角标的含义如下，数量由 data 目录逐格统计。</p></div>
<div class="bento ev-summary rv">${evbar(EVC)}<div class="evleg">${Object.entries(EVC).map(([k, v]) => `<span>${ev(k)} <b class="num">${v}</b> 格</span>`).join('')}</div></div>
<div class="evidence-grid">${Object.entries(evDesc).map(([k, a]) => `<div class="bento evcard rv">${ev(k)}<b class="num">${EVC[k]}</b><h4>${a[0]}</h4><p>${a[1]}</p></div>`).join('')}</div>`)}</section>

<section class="sec" id="sources">${W(`<div class="sec-head rv"><div><p class="kicker">02 · 来源分层</p><h2>三个层级，<br>能用程度不同。</h2></div></div>
<div class="info-grid">
  <div class="bento info-card rv"><div class="big-ico" aria-hidden="true">1</div><h4>一手</h4><p>App Store 的 iTunes 接口（评分、版本、卖家、更新说明）；英国 ASA 的两份广告裁决；Zeroo Gravity 与 SpinX 的和解记录；各游戏的官方帮助中心与服务条款。</p></div>
  <div class="bento info-card rv" style="--i:1"><div class="big-ico" aria-hidden="true">2</div><h4>二手</h4><p>PocketGamer.biz、GameRefinery、Deconstructor of Fun、Naavik、扬帆出海、白鲸出海等行业媒体。用来定位事实，再回到一手来源核对。</p></div>
  <div class="bento info-card rv" style="--i:2"><div class="big-ico" aria-hidden="true">3</div><h4>玩家评论</h4><p>App Store 的 RSS 评论、Google Play 页面展示的评论。样本小、以近期为主，只能归纳「出现过什么抱怨」，不能代表比例。</p></div>
</div>
<p class="mt-24 small">调研简报里共 82 条来源链接，${ED.retrieved} 逐条访问：76 条正常返回，2 条拦截自动访问（AppBrain、MobileGamer.biz），4 条握手失败或拒绝（Crazy Fox FAQ 三条、Facebook 一条）。失效的没有收进这个站。</p>`)}</section>

<section class="sec" id="store">${W(`<div class="sec-head rv"><div><p class="kicker">03 · 商店数据</p><h2>10 款，${fmt(RATING)} 条美区评分。</h2></div><p class="sub">全部来自 Apple 的公开接口，${ED.retrieved} 查询。任何人点最后一列的链接都能得到同一份数据。</p></div>
<div class="bento tbl-card rv"><div class="tbl-wrap"><table class="tbl"><thead><tr><th scope="col">游戏</th><th scope="col">iOS 卖家</th><th scope="col">评分</th><th scope="col">评分数</th><th scope="col">当前版本</th><th scope="col">首发</th><th scope="col">分级</th><th scope="col">复核</th></tr></thead><tbody>${rows}</tbody></table></div></div>
<p class="mt-24 small">评分是美区、当时点的快照。值得注意的一行是 MONOPOLY GO!：美区分级 9+，内购含骰子包。这一条只是商店登记的事实，怎么解读是读者的事。</p>
<div class="bento code-card"><pre><code>curl -s "https://itunes.apple.com/lookup?id=406889139&amp;country=us" | python3 -m json.tool</code></pre></div>`)}</section>

<section class="sec" id="log">${W(`<div class="sec-head rv"><div><p class="kicker">04 · 更正记录</p><h2>我改错过什么。</h2></div><p class="sub">每一条都是先写错、后来核实改掉的。留着它们，是因为知道哪里容易错，比只看对的更有用。</p></div>
<div class="bento log-card rv">${ED.corrections.map((c) => `<div class="log"><time>${esc(c.d)}</time><p>${c.t}</p></div>`).join('')}</div>`)}</section>

<section class="sec" id="limits">${W(`<div class="sec-head rv"><div><p class="kicker">05 · 局限</p><h2>我没做的，<br>和做不到的。</h2></div></div>
<ol class="steps">
<li><div><h3>没有内部数据</h3><p>没有留存、付费、概率配置。所有数值格都是相对档位，不是实测。</p></div></li>
<li><div><h3>没有实机录屏</h3><p>做这个站的环境装不了游戏。所有界面描述来自公开截图、帮助中心与评论，没有我自己操作的录屏。要做真正的拆解，这是下一步。</p></div></li>
<li><div><h3>五款只核了身份和主要差评</h3><p>Coin Master、Slotomania、House of Fun、Lightning Link、Jackpot Master 的细规则没有逐一核实。Lightning Link 的 43 格里有 27 格是推演，是资料最弱的一款。</p></div></li>
<li><div><h3>162 张看板没有逐张目检</h3><p>自动排版检查全部通过，我抽看了约 20 张。小概率还有压字或错位。</p></div></li>
</ol>`)}</section>

<section class="sec" id="made">${W(`<div class="sec-head rv"><div><p class="kicker">06 · 怎么做的</p><h2>AI 辅助，人定标准。</h2></div></div>
<div class="two-col">
<div class="bento info-card rv"><h4>评价口径来自作者</h4><p>维度框架和评价口径是作者给的：9 个体验模型是他自己的框架，42 个维度是他按四个岗位列的清单。检索、归纳、写格子和出图由 AI 辅助完成，再由作者看结论、定取舍。每一格标了证据等级，更正记录原样保留。</p><p class="mt-16">站点的视觉规则不是凭感觉定的，下面列出每一处取自哪里，都对照过原文。</p></div>
<div class="bento tbl-card rv"><div class="tbl-wrap"><table class="tbl refs"><thead><tr><th scope="col">取自</th><th scope="col">用在哪</th><th scope="col">核对</th></tr></thead><tbody>
<tr><td>Apple Human Interface Guidelines · Typography</td><td class="w">字号档位：正文 17/22，标题一 28/34，大标题 34/41；最小 11</td><td class="w">developer.apple.com 文档数据</td></tr>
<tr><td>Open Props（GitHub）</td><td class="w">缓动曲线 ease-4、ease-out-4、ease-out-3</td><td class="w">仓库 src/props.easing.css</td></tr>
<tr><td>WAI-ARIA Authoring Practices（w3c/aria-practices）</td><td class="w">选项卡的方向键、Home / End、aria-selected、aria-controls</td><td class="w">w3.org 规范页</td></tr>
<tr><td>WCAG 2.2 · 1.4.11 非文本对比度</td><td class="w">焦点环与状态标记按 3:1 做对比</td><td class="w">w3.org 理解文档</td></tr>
</tbody></table></div></div>
</div>
<p class="mt-32 small">GitHub 上按 star 检索了设计规范与组件类仓库（检索词 design-system、ui-components、component-library、ui-kit、design-tokens、ui-library 等 7 个 topic，去重后 529 个，${ED.retrieved}）。前 60 名里以 React / Vue 组件库为主，和这个纯静态站直接相关的只有令牌与规范层面的少数几项，所以只取了上面四条，没有硬凑。</p>`)}</section>

<section class="sec" id="reading">${W(`<div class="sec-head rv"><div><p class="kicker">07 · 延伸阅读</p><h2>想自己拆，<br>可以从这里开始。</h2></div></div>${srcListFromList(ED.readings)}`)}</section>`;
  return shell({ title: '方法与来源 · 休闲博彩拆解', desc: '证据怎么分级、数据从哪来、改错过什么、没做到什么。', body, active: 'method', rel: '' });
}

// ---------- 验证页 ----------
function verify() {
  rel = '';
  const check = (n, title, tag, verify, fail, extra) => `<article class="bento check-card rv"><span class="cn num">${n}</span><div><div class="ch"><h3>${title}</h3><span class="tag acc">${tag}</span></div><div class="cbody" style="margin-top:12px"><div><b>验证：</b>${verify}</div><div class="fail"><b>不成立时：</b>${fail}</div></div></div>${extra || ''}</article>`;
  const body = `
<section class="page-hero">${W(`<nav class="crumbs" aria-label="面包屑"><a href="index.html">首页</a><i>/</i><span>怎么验证</span></nav>
<p class="kicker">VERIFY · 最后一页</p>
<h1>这个站值不值得做，<br><span class="grad">怎么验。</span></h1>
<p class="lede">做它花了时间，所以得说清楚：它解决谁的问题、怎么知道解决了、数据错了怎么发现。下面五条，每条都给了能真的去做一遍的方法，不是口号。</p>
<div class="hero-chips"><span class="chip"><b>6</b> 个可验证假设</span><span class="chip"><b>2</b> 段可复现命令</span><span class="chip"><b>3</b> 条下线底线</span></div>`)}</section>

<section class="sec" id="value">${W(`<div class="sec-head rv"><div><p class="kicker">01 · 价值</p><h2>它到底对谁有用？</h2></div></div>
<div class="check-grid">
${check('01', '假设：能在面试或评审里当证据用', '价值假设 A', '把链接发给 3 位做过社交博彩或座舱交互的从业者，只问一句：「看完五分钟，你能说出哪一款最该先改哪一件事吗？」3 人里至少 2 人答对，说明首页的三个结论和每款的一句话结论成立。', '说明结论埋得深，回头改首页，不加内容。')}
${check('02', '假设：结论经得起同行挑错', '价值假设 B', '请 1 位做过这类产品的策划，在「方法与来源」和任意两款游戏页上，把他认为判断错的格子标出来。错格超过 10%，回到数据重标那一批烈度。', '错的多半是推演格，不是核实格。那就把错的那类从「推演」降为「示意」。')}
${check('03', '假设：比直接看 162 张图更快', '必要性', '找 2 个没看过的人。一个人给压缩包，一个人给这个站，问同一个问题：「哪四款的弹窗问题最严重？」记各自用时。用站的人中位用时不到用图的一半，这个站才有必要存在。', '删掉站，只留图。')}
</div>`)}</section>

<section class="sec" id="data">${W(`<div class="sec-head rv"><div><p class="kicker">02 · 数据</p><h2>数字错了，<br>怎么发现？</h2></div></div>
<div class="check-grid">
<article class="bento check-card rv"><span class="cn num">04</span><div><div class="ch"><h3>商店数据：一条命令复现</h3><span class="tag acc">可复现</span></div><div class="cbody" style="margin-top:12px"><div style="grid-column:1 / -1"><b>验证：</b>「方法与来源」页的商店表，最后一列每一行都是 iTunes 接口的原始链接。点开得到的评分、版本、卖家，和页面上的不一致，就是页面错了。</div></div></div>
<pre><code>for id in 406889139 1621328561 1574142720 6739124364 586634331 1578212119 1404165333 1356045010 1243005112 447553564; do
  curl -s "https://itunes.apple.com/lookup?id=$id&amp;country=us" | python3 -c "import json,sys;r=json.load(sys.stdin)['results'][0];print(r['trackName'],r['sellerName'],r['averageUserRating'],r['userRatingCount'],r['version'])"
done</code></pre></article>
<article class="bento check-card rv"><span class="cn num">05</span><div><div class="ch"><h3>证据角标：逐格可数</h3><span class="tag acc">可复现</span></div><div class="cbody" style="margin-top:12px"><div style="grid-column:1 / -1"><b>验证：</b>首页写的「${EVC['核实']} 核实 · ${EVC['推演']} 推演 · ${EVC['示意']} 示意 · ${EVC['结论']} 结论」是从 data/dims 目录的 10 份文件里数出来的，不是手填的。</div></div></div>
<pre><code>python3 - &lt;&lt;'PY'
import json, glob, collections
c = collections.Counter()
for f in glob.glob('data/dims/*.json'):
    for v in json.load(open(f, encoding='utf-8'))['dims'].values():
        c[v['ev']] += 1
print(dict(c))
PY</code></pre></article>
<article class="bento check-card rv"><span class="cn num">06</span><div><div class="ch"><h3>持续有效：每月复查一次</h3><span class="tag acc">有效期</span></div><div class="cbody" style="margin-top:12px"><div style="grid-column:1 / -1"><b>验证：</b>商店数据每天在变，Top Tycoon 的卖家名就在这两周里换过一次。每月 1 日重跑上面的命令，有差异就更新页面并在更正记录里加一行。三个月没人复查，这个站的商店数据就该标「过期」。</div></div></div></article>
</div>`)}</section>

<section class="sec" id="floor">${W(`<div class="sec-head rv"><div><p class="kicker">03 · 底线</p><h2>什么情况下，<br>我会把它下掉。</h2></div></div>
<ol class="steps">
<li><div><h3>同行挑出的错格超过 10%</h3><p>先下线对应游戏页，重标后再上。</p></div></li>
<li><div><h3>有人指出某条事实错了</h3><p>在更正记录里公开改，不悄悄改。</p></div></li>
<li><div><h3>它被当成了官方或内部资料</h3><p>页脚的免责声明不够的话，加到每页开头。</p></div></li>
</ol>`)}</section>

<section class="cta-wrap">${W(`<div class="bento cta-panel rv"><div><p class="kicker">回到站内</p><h2>先看数据，再下判断。</h2><p>全部 430 个判断、证据分级与更正记录都在站内，可逐格核对。</p></div><div class="actions"><a class="btn" href="index.html#matrix">打开 10 × 9 矩阵 <span class="ar">→</span></a><a class="btn ghost" href="method.html">方法与来源</a></div></div>`)}</section>`;
  return shell({ title: '怎么验证 · 休闲博彩拆解', desc: '这个站的价值假设、数据的复现方法，以及什么情况下应该下线。', body, active: 'verify', rel: '' });
}

// ---------- 写出 ----------
fs.mkdirSync(`${OUT}/games`, { recursive: true });
const put = (f, h) => fs.writeFileSync(`${OUT}/${f}`, humanize(h));
put('index.html', home());
put('compare.html', compare());
IDS.forEach((id, i) => put(`games/${id}.html`, game(id, i)));
put('method.html', method());
put('verify.html', verify());
fs.copyFileSync(`${SRC}/style.css`, `${OUT}/assets/style.css`);
fs.copyFileSync(`${SRC}/app.js`, `${OUT}/assets/app.js`);
console.log(`写出 ${4 + IDS.length} 个页面 · 判断 ${EVSUM}（${Object.entries(EVC).map(([k, v]) => k + ' ' + v).join(' / ')}）· 评分合计 ${fmt(RATING)} · 模型总分 ${M.map((m) => m.s + tot[m.id]).join(' ')}`);
