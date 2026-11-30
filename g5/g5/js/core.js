/* core.js — 本地状态、成长体系、错题本 */
(function (global) {
  'use strict';
  var KEY = 'g5english_quest_v1';

  var DEFAULTS = {
    settings: { rate: 0.85, sfx: true, showCn: true, voice: 'auto' },
    xp: 0, streak: 0, lastDay: '', learnedDays: [],
    readDays: [], readCount: 0,   // 跟读打卡：日期去重 + 累计朗读次数
    badges: {},
    wordKnown: {},          // "u1:team" -> true
    levels: {},             // "u1" -> {"basic":{}, "mid":{}, "challenge":{}, "boss":{}}
    best: {},               // "u1:basic" -> {score, stars, acc}
    wrongBook: [],          // {id, cat, unit, q, answer, mine, explain, ts, times}
    logs: [],               // {ts, unit, level, score, total}
    recommended: 1,
  };

  // 错题分类：全站唯一定义
  var CATS = ['全部', '听音选词', '拼写', '选择', '排序', '听力', '阅读', '语法', '口语', '写作'];

  var S = null;

  function clone(o) { return JSON.parse(JSON.stringify(o)); }

  function load() {
    try {
      var raw = localStorage.getItem(KEY);
      S = raw ? Object.assign(clone(DEFAULTS), JSON.parse(raw)) : clone(DEFAULTS);
    } catch (e) { S = clone(DEFAULTS); }
    // 深层合并关键字段
    ['settings', 'badges', 'wordKnown', 'levels', 'best'].forEach(function (k) {
      if (!S[k] || typeof S[k] !== 'object') S[k] = clone(DEFAULTS[k]);
    });
    if (!Array.isArray(S.wrongBook)) S.wrongBook = [];
    if (!Array.isArray(S.logs)) S.logs = [];
    if (!Array.isArray(S.learnedDays)) S.learnedDays = [];
    if (!Array.isArray(S.readDays)) S.readDays = [];
    if (typeof S.readCount !== 'number') S.readCount = 0;
    migrateWrongBook();
    return S;
  }

  /* 历史错题快照清洗：旧版题库的错答案 / 双括号 / 缺问号，在这里一次性纠正 */
  function migrateWrongBook() {
    var fixed = false;
    S.wrongBook.forEach(function (w) {
      if (/What does Mum say is good for you/i.test(w.q || '')) {
        if (w.answer !== 'Vegetables') { w.answer = 'Vegetables'; fixed = true; }
        w.explain = '课本原句：Vegetables are good for you.（蔬菜对你有益，冰激凌只能吃一点）';
      }
      ['q', 'answer', 'explain', 'mine'].forEach(function (k) {
        if (typeof w[k] !== 'string') return;
        var v = w[k].replace(/（（/g, '（').replace(/））/g, '）');
        v = v.replace(/What's the matter(?![\?,!。？])/g, "What's the matter?");
        v = v.replace(/(\bthere a waterfall in the forest)(?![\?,!。？])/g, '$1?');
        if (v !== w[k]) { w[k] = v; fixed = true; }
      });
    });
    if (fixed) { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) { } }
  }

  function save() {
    try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) { }
  }

  function state() { return S || load(); }

  function today() {
    var d = new Date();
    return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
  }

  /* 跟读打卡：每次完成一次朗读记录一次，日期去重 */
  function markReading() {
    var s = state(), t = today();
    s.readCount = (s.readCount || 0) + 1;
    if (s.readDays.indexOf(t) < 0) {
      s.readDays.push(t);
      if (s.readDays.length > 120) s.readDays = s.readDays.slice(-120);
      s.xp = (s.xp || 0) + 5;
    }
    save();
    return { days: s.readDays.length, count: s.readCount };
  }

  function touchDay() {
    var s = state(), t = today();
    if (s.lastDay !== t) {
      var y = new Date(); y.setDate(y.getDate() - 1);
      var ys = y.getFullYear() + '-' + String(y.getMonth() + 1).padStart(2, '0') + '-' + String(y.getDate()).padStart(2, '0');
      s.streak = (s.lastDay === ys) ? (s.streak || 0) + 1 : 1;
      s.lastDay = t;
      if (s.learnedDays.indexOf(t) < 0) s.learnedDays.push(t);
      if (s.learnedDays.length > 120) s.learnedDays = s.learnedDays.slice(-120);
      save();
    }
  }

  var LEVEL_THRESHOLDS = [0, 100, 250, 450, 700, 1000, 1400, 1900, 2500, 3200, 4000];
  function level() {
    var xp = state().xp, lv = 1;
    for (var i = 0; i < LEVEL_THRESHOLDS.length; i++) {
      if (xp >= LEVEL_THRESHOLDS[i]) lv = i + 1;
    }
    return lv;
  }
  function levelProgress() {
    var xp = state().xp, lv = level();
    var cur = LEVEL_THRESHOLDS[lv - 1] || 0;
    var next = LEVEL_THRESHOLDS[lv] || (cur + 800);
    return { lv: lv, cur: xp - cur, need: next - cur, pct: Math.min(100, Math.round((xp - cur) / (next - cur) * 100)) };
  }

  var BADGES = [
    { id: 'first', icon: '🚀', name: '启程', desc: '完成第一关' },
    { id: 'streak3', icon: '🔥', name: '三日不间断', desc: '连续学习3天' },
    { id: 'streak7', icon: '⚡', name: '一周达人', desc: '连续学习7天' },
    { id: 'word50', icon: '📚', name: '词汇收集者', desc: '掌握50个单词' },
    { id: 'perfect', icon: '🎯', name: '满分通关', desc: '某关满分' },
    { id: 'boss1', icon: '👑', name: '单元霸主', desc: '通过1个单元Boss' },
    { id: 'allboss', icon: '🏆', name: '全册冠军', desc: '通过6个单元Boss' },
    { id: 'xp1000', icon: '💎', name: '千点经验', desc: '累计1000 XP' },
    { id: 'review10', icon: '🔁', name: '温故知新', desc: '重练错题10次' },
  ];

  function awardBadge(id) {
    var s = state();
    if (s.badges[id]) return false;
    s.badges[id] = Date.now();
    save();
    var b = BADGES.filter(function (x) { return x.id === id; })[0];
    if (b && global.Toast) global.Toast('解锁成就：' + b.icon + ' ' + b.name);
    if (global.Speech && global.Speech.badge) global.Speech.badge();
    return true;
  }

  function checkBadges() {
    var s = state();
    if (Object.keys(s.levels).length) awardBadge('first');
    if (s.streak >= 3) awardBadge('streak3');
    if (s.streak >= 7) awardBadge('streak7');
    if (Object.keys(s.wordKnown).length >= 50) awardBadge('word50');
    if (Object.keys(s.best).some(function (k) { return s.best[k] && s.best[k].score === s.best[k].total; })) awardBadge('perfect');
    var bossCount = Object.keys(s.best).filter(function (k) { return k.endsWith(':boss'); }).length;
    if (bossCount >= 1) awardBadge('boss1');
    if (bossCount >= 6) awardBadge('allboss');
    if (s.xp >= 1000) awardBadge('xp1000');
    if (s.logs.filter(function (l) { return l.review; }).length >= 10) awardBadge('review10');
  }

  function addXP(n) {
    var s = state(); s.xp += n; save(); touchDay(); checkBadges();
  }

  function markWord(unit, word, known) {
    var s = state(), k = 'u' + unit + ':' + word;
    s.wordKnown[k] = !!known; save();
    if (known) checkBadges();
  }

  /* scope: 'unit' | 'rev' | 'all'。rev/all 用固定 key 写入同一 store，地图/成长/家长三处同读 */
  function recordResult(unit, levelKey, score, total, isReview, scope) {
    var s = state();
    scope = scope || 'unit';
    var storeKey = (scope === 'rev') ? 'rev:final' : (scope === 'all') ? 'all:boss' :
      (scope === 'sound') ? 'sound:final' : ('u' + unit + ':' + levelKey);
    var levelKeyStore = (scope === 'unit') ? ('u' + unit) : scope;
    var stars = total ? (score / total >= .95 ? 3 : score / total >= .8 ? 2 : score / total >= .6 ? 1 : 0) : 0;
    var prev = s.best[storeKey];
    var improved = !prev || score > prev.score;
    if (improved) s.best[storeKey] = { score: score, total: total, stars: stars, acc: total ? Math.round(score / total * 100) : 0, ts: Date.now() };
    if (!s.levels[levelKeyStore]) s.levels[levelKeyStore] = {};
    s.levels[levelKeyStore][levelKey] = { score: score, total: total, stars: stars, ts: Date.now() };
    s.logs.unshift({ ts: Date.now(), unit: unit, level: levelKey, scope: scope, score: score, total: total, review: !!isReview });
    if (s.logs.length > 200) s.logs = s.logs.slice(0, 200);
    var gained = 10 + score * 4 + stars * 5;
    addXP(gained);
    save();
    return { stars: stars, improved: improved, best: s.best[storeKey], gained: gained };
  }

  /* 复盘：按真实单元统计错题与正确率 */
  function unitBreakdown() {
    var s = state(), out = {};
    for (var u = 1; u <= 6; u++) out['u' + u] = { wrong: 0, done: 0, right: 0 };
    s.logs.forEach(function (l) {
      var k = 'u' + l.unit;
      if (!out[k]) return;
      out[k].done += l.total || 0;
      out[k].right += l.score || 0;
    });
    s.wrongBook.forEach(function (w) {
      var k = 'u' + (w.unit || 1);
      if (out[k]) out[k].wrong++;
    });
    return out;
  }

  function addWrong(item) {
    var s = state();
    var key = item.cat + '|' + item.q;
    var found = s.wrongBook.filter(function (w) { return w.key === key; })[0];
    if (found) {
      found.times = (found.times || 1) + 1;
      found.ts = Date.now();
      found.mine = item.mine;
      found.explain = item.explain || found.explain;
      if (item.qdata) found.qdata = item.qdata;
      found.hits = 0;
    } else {
      s.wrongBook.unshift(Object.assign({ key: key, times: 1, hits: 0, ts: Date.now() }, item));
    }
    if (s.wrongBook.length > 300) s.wrongBook = s.wrongBook.slice(0, 300);
    save();
  }

  /* 错题重练：做对 2 次才移出错题本 */
  function hitWrong(key) {
    var s = state();
    var found = s.wrongBook.filter(function (w) { return w.key === key; })[0];
    if (!found) return false;
    found.hits = (found.hits || 0) + 1;
    var done = found.hits >= 2;
    if (done) s.wrongBook = s.wrongBook.filter(function (w) { return w.key !== key; });
    save();
    return done;
  }

  /* 全站统一计数：已掌握单词只算课本单词库里的词 */
  function knownCount(data) {
    if (!data) return Object.keys(state().wordKnown).filter(function (k) { return state().wordKnown[k]; }).length;
    var s = state(), n = 0;
    data.units.forEach(function (u) {
      u.words.forEach(function (w) { if (s.wordKnown['u' + u.id + ':' + w.en]) n++; });
    });
    return n;
  }
  function counts(u) {
    // 单词页按英文去重（如 U6 go hiking 同时出现在 words/phrases），卡片数字须与索引一致
    var seen = {}, words = 0, phrases = 0;
    u.words.forEach(function (w) { var k = w.en.toLowerCase(); if (!seen[k]) { seen[k] = 1; words++; } });
    u.phrases.forEach(function (p) { var k = p.en.toLowerCase(); if (!seen[k]) { seen[k] = 1; phrases++; } });
    return { words: words, phrases: phrases, sentences: u.sentences.length,
      discourses: u.discourses.length, chants: u.chants.length, grammar: u.grammar.length };
  }
  function bestOf(unit, levelKey) {
    var s = state();
    return s.best['u' + unit + ':' + levelKey] ||
      (s.levels['u' + unit] && s.levels['u' + unit][levelKey]) || null;
  }
  function bossCleared(unit) { return !!bestOf(unit, 'boss'); }

  function removeWrong(key) {
    var s = state();
    s.wrongBook = s.wrongBook.filter(function (w) { return w.key !== key; });
    save();
  }

  function reset() {
    try { localStorage.removeItem(KEY); } catch (e) { }
    S = clone(DEFAULTS); save();
  }

  /* 导入进度：覆盖当前状态，字段结构与 load 保持一致 */
  function replaceState(obj) {
    if (!obj || typeof obj !== 'object') throw new Error('数据格式不对');
    S = Object.assign(clone(DEFAULTS), obj);
    ['settings', 'badges', 'wordKnown', 'levels', 'best'].forEach(function (k) {
      if (!S[k] || typeof S[k] !== 'object') S[k] = clone(DEFAULTS[k]);
    });
    if (!Array.isArray(S.wrongBook)) S.wrongBook = [];
    if (!Array.isArray(S.logs)) S.logs = [];
    if (!Array.isArray(S.learnedDays)) S.learnedDays = [];
    if (!Array.isArray(S.readDays)) S.readDays = [];
    if (typeof S.readCount !== 'number') S.readCount = 0;
    migrateWrongBook();
    save(); checkBadges();
  }

  global.Core = {
    load: load, save: save, state: state, today: today, touchDay: touchDay, markReading: markReading,
    level: level, levelProgress: levelProgress, badges: BADGES,
    awardBadge: awardBadge, checkBadges: checkBadges, addXP: addXP,
    markWord: markWord, recordResult: recordResult,
    addWrong: addWrong, removeWrong: removeWrong, hitWrong: hitWrong,
    knownCount: knownCount, counts: counts, bestOf: bestOf, bossCleared: bossCleared,
    unitBreakdown: unitBreakdown,
    cats: CATS,
    reset: reset, replaceState: replaceState,
  };
})(window);
