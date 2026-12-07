/* 一年级 P0/P1 修复验收：Node 模拟 DOM，逐项对照修复指令验收清单 */
global.window = global;
var mem = {};
global.localStorage = {
  getItem: function (k) { return Object.prototype.hasOwnProperty.call(mem, k) ? mem[k] : null; },
  setItem: function (k, v) { mem[k] = String(v); },
  removeItem: function (k) { delete mem[k]; }
};
global.setTimeout = function (fn) { fn(); return 0; };
global.clearTimeout = function () { };
global.scrollTo = function () { };
global.speechSynthesis = {
  speak: function () { }, cancel: function () { }, getVoices: function () { return []; },
  onvoiceschanged: null
};
global.SpeechSynthesisUtterance = function (t) { this.text = t; };

var screens = [], matchItems = [];
function El(id) {
  this.id = id; this.dataset = {}; this.style = {}; this._html = ''; this.textContent = '';
  this.disabled = false; this.handlers = {}; this.parentNode = null;
  var self = this;
  this.classList = {
    s: {},
    add: function (c) { this.s[c] = 1; }, remove: function (c) { delete this.s[c]; },
    contains: function (c) { return !!this.s[c]; },
    toggle: function (c) { if (this.s[c]) delete this.s[c]; else this.s[c] = 1; }
  };
}
El.prototype.getAttribute = function (k) {
  var v = this.dataset[k];
  return (v === undefined || v === null) ? null : String(v);
};
El.prototype.setAttribute = function (k, v) { this.dataset[k] = String(v); };
El.prototype.appendChild = function (c) { c.parentNode = this; return c; };
El.prototype.remove = function () { };
El.prototype.addEventListener = function (type, fn) { (this.handlers[type] = this.handlers[type] || []).push(fn); };
function syncMatch() {
  matchItems = [];
  var html = get('game-body')._html || '';
  var re = /<button class="match-item" data-side="([LR])" data-en="([^"]+)"/g, m;
  while ((m = re.exec(html))) {
    var e = new El('match-' + m[1] + '-' + m[2]);
    e.dataset['data-side'] = m[1]; e.dataset['data-en'] = m[2];
    e.classList.add('match-item');
    matchItems.push(e);
  }
}
Object.defineProperty(El.prototype, 'innerHTML', {
  get: function () { return this._html; },
  set: function (v) {
    this._html = String(v);
    if (this.id === 'game-body') syncMatch();
    var re = /<([a-z]+)\b([^>]*)>/gi, m, mm;
    while ((mm = re.exec(this._html))) {
      var idm = mm[2].match(/id="([^"]+)"/), clm = mm[2].match(/class="([^"]+)"/);
      if (idm && clm) {
        var e = get(idm[1]);
        clm[1].split(/\s+/).forEach(function (c) { e.classList.add(c); });
      }
    }
  }
});
function closestFrom(o, sel) {
  var parts = String(sel).split(',');
  for (var i = 0; i < parts.length; i++) {
    var s = parts[i].trim();
    if (s.charAt(0) === '[') {
      var key = s.slice(1, -1);
      if (o.getAttribute(key) !== null) return o;
    } else if (s.charAt(0) === '.') {
      if (o.classList.contains(s.slice(1))) return o;
    }
  }
  return null;
}
El.prototype.closest = function (sel) { return closestFrom(this, sel); };
El.prototype.querySelectorAll = function (sel) {
  if (this.id === 'game-body' && /match-item/.test(sel)) {
    if (sel.indexOf('data-side="L"') >= 0) return matchItems.filter(function (x) { return x.dataset['data-side'] === 'L'; });
    if (sel.indexOf(':not(.matched)') >= 0) return matchItems.filter(function (x) { return !x.classList.contains('matched'); });
    return matchItems.slice();
  }
  return [];
};
El.prototype.querySelector = function (sel) { return this.querySelectorAll(sel)[0] || null; };
var docHandlers = [];
function fireDoc(target) { docHandlers.forEach(function (fn) { fn({ target: target }); }); }
var els = {};
function get(id) {
  if (!els[id]) { els[id] = new El(id); if (id !== 'app' && id !== 'body') els[id].parentNode = get('app'); }
  return els[id];
}
global.document = {
  getElementById: get,
  createElement: function (t) { return new El(t); },
  body: new El('body'),
  addEventListener: function (type, fn) { if (type === 'click') docHandlers.push(fn); },
  querySelectorAll: function (sel) {
    if (sel === '.screen') return screens;
    if (sel === '.speaking') return [];
    if (sel === '.match-item:not(.matched)') return matchItems.filter(function (x) { return !x.classList.contains('matched'); });
    if (sel === '.match-item[data-side="L"]') return matchItems.filter(function (x) { return x.dataset['data-side'] === 'L'; });
    if (sel === '.match-item') return matchItems;
    return [];
  },
  querySelector: function () { return null; }
};
for (var si = 0; si < 10; si++) { var sc = new El('screen' + si); screens.push(sc); }
require('./data.js');
require('./app.js');

var pass = 0, fail = 0;
function ok(cond, name, extra) {
  if (cond) { pass++; console.log('PASS  ' + name); }
  else { fail++; console.log('FAIL  ' + name + (extra ? ' :: ' + extra : '')); }
}
function state() { return JSON.parse(mem['englishQuest_v3'] || '{}'); }
function html() { return get('game-body')._html || ''; }
function fire(id, target) {
  var el = get(id), hs = el.handlers.click || [];
  hs.forEach(function (fn) { fn({ target: target }); });
}
function mk(attrs, classes) {
  var o = new El('fake');
  o.dataset = attrs;
  (classes || []).forEach(function (c) { o.classList.add(c); });
  return o;
}
function gotoUnit(uid) { fire('map-path', mk({ 'data-unit': uid }, ['island'])); }
function startLevel(key) {
  ['result-line', 'result-title', 'result-stars'].forEach(function (id) { get(id).textContent = ''; });
  fire('level-grid', mk({ 'data-level': key }, ['level-card']));
}
function ansList() {
  var out = [], re = /data-ans="([^"]*)"/g, m;
  while ((m = re.exec(html()))) out.push(m[1]);
  return out;
}
function speakList() {
  var out = [], re = /data-speak="([^"]*)"/g, m;
  while ((m = re.exec(html()))) out.push(m[1]);
  return out;
}
function clickAns(a) { fire('game-body', mk({ 'data-ans': a }, ['opt-btn'])); }
function clickMatch(side, en) {
  var item = matchItems.filter(function (x) {
    return x.dataset['data-side'] === side && x.dataset['data-en'] === en;
  })[0];
  if (item) fire('game-body', item);
}
function answerCurrent(correct, firstWrong) {
  var h = html(), ans = ansList(), sp = speakList(), right = null;
  if (/第 \d+\/\d+ 轮/.test(h)) {
    var left = matchItems.filter(function (x) { return x.dataset['data-side'] === 'L'; });
    var rightItems = matchItems.filter(function (x) { return x.dataset['data-side'] === 'R'; });
    if (firstWrong && left.length && rightItems.length) {
      clickMatch('L', left[0].dataset['data-en']);
      var bad = rightItems.filter(function (x) { return x.dataset['data-en'] !== left[0].dataset['data-en']; })[0];
      if (bad) clickMatch('R', bad.dataset['data-en']);
    }
    left.forEach(function (l) { clickMatch('L', l.dataset['data-en']); clickMatch('R', l.dataset['data-en']); });
    return;
  }
  if (/听一听，选出正确的字母/.test(h)) right = (sp[0] || '').toLowerCase();
  else if (/这个词的首字母/.test(h)) right = (sp[0] || '').charAt(0).toLowerCase();
  else if (/听上句，选出正确的下句/.test(h)) {
    // 提示中文里含「→ 英文下句（中文）」，从箭头后取英文下句作为正确答案
    var zhm = h.match(/id="next-zh"[^>]*>([^<]*→[^<]*)<\/div>/);
    if (zhm) {
      var seg = zhm[1].split('→')[1] || '';
      var enm = seg.match(/[A-Za-z][A-Za-z',.!? ]*/);
      if (enm) right = enm[0].trim();
    }
  }
  else if (/听句子/.test(h)) {
    var full = sp[0] || '', m = h.match(/<div class="q-text">([\s\S]*?)<\/div>/);
    if (m) {
      var parts = m[1].split(/<span class="blank">___<\/span>/);
      var pre = parts[0].replace(/<[^>]*>/g, ''), post = (parts[1] || '').replace(/<[^>]*>/g, '');
      right = full.slice(pre.length, full.length - post.length).trim();
    }
  } else if (/选出你听到的单词/.test(h)) right = sp[0] || '';
  else if (/看图，选出正确的英文单词/.test(h)) right = sp[0] || '';
  if (!right) right = ans[0];
  if (firstWrong) {
    var wrong = ans.filter(function (a) { return a !== right; })[0];
    if (wrong) clickAns(wrong);
  }
  clickAns(right);
}
function runLevel(correctAll, firstWrongAt) {
  var n = parseInt((get('progress-count').textContent || '0/0').split('/')[1], 10), guard = 0;
  while (guard++ < 60) {
    var cur = parseInt((get('progress-count').textContent || '0/0').split('/')[0], 10);
    if (cur > n || /闯关完成|首次答对|复习完成/.test(get('result-title').textContent || '')) break;
    answerCurrent(correctAll, firstWrongAt === cur - 1);
    if ((get('progress-count').textContent || '') === n + '/' + n && /闯关完成|首次答对|复习完成/.test(get('result-line').textContent || '')) break;
    if (guard > 1 && (get('progress-count').textContent || '') === n + '/' + n) {
      // 最后一题完成后 result 页出现，progress-count 停在 n/n
      if (/首次答对|复习完成/.test(get('result-line').textContent || '')) break;
    }
  }
  return get('result-line').textContent || '';
}

console.log('=== 一年级 P0/P1 验收 ===');

// 初始状态
ok(/0 XP/.test(get('home-stats')._html), '首页显示 XP', get('home-stats')._html);
ok(/连续 0 天/.test(get('home-stats')._html), '首页显示打卡天数');
fire('btn-start', mk({}, []));
gotoUnit('u2'); fireDoc(mk({ 'data-go': 'parent' }, ['nav-chip']));
ok(/词 0\/23/.test(get('parent-progress')._html), '家长页未玩过的 U2 词数 0', get('parent-progress')._html);
gotoUnit('u4'); fireDoc(mk({ 'data-go': 'parent' }, ['nav-chip']));
ok(/词 0\/15/.test(get('parent-progress')._html), '家长页未玩过的 U4 词数 0', get('parent-progress')._html);
gotoUnit('u1');
ok(get('word-cards')._html.indexOf('wc-check') < 0, '没玩过的词卡没有 ✓');
ok(/book-pic/.test(get('word-cards')._html) && /pics\//.test(get('word-cards')._html), '词卡使用课本原图而不是孤立 emoji');
ok(/book-pic[\s\S]{0,120}pics\/|scene-word/.test(get('word-cards')._html), '虚词卡用课本场景图/文字卡，不用 emoji 猜图');

// 打卡
fire('btn-checkin', mk({}, []));
ok(/5 XP/.test(get('home-stats')._html), '打卡后首页 XP 同步 +5', get('home-stats')._html);
ok(state().streak === 1, '连续打卡天数写入存档');

// 数据层
var D = global.GAME_DATA;
ok(D.letters.filter(function (l) { return l.lower === 'k'; })[0].examples[0] === 'Ken', '字母表 K 与词卡 Ken 统一');
ok(D.letters.filter(function (l) { return l.lower === 'l'; })[0].examples[0] === 'Lily', '字母表 L 与词卡 Lily 统一');
var texts = D.units[0].sentences.map(function (s) { return s.text.replace('___', s.answer); }).join(' | ');
ok(/Good morning/.test(texts), '句型含 Good morning');
ok(/Thank you/.test(texts), '句型含 Thank you');
ok(/Goodbye/.test(texts), '句型含 Goodbye');

// 字母关（P0-1）
startLevel('spell');
ok(!/拼出这个单词|word-slots|letter-tile/.test(html()), '字母关不再出现整词拼写/空格瓦');
ok(/听一听，选出正确的字母|首字母/.test(html()), '字母关只考字母名/音与首字母');
var letterRes = runLevel(true);
ok(/首次答对 \d+\/\d+/.test(letterRes), '字母关可完成', letterRes);
ok(/首次答对 6\/6/.test(letterRes), '字母关 6 题全对', letterRes);

// 句型关（P1-3）
gotoUnit('u1'); startLevel('sentence');
console.log('  [debug] sentence progress = ' + get('progress-count').textContent + ', data sentences=' + global.GAME_DATA.units[0].sentences.length + ', unit=' + get('unit-title').textContent);
ok(/听句子/.test(html()) && /提示中文/.test(html()), '句型题有发音按钮与中文提示开关');
ok(/class="q-zh hidden"/.test(html()), '中文翻译默认隐藏');
get('sent-hint').onclick();
ok(!get('sent-zh').classList.contains('hidden'), '点提示后中文显示');
var sentSeen = [], sentGuard = 0;
while (sentGuard++ < 20) {
  sentSeen.push((speakList()[0] || ''));
  var before = get('progress-count').textContent;
  answerCurrent(true);
  if (/首次答对/.test(get('result-line').textContent || '')) break;
}
ok(sentSeen.some(function (t) { return /Good morning/.test(t); }), '句型题实际考到 Good morning');
ok(sentSeen.some(function (t) { return /Thank you/.test(t); }), '句型题实际考到 Thank you');
ok(sentSeen.some(function (t) { return /Goodbye/.test(t); }), '句型题实际考到 Goodbye');
ok(/首次答对 (\d+)\/\1/.test(get('result-line').textContent), '句型关全部题首次答对全过', get('result-line').textContent);
// 给上句选下句题型
ok((global.GAME_DATA.dialogPairs || []).length >= 6, '课本对话问答对数据齐全');
ok(state().stickers.length > 0, '三星通关获得贴纸');

// 听音选图：选项首字母唯一 + 首次答对真实性
gotoUnit('u1'); startLevel('listen');
var allInitialUnique = true, fullNamesSeen = false, seenQs = 0, guard = 0;
while (guard++ < 30) {
  if (/class="opt-name"/.test(html())) fullNamesSeen = true;
  var av = ansList();
  if (av.length >= 2) {
    var ini = av.map(function (a) { return a.charAt(0).toLowerCase(); });
    if (new Set(ini).size !== ini.length) allInitialUnique = false;
    seenQs++;
  }
  answerCurrent(true, seenQs === 1); // 第一题先点错再点对
  if (/首次答对/.test(get('result-line').textContent || '')) break;
}
ok(allInitialUnique, '同一题 4 个选项首字母不重复');
ok(fullNamesSeen, '人名选项显示全名而非只有首字母');
var lres = get('result-line').textContent;
ok(/首次答对 18\/19/.test(lres), '点错一次后首次答对不是满分', lres);
ok(/错 1 题/.test(lres), '错题数正确统计', lres);
ok(/★☆/.test(get('result-stars').textContent), '1 错得 2 星（全站统一规则）', get('result-stars').textContent);
ok(/XP/.test(lres), '结算显示 XP', lres);

// 配对 5 轮 + 吞点击
gotoUnit('u1'); startLevel('match');
ok(/第 1\/5 轮/.test(html()), '配对从第 1/5 轮开始', html().slice(0, 160));
ok(get('progress-count').textContent === '1/5', '配对共 5 轮');
var mguard = 0, matchedCount = 0;
while (mguard++ < 10) {
  var h = html();
  var left = matchItems.filter(function (x) { return x.dataset['data-side'] === 'L'; });
  var bad = matchItems.filter(function (x) { return x.dataset['data-side'] === 'R' && x.dataset['data-en'] !== left[0].dataset['data-en']; })[0];
  clickMatch('L', left[0].dataset['data-en']);
  var selBefore = 0, selAfter = 0;
  if (mguard === 1) {
    selBefore = matchItems.filter(function (x) { return x.classList.contains('selected'); }).length;
    clickMatch('R', bad.dataset['data-en']);
    selAfter = matchItems.filter(function (x) { return x.classList.contains('selected'); }).length;
    ok(selBefore === 1 && selAfter === 1, '配对点错后保留左侧选中，不吞点击');
    clickMatch('L', left[0].dataset['data-en']);
  }
  clickMatch('R', left[0].dataset['data-en']);
  matchedCount += left.length;
  left.slice(1).forEach(function (l) { clickMatch('L', l.dataset['data-en']); clickMatch('R', l.dataset['data-en']); });
  if (/首次答对/.test(get('result-line').textContent || '')) break;
}
ok(matchedCount === 20, '5 轮共配对 20 组（覆盖全部 19 词）', String(matchedCount));
ok(/首次答对 4\/5/.test(get('result-line').textContent),
   '配对按整轮判定：首轮故意点错后为 4/5（不是按每对计数）', get('result-line').textContent);

// Boss / 总复习：不放回 + 配对轮
gotoUnit('u1'); startLevel('boss');
var bossCount = parseInt(get('progress-count').textContent.split('/')[1], 10);
ok(bossCount === 10, 'Boss 共 10 题', String(bossCount));
var bossWords = [], bguard = 0;
while (bguard++ < 15) {
  var sp = speakList();
  if (sp.length) bossWords.push(sp[0]);
  if (/第 1\/1 轮/.test(html())) break;
  answerCurrent(true);
}
ok(/第 1\/1 轮/.test(html()), 'Boss 含 1 轮配对');
var uniq = new Set(bossWords.map(function (w) { return w.toLowerCase(); }));
ok(uniq.size === bossWords.length, 'Boss 选择题不放回，每词最多 1 次', bossWords.join(','));

gotoUnit('u1'); startLevel('review');
var revCount = parseInt(get('progress-count').textContent.split('/')[1], 10);
ok(revCount === 15, '总复习共 15 题', String(revCount));
var revWords = [], rguard = 0;
while (rguard++ < 20) {
  var sp2 = speakList();
  if (sp2.length) revWords.push(sp2[0]);
  if (/第 1\/1 轮/.test(html())) break;
  answerCurrent(true);
}
ok(/第 1\/1 轮/.test(html()), '总复习含 1 轮配对');
ok(new Set(revWords.map(function (w) { return w.toLowerCase(); })).size === revWords.length, '总复习不放回抽样', revWords.join(','));

// XP / 贴纸 / 计数同步
var st = state();
ok(st.xp > 0, 'XP 在存档中累计');
ok(Array.isArray(st.stickers) && st.stickers.length > 0, '贴纸收藏写入存档');
ok(!state().progress.u2 || !state().progress.u2.learned || Object.keys(state().progress.u2.learned).length === 0,
   'U2 未玩过仍为 0，不被 U1 串计数');
fire('btn-back-unit', mk({}, []));
ok(true, '页面切换无异常');

// 录音跟读（本轮新增）
var appSrc = require('fs').readFileSync('app.js', 'utf8');
ok(/function openReader/.test(appSrc), '跟读打卡弹窗已实现');
ok(/data-rec/.test(appSrc), '单词卡与对话行有录音按钮');
ok(/data-reading/.test(appSrc), '单元页有跟读打卡入口');
ok(/function markReading/.test(appSrc) && /function scoreDetail/.test(appSrc), '打卡与逐词评分函数存在');
ok(Array.isArray(state().readDays), '存档含跟读打卡字段');
ok(/<audio controls/.test(appSrc), '录音可回放');

// 课本原图覆盖：U1-U6 全部单词（本轮新增）
var bpMatch = appSrc.match(/var BOOK_PICS = \{[\s\S]*?\n  \};/);
ok(!!bpMatch, '存在课本原图映射表');
var bookMap = bpMatch ? eval('(' + bpMatch[0].replace(/^var BOOK_PICS = /, '').replace(/;$/, '') + ')') : {};
ok(Object.keys(bookMap).length >= 95, '课本图映射覆盖 95 个以上词条', Object.keys(bookMap).length);
var unmapped = [], missingFile = [];
D.units.forEach(function (u) {
  u.words.forEach(function (w) {
    if (!bookMap[w.en]) unmapped.push(u.id + ':' + w.en);
    else if (!require('fs').existsSync('pics/' + bookMap[w.en])) missingFile.push(w.en + '->' + bookMap[w.en]);
  });
});
ok(unmapped.length === 0, '六个单元全部词条都有课本原图', unmapped.join(' | '));
ok(missingFile.length === 0, '所有课本图文件均存在', missingFile.join(' | '));
D.units.forEach(function (u) {
  gotoUnit(u.id);
  var h = get('word-cards')._html || '';
  ok(/book-pic/.test(h) && /pics\//.test(h), u.id + ' 词卡页显示课本原图');
});
ok(/var bp = bookPic\(w, size\);[\s\S]{0,80}if \(bp\) return bp;/.test(appSrc), '配图查找优先课本原图，emoji 只是兜底');
/* 题目图不得印字泄题 */
var leaking = ['hello_scene.png', 'beibei_scene.png', 'my_card_v3.png', 'please_v4.png',
  'one_card.png', 'two_card.png', 'three_card.png', 'four_card.png', 'five_card.png',
  'six_card.png', 'seven_card.png', 'eight_card.png', 'nine_card.png', 'ten_card.png'];
var usedFiles = Object.keys(bookMap).map(function (k) { return bookMap[k]; });
ok(leaking.every(function (f) { return usedFiles.indexOf(f) < 0; }), '题目用图已剔除印字泄题图（对话气泡/数字卡）');
ok(bookMap['Beibei'] === 'clean_beibei.png', 'Beibei 用课本橘发女孩图，不是机器人');
ok(/dot3_one\.png/.test(bookMap['one'] || '') && /dot2_ten\.png/.test(bookMap['ten'] || ''), '数字题用无字点阵图');
ok(/\/ɒ\//.test(appSrc), '字母 Oo 音标为短音 /ɒ/，不是长音 /ɑː/');
ok(D.units[5].sentences.every(function (s) { return !/\b(Seven|Six|Ten|Eight|Nine)\b/.test(s.text); }), '句型题中数字小写');

/* ---- 字母表自然拼读 ---- */
ok(/var PHONICS_SOUND = \{/.test(appSrc) && /a: \{ ipa: '\/æ\/', say: 'ah' \}/.test(appSrc), '字母表含自然拼读音映射');
ok(/function letterSound\(/.test(appSrc) && /function spellWord\(/.test(appSrc), '含字母音朗读与逐字母拼读函数');
ok(/var seq = \[word\]\.concat\(sounds\)\.concat\(\[word\]\)/.test(appSrc), '点单词先读整词再拼读再读整词（读音优先）');
ok(/PHONICS_SOUND\[c\.toLowerCase\(\)\]/.test(appSrc), '拼读使用自然拼读音而非字母名');
ok(/data-lsound="' \+/.test(appSrc) && /data-lspell="'/.test(appSrc), '字母卡片含音标与单词拼读入口');
ok(/data-kind="sound"/.test(appSrc) && /kind === 'sound'/.test(appSrc), '字母音连读按钮可用');
ok(/letter-tip/.test(appSrc) && /自然拼读/.test(appSrc), '字母表含自然拼读操作提示');
ok(/function makeSentenceNext\(/.test(appSrc) && /type: 'sentenceNext'/.test(appSrc), '含给上句选下句题型生成');
ok(/q\.type === 'sentenceNext'/.test(appSrc) && /听上句，选出正确的下句/.test(appSrc), '含新题型渲染分发');
/* ---- 课堂用语：只保留真课堂动作指令，剔除板块活动指令 ---- */
var badPhrases = ["Let's listen and act.", "Let's touch and say.", "Let's listen and say.", "Let's look and say.", "Let's draw and say.", "Let's act.", "Let's sing.", "Let's match and say.", "Let's guess.", "Let's choose and say.", "Let's colour and say.", "Let's listen and write.", "Let's count and say.", "Game time."];
var classroomAll = (D.classroom || []).map(function (c) { return c.en; });
var instrAll = [];
D.units.forEach(function (u) { instrAll = instrAll.concat(u.instructions || []); });
ok(badPhrases.every(function (p) { return classroomAll.indexOf(p) < 0; }), '全册课堂用语已剔除选一选/说一说/听一听等板块指令');
ok(badPhrases.every(function (p) { return instrAll.indexOf(p) < 0; }), '各单元课堂用语已剔除板块指令');
ok(classroomAll.indexOf('Stand up, please.') >= 0 && classroomAll.indexOf('Open your book.') >= 0, '保留真正的课堂动作指令');

console.log('\nG1 RESULT: ' + pass + ' PASS / ' + fail + ' FAIL');
process.exit(fail ? 1 : 0);
