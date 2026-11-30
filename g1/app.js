(function () {
  'use strict';

  var D = window.GAME_DATA;
  var KEY = 'englishQuest_v3';
  var LEGACY_KEY = 'englishQuest_v1';
  var LEVELS = [
    { key: 'listen',   name: '听音选图', icon: '👂' },
    { key: 'picture',  name: '看图选词', icon: '🖼️' },
    { key: 'match',    name: '单词配对', icon: '🔗' },
    { key: 'sentence', name: '句型选择', icon: '💬' },
    { key: 'spell',    name: '字母拼读', icon: '🔤' },
    { key: 'boss',     name: '单元Boss', icon: '👑' },
    { key: 'review',   name: '单元总复习', icon: '📚' }
  ];
  var PRAISE = ['太棒啦！', '答对啦！', '好厉害！', '真聪明！', '完全正确！', '你是小达人！'];
  var ISLAND_EMOJI = ['🏝️', '🏔️', '🌋', '🌈', '🏰', '🎂'];

  var S = load();
  var G = null;
  var currentUnitId = null;
  var currentPart = -1;          // -1 = 全部；>=0 = A/B/C 分段
  var matchSel = null;
  var speechToken = 0;

  /* ---------- 工具 ---------- */
  function $(id) { return document.getElementById(id); }
  function pick(a) { return a[Math.floor(Math.random() * a.length)]; }
  function shuffle(arr) {
    var a = arr.slice();
    for (var i = a.length - 1; i > 0; i--) {
      var j = Math.floor(Math.random() * (i + 1));
      var t = a[i]; a[i] = a[j]; a[j] = t;
    }
    return a;
  }
  function defaultState() {
    return { progress: {}, wrong: [], stats: {}, sound: true, rate: 0.75, sequential: false };
  }
  function load() {
    try {
      var raw = localStorage.getItem(KEY);
      if (!raw) raw = localStorage.getItem(LEGACY_KEY);   // 兼容旧版本存档
      if (raw) {
        var o = JSON.parse(raw), d = defaultState();
        for (var k in d) { if (!(k in o)) o[k] = d[k]; }
        o.sound = (o.sound === true || o.sound === 1 || o.sound === '1' ||
                   o.sound === 'true' || o.sound === 'on');
        o.sequential = (o.sequential === true || o.sequential === 1 || o.sequential === 'true');
        var r = parseFloat(o.rate);
        o.rate = (isFinite(r) && r > 0.3 && r < 2) ? r : 0.75;
        if (!o.stats || typeof o.stats !== 'object') o.stats = {};
        if (!o.progress || typeof o.progress !== 'object') o.progress = {};
        if (!Array.isArray(o.wrong)) o.wrong = [];
        return o;
      }
    } catch (e) {}
    return defaultState();
  }
  function save() { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) {} }
  function getUnit(id) {
    for (var i = 0; i < D.units.length; i++) if (D.units[i].id === id) return D.units[i];
    return null;
  }
  function allWords() {
    var arr = [], seen = {};
    D.units.forEach(function (u) {
      u.words.forEach(function (w) {
        if (!seen[w.en]) { seen[w.en] = true; arr.push(w); }
      });
    });
    return arr;
  }
  function findWord(en) {
    var all = allWords();
    for (var i = 0; i < all.length; i++) if (all[i].en.toLowerCase() === String(en).toLowerCase()) return all[i];
    return null;
  }
  function levelName(key) {
    for (var i = 0; i < LEVELS.length; i++) if (LEVELS[i].key === key) return LEVELS[i].name;
    if (key === 'grandboss') return '全册大Boss';
    if (key === 'wrongReview') return '错题复习';
    return key;
  }
  function starKey(level, part) { return (typeof part === 'number' && part >= 0) ? level + '@' + part : level; }
  function partName(u, part) { return (part >= 0 && u.parts && u.parts[part]) ? u.parts[part].name + '段' : '全部'; }

  /* ---------- 掌握度与选题权重 ---------- */
  function statOf(en) {
    if (!S.stats) S.stats = {};
    if (!S.stats[en]) S.stats[en] = { asked: 0, correct: 0 };
    return S.stats[en];
  }
  function isWrongWord(en) {
    for (var i = 0; i < S.wrong.length; i++) if (S.wrong[i].en === en) return true;
    return false;
  }
  function wordWeight(w) {
    var st = statOf(w.en), weight = 1;
    if (isWrongWord(w.en)) weight += 120;
    if (st.asked === 0) weight += 40;
    else if (st.asked < 2) weight += 20;
    if (st.correct === 0) weight += 10;
    return weight;
  }
  function prioritized(list) {
    return shuffle(list.slice()).sort(function (a, b) { return wordWeight(b) - wordWeight(a); });
  }
  function pickWords(pool, n) {
    var top = prioritized(pool);
    var use = top.slice(0, Math.min(top.length, Math.max(n, n + 3)));
    return shuffle(use).slice(0, Math.min(n, use.length));
  }
  function learnedPool(u) {
    if (!u) return allWords();
    var idx = D.units.indexOf(u), arr = [], seen = {};
    for (var i = 0; i <= idx && i < D.units.length; i++) {
      D.units[i].words.forEach(function (w) {
        if (!seen[w.en]) { seen[w.en] = true; arr.push(w); }
      });
    }
    return arr;
  }
  function distractors(u, correctEn, n) {
    var pool = u ? learnedPool(u) : allWords();
    return shuffle(pool.filter(function (w) { return w.en !== correctEn; })).slice(0, n);
  }
  function markAsked(en, ok) {
    var st = statOf(en);
    st.asked++;
    if (ok) st.correct++;
    save();
  }
  function learnedCount(u) {
    var n = 0;
    u.words.forEach(function (w) { if (statOf(w.en).asked > 0) n++; });
    return n;
  }
  function wordPool(u, part) {
    if (part >= 0 && u.parts && u.parts[part]) {
      return u.parts[part].words.map(function (en) { return findWord(en); }).filter(Boolean);
    }
    return u.words.slice();
  }
  function sentPool(u, level, part) {
    // 句型题覆盖本单元全部核心句；分段闯关时按分段多取句，但仍保证覆盖
    return u.sentences.slice();
  }

  /* ---------- 语音与音效 ---------- */
  var voicesCache = [];
  if ('speechSynthesis' in window) {
    voicesCache = window.speechSynthesis.getVoices() || [];
    window.speechSynthesis.onvoiceschanged = function () { voicesCache = window.speechSynthesis.getVoices() || []; };
  }
  function pickVoice() {
    var en = voicesCache.filter(function (v) { return /^en/i.test(v.lang); });
    var prefer = ['Samantha', 'Zira', 'Karen', 'Moira', 'Tessa', 'Fiona', 'Google US English', 'Google UK English Female', 'Aria', 'Jenny'];
    for (var i = 0; i < prefer.length; i++) {
      var found = en.filter(function (x) { return x.name.indexOf(prefer[i]) >= 0; })[0];
      if (found) return found;
    }
    return en.filter(function (x) { return /female|woman|zira|samantha/i.test(x.name); })[0] || en[0] || null;
  }
  function stopSpeech() {
    speechToken++;
    try { if ('speechSynthesis' in window) window.speechSynthesis.cancel(); } catch (e) {}
    var speaking = document.querySelectorAll('.speaking');
    for (var i = 0; i < speaking.length; i++) speaking[i].classList.remove('speaking');
  }
  function speak(text) {
    if (!('speechSynthesis' in window)) { toast('这台设备不支持朗读，建议用 Chrome 或 Safari 打开'); return; }
    try {
      stopSpeech();
      var u = new SpeechSynthesisUtterance(text);
      u.lang = 'en-US'; u.rate = S.rate; u.pitch = 1.15;
      var v = pickVoice(); if (v) u.voice = v;
      window.speechSynthesis.speak(u);
    } catch (e) { toast('朗读功能暂时不可用'); }
  }
  // 逐句朗读并高亮；lines 元素为 { en, el }，el 为需要高亮的 DOM 节点
  function speakLines(lines) {
    if (!('speechSynthesis' in window)) { toast('这台设备不支持朗读'); return; }
    stopSpeech();
    var token = speechToken, i = 0, timer = null;
    function clearHi() {
      var speaking = document.querySelectorAll('.speaking');
      for (var k = 0; k < speaking.length; k++) speaking[k].classList.remove('speaking');
    }
    function next() {
      if (token !== speechToken || i >= lines.length) { clearHi(); return; }
      var item = lines[i], el = item.el;
      clearHi();
      if (el) { el.classList.add('speaking'); try { el.scrollIntoView({ block: 'nearest' }); } catch (e) {} }
      var u = new SpeechSynthesisUtterance(item.en);
      u.lang = 'en-US'; u.rate = S.rate * 0.92; u.pitch = 1.12;
      var v = pickVoice(); if (v) u.voice = v;
      var done = false;
      function advance() {
        if (done || token !== speechToken) return;
        done = true; if (timer) clearTimeout(timer);
        if (el) el.classList.remove('speaking');
        i++;
        timer = setTimeout(next, 160);
      }
      u.onend = advance;
      u.onerror = advance;
      // iOS 有时不触发 onend，加超时兜底（按词数与语速估算）
      var ms = Math.max(1800, item.en.split(/\s+/).length * 620 / Math.max(S.rate, 0.5) + 900);
      timer = setTimeout(advance, ms);
      try { window.speechSynthesis.speak(u); } catch (e) { advance(); }
    }
    next();
  }

  /* ===== Web Audio 音效：iOS / 微信内置浏览器兼容 ===== */
  var actx = null;
  var audioReady = false;
  var SOUND_CFG = {
    click:   { notes: [[880, 0]], vol: 0.05, type: 'sine', dur: 0.07 },
    correct: { notes: [[660, 0], [880, 0.09], [1175, 0.18]], vol: 0.11, type: 'sine', dur: 0.16 },
    wrong:   { notes: [[330, 0], [262, 0.13]], vol: 0.07, type: 'sine', dur: 0.18 },
    star:    { notes: [[784, 0], [1047, 0.08], [1319, 0.16]], vol: 0.10, type: 'triangle', dur: 0.20 },
    win:     { notes: [[523, 0], [659, 0.13], [784, 0.26], [1047, 0.39]], vol: 0.12, type: 'triangle', dur: 0.28 }
  };
  function unlockAudio() {
    if (audioReady) return;
    var AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    try {
      if (!actx) actx = new AC();
      var len = Math.max(1, Math.floor(actx.sampleRate * 0.01));
      var buf = actx.createBuffer(1, len, actx.sampleRate);
      var src = actx.createBufferSource(), g = actx.createGain();
      src.buffer = buf; g.gain.value = 0.0001;
      src.connect(g); g.connect(actx.destination); src.start(0);
      audioReady = true;
      if (actx.state === 'suspended') {
        var pr = actx.resume();
        if (pr && pr.catch) pr.catch(function () {});
      }
    } catch (e) {}
  }
  function playSound(name) {
    if (!S.sound) return;
    var AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    try {
      unlockAudio();
      if (!actx) return;
      var cfg = SOUND_CFG[name] || SOUND_CFG.click;
      function schedule() {
        var t0 = actx.currentTime + 0.005;
        cfg.notes.forEach(function (n) {
          var o = actx.createOscillator(), g = actx.createGain();
          o.type = cfg.type;
          o.frequency.setValueAtTime(n[0], t0 + n[1]);
          g.gain.setValueAtTime(0.0001, t0 + n[1]);
          g.gain.exponentialRampToValueAtTime(cfg.vol, t0 + n[1] + 0.012);
          g.gain.exponentialRampToValueAtTime(0.0001, t0 + n[1] + cfg.dur);
          o.connect(g); g.connect(actx.destination);
          o.start(t0 + n[1]); o.stop(t0 + n[1] + cfg.dur + 0.02);
        });
      }
      if (actx.state === 'suspended') {
        var p = actx.resume();
        if (p && p.then) p.then(schedule).catch(function () {});
        else schedule();
      } else schedule();
    } catch (e) {}
  }
  function beep(ok) { playSound(ok ? 'correct' : 'wrong'); }
  document.addEventListener('pointerdown', unlockAudio, true);
  document.addEventListener('touchstart', unlockAudio, true);
  document.addEventListener('click', unlockAudio, true);

  var toastTimer = null;
  function toast(msg) {
    var el = $('toast');
    el.textContent = msg; el.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { el.classList.remove('show'); }, 2800);
  }
  function confetti() {
    var chars = ['⭐', '🌟', '🎉', '✨', '🍬', '🎈'];
    for (var i = 0; i < 20; i++) {
      var el = document.createElement('div');
      el.className = 'confetti';
      el.textContent = pick(chars);
      el.style.left = (Math.random() * 100) + '%';
      el.style.animationDuration = (1.1 + Math.random() * 1.4) + 's';
      el.style.animationDelay = (Math.random() * 0.3) + 's';
      document.body.appendChild(el);
      (function (node) { setTimeout(function () { node.remove(); }, 3200); })(el);
    }
  }
  function show(name) {
    stopSpeech();
    var list = document.querySelectorAll('.screen');
    for (var i = 0; i < list.length; i++) list[i].classList.remove('active');
    $('screen-' + name).classList.add('active');
    window.scrollTo(0, 0);
  }

  /* ---------- 进度 ---------- */
  function unitState(id) {
    if (!S.progress[id]) S.progress[id] = { levels: {} };
    if (!S.progress[id].levels) S.progress[id].levels = {};
    return S.progress[id];
  }
  function getLevelStar(uid, key) {
    var st = S.progress[uid];
    return st && st.levels ? (st.levels[key] || 0) : 0;
  }
  function setLevelStar(uid, key, star) {
    var st = unitState(uid);
    if (star > (st.levels[key] || 0)) st.levels[key] = star;
    save();
  }
  function unitCleared(uid) { return getLevelStar(uid, 'boss') >= 2; }
  function unitStar(uid) {
    var st = S.progress[uid];
    if (!st || !st.levels) return 0;
    var sum = 0;
    LEVELS.forEach(function (l) { sum += st.levels[l.key] || 0; });
    return Math.round(sum / LEVELS.length);
  }
  function totalStar() {
    var t = getLevelStar('grand', 'boss');
    D.units.forEach(function (u) { t += unitStar(u.id); });
    return t;
  }
  // 推荐下一关：按课本顺序，第一个未拿满 3 星的小关
  function recommended() {
    for (var i = 0; i < D.units.length; i++) {
      var u = D.units[i];
      for (var j = 0; j < LEVELS.length; j++) {
        if (getLevelStar(u.id, LEVELS[j].key) < 3) return { uid: u.id, level: LEVELS[j].key };
      }
    }
    if (getLevelStar('grand', 'boss') < 3) return { uid: 'grand', level: 'boss' };
    return null;
  }
  // 顺序解锁模式（家长页开关，默认关闭）
  function unitOpen(i) { return !S.sequential || i === 0 || unitCleared(D.units[i - 1].id); }
  function levelOpen(uid, key, idx) {
    if (!S.sequential) return true;
    if (idx === 0) return unitOpen(D.units.findIndex(function (u) { return u.id === uid; }));
    return getLevelStar(uid, LEVELS[idx - 1].key) > 0;
  }

  /* ---------- 题库生成 ---------- */
  function makeListen(pool, u, n) {
    return pickWords(pool, n).map(function (t) {
      return { type: 'listen', target: t, options: shuffle([t].concat(distractors(u, t.en, 3))) };
    });
  }
  function makePicture(pool, u, n) {
    return pickWords(pool, n).map(function (t) {
      return { type: 'picture', target: t, options: shuffle([t].concat(distractors(u, t.en, 3))) };
    });
  }
  function makeMatch(pool) {
    var picked = prioritized(pool).slice(0, Math.min(4, pool.length));
    return picked.length ? [{ type: 'match', pairs: shuffle(picked) }] : [];
  }
  function makeSentence(u, n) {
    var ss = shuffle(sentPool(u));
    return ss.slice(0, Math.min(n || ss.length, ss.length)).map(function (s) {
      return { type: 'sentence', sentence: s, options: shuffle(s.options) };
    });
  }
  function makeSpell(pool, u, n) {
    var words = pool.slice().sort(function (a, b) { return statOf(b.en).asked - statOf(a.en).asked; });
    return words.slice(0, n).map(function (w) {
      return { type: 'spell', word: w.en, letters: shuffle(w.en.split('')) };
    });
  }
  function buildUnitQuestions(u, level, part) {
    var pool = wordPool(u, part);
    if (level === 'listen') return makeListen(pool, u, pool.length);
    if (level === 'picture') return makePicture(pool, u, pool.length);
    if (level === 'match') return makeMatch(pool);
    if (level === 'sentence') return makeSentence(u, u.sentences.length);
    if (level === 'spell') return makeSpell(pool, u, pool.length);
    if (level === 'boss') {
      var gens = [
        function () { return makeListen(pool, u, 1)[0]; },
        function () { return makePicture(pool, u, 1)[0]; },
        function () { return makeSentence(u, 1)[0]; },
        function () { return makeSpell(pool, u, 1)[0]; }
      ];
      var qs = [];
      for (var i = 0; i < 10; i++) { var q = gens[i % 4](); if (q) qs.push(q); }
      return shuffle(qs);
    }
    if (level === 'review') {
      var all = [];
      all = all.concat(makeListen(pool, u, Math.min(5, pool.length)));
      all = all.concat(makePicture(pool, u, Math.min(5, pool.length)));
      all = all.concat(makeSentence(u, Math.min(5, u.sentences.length)));
      all = all.concat(makeSpell(pool, u, Math.min(3, pool.length)));
      return shuffle(all).slice(0, 15);
    }
    return [];
  }
  function buildGrandQuestions() {
    var all = allWords();
    var qs = [];
    qs = qs.concat(makeListen(all, null, 7));
    qs = qs.concat(makePicture(all, null, 7));
    D.units.forEach(function (u) { qs = qs.concat(makeSentence(u, 1)); });
    qs = qs.concat(makeSpell(all.filter(function (w) { return w.en.indexOf(' ') < 0; }), null, 4));
    return shuffle(qs).slice(0, 20);
  }
  function buildWrongQuestions() {
    if (!S.wrong.length) { toast('错题本是空的，先去闯关吧！'); return null; }
    var pool = shuffle(S.wrong).slice(0, 10);
    return pool.map(function (w) {
      var u = getUnit(w.unitId) || D.units[0];
      var others = distractors(u, w.en, 3);
      return { type: 'listen', target: w, options: shuffle([w].concat(others)) };
    });
  }

  /* ---------- 各页面渲染 ---------- */
  function renderMap() {
    $('star-total').textContent = '⭐ ' + totalStar();
    var rec = recommended();
    $('map-path').innerHTML = D.units.map(function (u, i) {
      var open = unitOpen(i);
      var star = unitStar(u.id);
      var stars = '★'.repeat(star) + '☆'.repeat(3 - star);
      var isRec = rec && rec.uid === u.id;
      var cls = 'island' + (open ? '' : ' locked') + (isRec ? ' recommend' : '') + (open && star === 0 ? ' current' : '');
      var sub = !open ? '先通过上一单元' : (isRec ? '👉 推荐从这里开始' : u.titleZh);
      return '<button class="' + cls + '" data-unit="' + u.id + '"' + (open ? '' : ' disabled') + '>' +
        '<span class="island-emoji">' + (open ? ISLAND_EMOJI[i] : '🔒') + '</span>' +
        '<div class="island-info">' +
          '<div class="island-no">UNIT ' + u.no + (isRec ? ' · 推荐' : '') + '</div>' +
          '<div class="island-name">' + u.title + '</div>' +
          '<div class="island-zh">' + sub + '</div>' +
        '</div>' +
        '<span class="island-stars">' + (open ? stars : '🔒') + '</span></button>';
    }).join('');
    var gs = getLevelStar('grand', 'boss');
    var gOpen = !S.sequential || D.units.every(function (u) { return unitCleared(u.id); });
    $('grand-box').innerHTML = '<button class="grand-card' + (gOpen ? '' : ' locked') + (gs ? ' done' : '') + '" id="btn-grand"' + (gOpen ? '' : ' disabled') + '>' +
      '<span class="gc-emoji">' + (gOpen ? '🏆' : '🔒') + '</span>' +
      '<span class="gc-info"><b>全册大Boss</b><small>' + (gOpen ? '20 题 · 综合全册 6 个单元' : '通关全部单元后开启') + '</small></span>' +
      '<span class="gc-stars">' + '★'.repeat(gs) + '☆'.repeat(3 - gs) + '</span></button>';
  }
  function renderUnit(uid) {
    var u = getUnit(uid);
    if (!u) { renderMap(); show('map'); return; }
    $('unit-title').textContent = 'Unit ' + u.no;
    $('unit-badge-icon').textContent = u.badge.emoji;
    $('unit-question').textContent = u.title + ' · ' + u.question;
    $('unit-learned').textContent = '已学单词 ' + learnedCount(u) + '/' + u.words.length;
    if (currentPart >= (u.parts ? u.parts.length : 0)) currentPart = -1;
    renderPartTabs(u);
    renderLevels(u);
    renderWordPart();
    renderSentences(u);
    renderChants(u);
  }
  function renderPartTabs(u) {
    if (!u.parts || !u.parts.length) { $('part-tabs').innerHTML = ''; return; }
    var tabs = [{ name: '全部' }].concat(u.parts);
    $('part-tabs').innerHTML = tabs.map(function (p, i) {
      var val = i - 1;
      return '<button class="part-tab' + (val === currentPart ? ' on' : '') + '" data-part="' + val + '">' +
        (i === 0 ? '全部' : p.name + ' 段') + '</button>';
    }).join('');
  }
  function renderLevels(u) {
    var rec = recommended();
    $('level-grid').innerHTML = LEVELS.map(function (l, idx) {
      var s = getLevelStar(u.id, starKey(l.key, currentPart));
      var stars = '★'.repeat(s) + '☆'.repeat(3 - s);
      var open = levelOpen(u.id, l.key, idx);
      var isRec = !S.sequential && rec && rec.uid === u.id && rec.level === l.key && currentPart === -1;
      var cls = 'level-card' + (l.key === 'boss' || l.key === 'review' ? ' boss' : '') +
        (s ? ' done' : '') + (open ? '' : ' locked') + (isRec ? ' recommend' : '');
      return '<button class="' + cls + '" data-level="' + l.key + '"' + (open ? '' : ' disabled') + '>' +
        (isRec ? '<span class="rec-tag">推荐</span>' : '') +
        '<span class="level-icon">' + l.icon + '</span>' +
        '<span class="level-name">' + l.name + (currentPart >= 0 ? ' · ' + u.parts[currentPart].name : '') + '</span>' +
        '<span class="level-stars">' + (open ? stars : '🔒') + '</span></button>';
    }).join('');
  }
  function wordCardHtml(w) {
    var learned = statOf(w.en).asked > 0;
    var label = (w.tag === 'name') ? '<span class="wc-initial">' + w.en.charAt(0) + '</span>' : '';
    return '<div class="word-card' + (learned ? ' learned' : '') + '">' +
      '<span class="wc-emoji">' + w.emoji + label + '</span>' +
      '<span class="wc-en">' + w.en + '</span>' +
      '<span class="wc-zh">' + w.zh + '</span>' +
      (learned ? '<span class="wc-check">✓</span>' : '') +
      '<button class="speaker-btn" data-speak="' + w.en + '">🔊</button></div>';
  }
  function renderWordPart() {
    var u = getUnit(currentUnitId);
    var list = wordPool(u, currentPart);
    $('word-cards').innerHTML = list.map(wordCardHtml).join('');
  }
  function lineHtml(en, zh, extraCls) {
    return '<div class="dlg-line ' + (extraCls || '') + '" data-line="' + en.replace(/"/g, '&quot;') + '">' +
      '<div><div class="dlg-en">' + en + '</div>' + (zh ? '<div class="dlg-zh">' + zh + '</div>' : '') + '</div>' +
      '<button class="speaker-btn sm" data-speak="' + en.replace(/"/g, '&quot;') + '">🔊</button></div>';
  }
  function renderSentences(u) {
    var html = '<div class="sent-block"><div class="block-head"><div class="block-title">💬 对话与句型</div><button class="readall" data-readall="dialogue-box">▶ 全部朗读</button></div><div class="dlg-box" id="dialogue-box">' +
      u.dialogue.map(function (d) {
        return '<div class="dlg-line" data-line="' + d.en.replace(/"/g, '&quot;') + '">' +
          '<span class="dlg-sp">' + d.speaker + '</span>' +
          '<div><div class="dlg-en">' + d.en + '</div><div class="dlg-zh">' + d.zh + '</div></div>' +
          '<button class="speaker-btn sm" data-speak="' + d.en.replace(/"/g, '&quot;') + '">🔊</button></div>';
      }).join('') + '</div></div>';
    html += '<div class="sent-block"><div class="block-head"><div class="block-title">📢 课堂用语</div><button class="readall" data-readall="instruction-box">▶ 全部朗读</button></div><div class="dlg-box" id="instruction-box">' +
      u.instructions.map(function (en) {
        var z = D.classroom.filter(function (c) { return c.en === en; })[0];
        return lineHtml(en, z ? z.zh : '', '');
      }).join('') + '</div></div>';
    var extra = u.project.concat(u.selfAssessment);
    if (extra.length) {
      html += '<div class="sent-block"><div class="block-head"><div class="block-title">🎯 项目与自我评价</div><button class="readall" data-readall="extra-box">▶ 全部朗读</button></div><div class="dlg-box" id="extra-box">' +
        extra.map(function (en) { return lineHtml(en, '', ''); }).join('') + '</div></div>';
    }
    html += '<div class="sent-block"><div class="block-head"><div class="block-title">📖 课堂用语（全册）</div><button class="readall" data-readall="classroom-box">▶ 全部朗读</button></div><div class="dlg-box" id="classroom-box">' +
      D.classroom.map(function (c) { return lineHtml(c.en, c.zh, ''); }).join('') + '</div></div>';
    $('sentence-box').innerHTML = html;
  }
  function renderChants(u) {
    var blocks = u.chants.map(function (c, i) {
      return '<div class="chant-card">' +
        '<div class="chant-head"><span>' + c.titleZh + '</span>' +
        '<button class="chant-play" data-chant="' + i + '" data-kind="chant">▶ 逐句朗读</button></div>' +
        c.lines.map(function (ln) {
          return '<div class="chant-line" data-line="' + ln.en.replace(/"/g, '&quot;') + '">' +
            '<span class="ch-en">' + ln.en + '</span>' +
            '<span class="ch-zh">' + ln.zh + '</span>' +
            '<button class="speaker-btn sm" data-speak="' + ln.en.replace(/"/g, '&quot;') + '">🔊</button></div>';
        }).join('') + '</div>';
    });
    blocks.push('<div class="chant-card story-card">' +
      '<div class="chant-head"><span>📖 Story time · ' + D.story.titleZh + '</span>' +
      '<button class="chant-play" data-kind="story">▶ 逐句朗读</button></div>' +
      D.story.lines.map(function (ln) {
        return '<div class="chant-line" data-line="' + ln.en.replace(/"/g, '&quot;') + '">' +
          '<span class="ch-en">' + ln.en + '</span><span class="ch-zh">' + ln.zh + '</span>' +
          '<button class="speaker-btn sm" data-speak="' + ln.en.replace(/"/g, '&quot;') + '">🔊</button></div>';
      }).join('') + '</div>');
    blocks.push('<div class="chant-card letters-card">' +
      '<div class="chant-head"><span>🔤 字母表（本册 a-l / 附 26 字母）</span>' +
      '<button class="chant-play" data-kind="abc">▶ 字母歌</button></div>' +
      '<div class="letter-grid">' + D.letters.map(function (l) {
        return '<button class="letter-item' + (l.common ? ' common' : '') + '" data-speak="' + l.lower + '">' +
          '<b>' + l.upper + l.lower + '</b><small>' + l.examples[0] + '</small></button>';
      }).join('') + '</div></div>');
    $('chant-box').innerHTML = blocks.join('');
  }
  function renderBadges() {
    $('badge-body').innerHTML = D.units.map(function (u) {
      var got = unitCleared(u.id);
      return '<div class="badge-card' + (got ? '' : ' locked') + '">' +
        '<div class="bg-emoji">' + (got ? u.badge.emoji : '🔒') + '</div>' +
        '<div class="bg-name">' + u.badge.name + '</div>' +
        '<div class="bg-unit">Unit ' + u.no + ' · ' + u.title + '</div></div>';
    }).concat(['<div class="badge-card' + (getLevelStar('grand', 'boss') >= 2 ? '' : ' locked') + '">' +
      '<div class="bg-emoji">' + (getLevelStar('grand', 'boss') >= 2 ? '🏆' : '🔒') + '</div>' +
      '<div class="bg-name">全册小达人</div><div class="bg-unit">通关全册大Boss</div></div>']).join('');
  }
  function renderWrong() {
    var box = $('wrong-list');
    if (!S.wrong.length) { box.innerHTML = '<div class="empty-state">还没有错题，继续闯关吧 🎉</div>'; return; }
    box.innerHTML = S.wrong.map(function (w) {
      return '<div class="wrong-word"><span class="ww-emoji">' + w.emoji + '</span>' +
        '<span class="ww-en">' + w.en + '</span><span class="ww-zh">' + w.zh + '</span>' +
        '<button class="speaker-btn" data-speak="' + w.en + '">🔊</button></div>';
    }).join('');
  }
  function renderParent() {
    $('parent-progress').innerHTML = D.units.map(function (u) {
      var st = S.progress[u.id], lv = st && st.levels ? st.levels : {};
      var done = LEVELS.filter(function (l) { return lv[l.key]; }).length;
      return '<div class="prow"><span>Unit ' + u.no + ' ' + u.title + '</span>' +
        '<span>' + done + '/' + LEVELS.length + ' 关 · 词 ' + learnedCount(u) + '/' + u.words.length + ' · ⭐' + unitStar(u.id) + '</span></div>';
    }).join('') + '<div class="prow"><span>全册大Boss</span><span>' + (getLevelStar('grand', 'boss') ? '已挑战 ⭐' + getLevelStar('grand', 'boss') : '未挑战') + '</span></div>';
    $('parent-wrong').innerHTML = S.wrong.length
      ? S.wrong.map(function (w) {
          return '<div class="prow"><span>' + w.en + ' ' + w.emoji + '</span>' +
            '<span>' + w.zh + ' ×' + (w.count || 1) + '</span></div>';
        }).join('')
      : '<div class="hint-line">暂无错题</div>';
    $('foot-note').textContent = D.meta.book + ' · ' + D.meta.grade + ' · ' + D.meta.edition;
    syncSeg('rate-seg', 'data-rate', String(S.rate));
    syncSeg('sound-seg', 'data-sound', S.sound ? '1' : '0');
    syncSeg('seq-seg', 'data-seq', S.sequential ? '1' : '0');
  }
  function syncSeg(id, attr, value) {
    var box = $(id);
    if (!box) return;
    var btns = box.querySelectorAll('button');
    for (var i = 0; i < btns.length; i++) {
      if (btns[i].getAttribute(attr) === value) btns[i].classList.add('on');
      else btns[i].classList.remove('on');
    }
  }

  /* ---------- 游戏引擎 ---------- */
  function startLevel(uid, level, part) {
    if (typeof part !== 'number') part = currentPart;
    var u = getUnit(uid);
    if (!u) return;
    var qs = buildUnitQuestions(u, level, part);
    if (!qs.length) { toast('这一关暂时没有题目'); return; }
    G = { uid: uid, level: level, part: part, qs: qs, idx: 0, wrongIdx: {}, cleanPass: 0, mistakes: 0, correct: 0, locked: false };
    $('game-title').textContent = (level === 'boss' || level === 'review' ? (level === 'boss' ? '👑 ' : '📚 ') : '') +
      levelName(level) + (part >= 0 ? ' · ' + u.parts[part].name + '段' : '');
    show('game');
    renderQuestion();
  }
  function startGrand() {
    var qs = buildGrandQuestions();
    G = { uid: 'grand', level: 'grandboss', part: -1, qs: qs, idx: 0, wrongIdx: {}, cleanPass: 0, mistakes: 0, correct: 0, locked: false };
    $('game-title').textContent = '🏆 全册大Boss';
    show('game');
    renderQuestion();
  }
  function startWrongReview() {
    var qs = buildWrongQuestions();
    if (!qs) return;
    G = { uid: 'review', level: 'wrongReview', part: -1, qs: qs, idx: 0, wrongIdx: {}, cleanPass: 0, mistakes: 0, correct: 0, locked: false, reviewWords: qs.map(function (q) { return q.target; }) };
    $('game-title').textContent = '🔁 错题复习';
    show('game');
    renderQuestion();
  }
  function renderQuestion() {
    if (G.idx >= G.qs.length) { finish(); return; }
    var q = G.qs[G.idx];
    G.locked = false;
    matchSel = null;
    $('progress-count').textContent = (G.idx + 1) + '/' + G.qs.length;
    $('progress-fill').style.width = Math.round(G.idx / G.qs.length * 100) + '%';
    $('feedback-bar').innerHTML = '';
    var body = $('game-body');
    if (q.type === 'listen') renderListen(body, q);
    else if (q.type === 'picture') renderPicture(body, q);
    else if (q.type === 'match') renderMatch(body, q);
    else if (q.type === 'sentence') renderSentence(body, q);
    else renderSpell(body, q);
  }
  function nameHint(w) { return w && w.tag === 'name' ? '<span class="po-label">' + w.en.charAt(0) + '</span>' : ''; }
  function renderListen(box, q) {
    box.innerHTML = '<div class="q-card">' +
      '<div class="q-instruction">👂 听一听，选出你听到的单词</div>' +
      '<button class="speaker-big" data-speak="' + q.target.en + '">🔊</button>' +
      '<div class="speaker-hint">点喇叭可以反复听</div>' +
      '<div class="pic-options">' + q.options.map(function (o) {
        return '<button class="pic-option" data-ans="' + o.en + '">' + o.emoji + nameHint(o) + '</button>';
      }).join('') + '</div></div>';
    setTimeout(function () { if (G) speak(q.target.en); }, 250);
  }
  function renderPicture(box, q) {
    box.innerHTML = '<div class="q-card">' +
      '<div class="q-instruction">🖼️ 看图，选出正确的英文单词</div>' +
      '<div style="font-size:84px;line-height:1.2;margin:6px 0">' + q.target.emoji + nameHint(q.target) + '</div>' +
      '<div class="opt-options">' + q.options.map(function (o) {
        return '<button class="opt-btn" data-ans="' + o.en + '">' + o.en + '</button>';
      }).join('') + '</div></div>';
  }
  function renderSentence(box, q) {
    var s = q.sentence, parts = s.text.split('___');
    box.innerHTML = '<div class="q-card">' +
      '<div class="q-instruction">💬 选出正确的单词，补全句子</div>' +
      '<div class="q-text">' + parts[0] + '<span class="blank">___</span>' + (parts[1] || '') + '</div>' +
      '<div class="q-zh">' + s.zh + '</div>' +
      '<div class="opt-options">' + q.options.map(function (o) {
        return '<button class="opt-btn" data-ans="' + o + '">' + o + '</button>';
      }).join('') + '</div></div>';
  }
  function renderSpell(box, q) {
    var w = findWord(q.word), emoji = w ? w.emoji : '🔤';
    box.innerHTML = '<div class="q-card">' +
      '<div class="q-instruction">🔤 点字母，拼出这个单词</div>' +
      '<button class="speaker-big" data-speak="' + q.word + '">🔊</button>' +
      '<div style="font-size:40px;margin:4px 0">' + emoji + '</div>' +
      (w ? '<div class="q-zh">' + w.zh + '</div>' : '') +
      '<div class="word-slots" id="word-slots">' + q.letters.map(function () { return '<div class="slot"></div>'; }).join('') + '</div>' +
      '<div class="letter-bank" id="letter-bank">' + q.letters.map(function (c, i) {
        return '<button class="letter-tile" data-i="' + i + '">' + c + '</button>';
      }).join('') + '</div></div>';
    setTimeout(function () { if (G) speak(q.word); }, 250);
  }
  function renderMatch(box, q) {
    box.innerHTML = '<div class="q-card">' +
      '<div class="q-instruction">🔗 先点英文，再点对应的图片</div>' +
      '<div class="match-area">' +
        '<div class="match-col">' + shuffle(q.pairs).map(function (p) {
          return '<button class="match-item" data-side="L" data-en="' + p.en + '">' + p.en + '</button>';
        }).join('') + '</div>' +
        '<div class="match-col">' + shuffle(q.pairs).map(function (p) {
          return '<button class="match-item" data-side="R" data-en="' + p.en + '">' +
            '<span class="mi-emoji">' + p.emoji + '</span><span>' + p.zh + '</span></button>';
        }).join('') + '</div>' +
      '</div></div>';
  }

  /* ---------- 答题 ---------- */
  function feedback(ok, msg) {
    $('feedback-bar').innerHTML = '<div class="feedback-msg ' + (ok ? 'ok' : 'no') + '">' +
      (ok ? '⭐ ' : '💛 ') + msg + '</div>';
  }
  function recordWrong(en) {
    var w = findWord(en);
    if (!w) return;
    var found = null;
    for (var i = 0; i < S.wrong.length; i++) if (S.wrong[i].en === w.en) { found = S.wrong[i]; break; }
    if (found) { found.count = (found.count || 0) + 1; found.hits = 0; }
    else S.wrong.push({ en: w.en, zh: w.zh, emoji: w.emoji, unitId: w.unit, count: 1, hits: 0 });
    save();
  }
  function addReviewHit(en) {
    S.wrong.forEach(function (x) { if (x.en === en) x.hits = (x.hits || 0) + 1; });
    S.wrong = S.wrong.filter(function (x) { return (x.hits || 0) < 2; });
    save();
  }
  function handleChoice(btn) {
    if (G.locked) return;
    var q = G.qs[G.idx];
    var ans = btn.getAttribute('data-ans');
    var correct = (q.type === 'sentence') ? (ans === q.sentence.answer) : (ans === q.target.en);
    if (correct) {
      G.locked = true; G.correct++;
      if (!G.wrongIdx[G.idx]) { G.wrongIdx[G.idx] = true; G.cleanPass++; }
      else G.wrongIdx[G.idx] = 'retried';
      btn.classList.add('correct');
      beep(true); feedback(true, pick(PRAISE));
      if (q.type === 'sentence') {
        (function (txt) { setTimeout(function () { speak(txt); }, 180); })(q.sentence.text.replace('___', q.sentence.answer));
      }
      if (q.type !== 'sentence') markAsked(q.target.en, true);
      if (G.level === 'wrongReview') addReviewHit(q.type === 'sentence' ? q.sentence.answer : q.target.en);
      setTimeout(nextQuestion, 1000);
    } else {
      G.mistakes++;
      if (q.type !== 'sentence') markAsked(q.target.en, false);
      recordWrong(q.type === 'sentence' ? q.sentence.answer : q.target.en);
      beep(false); btn.classList.add('wrong'); feedback(false, '再试一次吧！');
      (function (b) { setTimeout(function () { b.classList.remove('wrong'); }, 650); })(btn);
    }
  }
  function handleLetter(tile) {
    if (G.locked) return;
    var slots = $('word-slots').querySelectorAll('.slot'), empty = null;
    for (var i = 0; i < slots.length; i++) if (!slots[i].classList.contains('filled')) { empty = slots[i]; break; }
    if (!empty) return;
    empty.textContent = tile.textContent;
    empty.classList.add('filled');
    empty.setAttribute('data-i', tile.getAttribute('data-i'));
    tile.classList.add('used');
    if (!$('word-slots').querySelector('.slot:not(.filled)')) checkSpell();
  }
  function handleSlot(slot) {
    if (G.locked) return;
    var tile = $('letter-bank').querySelector('[data-i="' + slot.getAttribute('data-i') + '"]');
    if (tile) tile.classList.remove('used');
    slot.textContent = ''; slot.classList.remove('filled'); slot.removeAttribute('data-i');
  }
  function checkSpell() {
    var q = G.qs[G.idx], slots = $('word-slots').querySelectorAll('.slot'), spelled = '';
    for (var i = 0; i < slots.length; i++) spelled += slots[i].textContent;
    if (spelled === q.word) {
      G.locked = true; G.correct++;
      if (!G.wrongIdx[G.idx]) { G.wrongIdx[G.idx] = true; G.cleanPass++; }
      else G.wrongIdx[G.idx] = 'retried';
      markAsked(q.word, true);
      beep(true); feedback(true, pick(PRAISE)); speak(q.word);
      if (G.level === 'wrongReview') addReviewHit(q.word);
      setTimeout(nextQuestion, 1000);
    } else {
      G.mistakes++; markAsked(q.word, false); recordWrong(q.word);
      beep(false); feedback(false, '再试一次吧！');
      G.locked = true;
      setTimeout(function () {
        for (var i = 0; i < slots.length; i++) {
          slots[i].textContent = ''; slots[i].classList.remove('filled'); slots[i].removeAttribute('data-i');
        }
        var tiles = $('letter-bank').querySelectorAll('.letter-tile');
        for (var j = 0; j < tiles.length; j++) tiles[j].classList.remove('used');
        G.locked = false;
      }, 700);
    }
  }
  function handleMatchItem(item) {
    if (G.locked || item.classList.contains('matched')) return;
    var side = item.getAttribute('data-side'), en = item.getAttribute('data-en');
    if (side === 'L') {
      var all = $('game-body').querySelectorAll('.match-item[data-side="L"]');
      for (var i = 0; i < all.length; i++) all[i].classList.remove('selected');
      item.classList.add('selected'); matchSel = item; speak(en);
      return;
    }
    if (!matchSel) { feedback(false, '先点左边的英文哦！'); return; }
    var leftEn = matchSel.getAttribute('data-en');
    if (leftEn === en) {
      var m = matchSel;
      m.classList.remove('selected'); m.classList.add('matched'); item.classList.add('matched');
      matchSel = null; G.correct++;
      if (!G.wrongIdx[G.idx]) { G.wrongIdx[G.idx] = true; G.cleanPass++; }
      else G.wrongIdx[G.idx] = 'retried';
      markAsked(en, true);
      beep(true); feedback(true, '配对成功！');
      if (!$('game-body').querySelector('.match-item:not(.matched)')) { G.locked = true; setTimeout(nextQuestion, 900); }
    } else {
      G.mistakes++; markAsked(leftEn, false); recordWrong(leftEn);
      beep(false); feedback(false, '再试一次吧！');
      item.classList.add('wrong');
      var old = matchSel;
      setTimeout(function () { item.classList.remove('wrong'); if (old) old.classList.remove('selected'); }, 650);
      matchSel = null;
    }
  }
  function nextQuestion() { G.idx++; matchSel = null; renderQuestion(); }

  function finish() {
    $('progress-fill').style.width = '100%';
    if (G.level === 'wrongReview') {
      show('result');
      $('result-emoji').textContent = '📕';
      $('result-title').textContent = '复习完成！';
      $('result-stars').textContent = '';
      $('result-line').textContent = '答对 ' + G.correct + '/' + G.qs.length + ' 题，答对两次的单词已移出错题本';
      $('reward-card').style.display = 'none';
      $('btn-next').style.display = 'none';
      playSound('star');
      return;
    }
    var passed, star, wrongCount = 0;
    Object.keys(G.wrongIdx).forEach(function (k) { if (G.wrongIdx[k] === 'retried') wrongCount++; });
    if (G.level === 'boss' || G.level === 'grandboss') {
      var need = G.level === 'grandboss' ? 16 : 8;
      var total = G.level === 'grandboss' ? 20 : 10;
      passed = G.cleanPass >= need;
      star = passed ? (G.cleanPass === total ? 3 : 2) : 1;
    } else {
      passed = true;
      star = wrongCount === 0 ? 3 : (wrongCount <= 2 ? 2 : 1);
    }
    var wasClearedBefore = G.level === 'grandboss'
      ? getLevelStar('grand', 'boss') >= 2
      : unitCleared(G.uid);
    if (G.level === 'grandboss') setLevelStar('grand', 'boss', star);
    else setLevelStar(G.uid, starKey(G.level, G.part), star);

    show('result');
    $('result-emoji').textContent = passed ? '🎉' : '💪';
    $('result-title').textContent = passed ? '太棒啦！' : '差一点点！';
    $('result-stars').textContent = '★'.repeat(star) + '☆'.repeat(3 - star);
    $('result-line').textContent = '首次答对 ' + G.cleanPass + '/' + G.qs.length + ' 题' +
      (G.level === 'grandboss' ? (passed ? '，全册通关！' : '，首次答对 16 题就能通关哦') :
       (G.level === 'boss' ? (passed ? '，Boss 通关！' : '，首次答对 8 题就能通关哦') : ''));
    if (passed && (G.level === 'boss' || G.level === 'grandboss')) {
      var isGrand = G.level === 'grandboss';
      var u = isGrand ? null : getUnit(G.uid);
      var name = isGrand ? '全册小达人' : u.badge.name;
      var emoji = isGrand ? '🏆' : u.badge.emoji;
      var newBadge = !wasClearedBefore;
      $('reward-card').style.display = 'block';
      $('reward-card').innerHTML = '<span class="rw-emoji">' + emoji + '</span>' +
        '<span class="rw-name">' + (newBadge ? '获得徽章：' : '再次获得：') + name + '</span>';
      confetti(); playSound('win');
    } else if (passed && star === 3) {
      $('reward-card').style.display = 'block';
      $('reward-card').innerHTML = '<span class="rw-emoji">🎊</span><span class="rw-name">三星满分！获得贴纸一枚</span>';
      confetti(); playSound('star');
    } else {
      $('reward-card').style.display = 'none';
    }
    $('btn-next').style.display = '';
    $('btn-next').textContent = '下一关 ›';
  }

  function goNext() {
    if (!G) return;
    if (G.uid === 'review') { renderWrong(); show('wrong'); return; }
    if (G.uid === 'grand') { renderMap(); show('map'); return; }
    var u = getUnit(G.uid);
    var idx = LEVELS.findIndex(function (l) { return l.key === G.level; });
    if (idx < LEVELS.length - 1) {
      var nextKey = LEVELS[idx + 1].key;
      if (levelOpen(G.uid, nextKey, idx + 1)) startLevel(G.uid, nextKey, G.part);
      else { renderUnit(G.uid); show('unit'); }
      return;
    }
    var ui = D.units.findIndex(function (x) { return x.id === G.uid; });
    if (ui < D.units.length - 1) {
      var nid = D.units[ui + 1].id;
      if (unitOpen(ui + 1)) { currentUnitId = nid; currentPart = -1; renderUnit(nid); show('unit'); }
      else { renderUnit(G.uid); show('unit'); }
      return;
    }
    renderMap(); show('map');
  }

  /* ---------- 事件绑定 ---------- */
  document.addEventListener('click', function (e) {
    if (!e.target.closest('[data-ans],.letter-tile,.match-item,.slot,[data-speak],.chant-line,.dlg-line')) playSound('click');
    var g = e.target.closest('[data-go]');
    if (!g) return;
    var p = g.getAttribute('data-go');
    if (p === 'map') renderMap();
    if (p === 'badges') renderBadges();
    if (p === 'wrong') renderWrong();
    if (p === 'parent') renderParent();
    show(p);
  });
  $('btn-start').addEventListener('click', function () { renderMap(); show('map'); });
  $('map-path').addEventListener('click', function (e) {
    var isl = e.target.closest('[data-unit]');
    if (!isl || isl.classList.contains('locked')) return;
    currentUnitId = isl.getAttribute('data-unit');
    currentPart = -1;
    renderUnit(currentUnitId); show('unit');
  });
  $('grand-box').addEventListener('click', function (e) {
    if (!e.target.closest('#btn-grand') || e.target.closest('#btn-grand').classList.contains('locked')) return;
    startGrand();
  });
  $('level-grid').addEventListener('click', function (e) {
    var c = e.target.closest('[data-level]');
    if (c && !c.classList.contains('locked')) startLevel(currentUnitId, c.getAttribute('data-level'));
  });
  $('part-tabs').addEventListener('click', function (e) {
    var t = e.target.closest('[data-part]');
    if (!t) return;
    currentPart = parseInt(t.getAttribute('data-part'), 10);
    renderPartTabs(getUnit(currentUnitId));
    renderLevels(getUnit(currentUnitId));
    renderWordPart();
  });
  // 单词卡 / 字母格：点喇叭朗读
  $('word-cards').addEventListener('click', function (e) {
    var sp = e.target.closest('[data-speak]');
    if (sp) speak(sp.getAttribute('data-speak'));
  });
  // 句子与对话：整块朗读 / 单句朗读
  $('sentence-box').addEventListener('click', function (e) {
    var btn = e.target.closest('[data-readall]');
    if (btn) {
      var box = $(btn.getAttribute('data-readall'));
      if (!box) return;
      var lines = Array.prototype.map.call(box.querySelectorAll('.dlg-line'), function (el) {
        var en = el.querySelector('.dlg-en');
        return { en: en ? en.textContent : '', el: el };
      }).filter(function (x) { return x.en; });
      speakLines(lines);
      return;
    }
    var sp = e.target.closest('[data-speak]');
    if (sp) { speak(sp.getAttribute('data-speak')); return; }
    var line = e.target.closest('.dlg-line');
    if (line) {
      var en2 = line.querySelector('.dlg-en');
      if (en2) speakLines([{ en: en2.textContent, el: line }]);
    }
  });
  // 歌谣 / 故事 / 字母歌：逐句高亮朗读
  $('chant-box').addEventListener('click', function (e) {
    var play = e.target.closest('[data-chant]');
    if (play) {
      var kind = play.getAttribute('data-kind');
      var card = play.closest('.chant-card');
      var lines = Array.prototype.map.call(card.querySelectorAll('.chant-line'), function (el) {
        var en = el.querySelector('.ch-en');
        return { en: en ? en.textContent : '', el: el };
      }).filter(function (x) { return x.en; });
      if (!lines.length && kind === 'abc') lines = D.alphabetSong.map(function (t) { return { en: t, el: null }; });
      speakLines(lines);
      return;
    }
    var sp = e.target.closest('[data-speak]');
    if (sp) { speak(sp.getAttribute('data-speak')); return; }
    var line = e.target.closest('.chant-line');
    if (line) {
      var en2 = line.querySelector('.ch-en');
      if (en2) speakLines([{ en: en2.textContent, el: line }]);
    }
  });
  $('game-body').addEventListener('click', function (e) {
    var sp = e.target.closest('[data-speak]');
    if (sp) { speak(sp.getAttribute('data-speak')); return; }
    var lt = e.target.closest('.letter-tile');
    if (lt) { handleLetter(lt); return; }
    var slot = e.target.closest('.slot');
    if (slot && slot.classList.contains('filled')) { handleSlot(slot); return; }
    var mi = e.target.closest('.match-item');
    if (mi) { handleMatchItem(mi); return; }
    var btn = e.target.closest('[data-ans]');
    if (btn) { handleChoice(btn); }
  });
  $('btn-quit').addEventListener('click', function () {
    if (G.uid === 'grand') { renderMap(); show('map'); }
    else if (G.uid === 'review') { renderWrong(); show('wrong'); }
    else { renderUnit(G.uid); show('unit'); }
  });
  $('btn-retry').addEventListener('click', function () {
    if (G.uid === 'grand') startGrand();
    else if (G.uid === 'review') startWrongReview();
    else startLevel(G.uid, G.level, G.part);
  });
  $('btn-next').addEventListener('click', goNext);
  $('btn-back-unit').addEventListener('click', function () {
    if (G.uid === 'grand') { renderMap(); show('map'); }
    else if (G.uid === 'review') { renderWrong(); show('wrong'); }
    else { renderUnit(G.uid); show('unit'); }
  });
  $('btn-review-wrong').addEventListener('click', startWrongReview);
  $('wrong-list').addEventListener('click', function (e) {
    var sp = e.target.closest('[data-speak]');
    if (sp) speak(sp.getAttribute('data-speak'));
  });
  function syncSoundBtn() { $('btn-sound').textContent = S.sound ? '🔊 音效开' : '🔇 音效关'; }
  $('btn-sound').addEventListener('click', function () {
    S.sound = !S.sound; save(); syncSoundBtn();
    syncSeg('sound-seg', 'data-sound', S.sound ? '1' : '0');
  });
  $('rate-seg').addEventListener('click', function (e) {
    var b = e.target.closest('[data-rate]');
    if (!b) return;
    S.rate = parseFloat(b.getAttribute('data-rate')); save();
    syncSeg('rate-seg', 'data-rate', String(S.rate));
  });
  $('sound-seg').addEventListener('click', function (e) {
    var b = e.target.closest('[data-sound]');
    if (!b) return;
    S.sound = b.getAttribute('data-sound') === '1'; save();
    syncSoundBtn(); syncSeg('sound-seg', 'data-sound', S.sound ? '1' : '0');
  });
  $('seq-seg').addEventListener('click', function (e) {
    var b = e.target.closest('[data-seq]');
    if (!b) return;
    S.sequential = b.getAttribute('data-seq') === '1'; save();
    syncSeg('seq-seg', 'data-seq', S.sequential ? '1' : '0');
    renderParent();
    toast(S.sequential ? '已开启按顺序解锁模式' : '已关闭解锁，全部关卡开放');
  });
  $('btn-reset').addEventListener('click', function () {
    if (!confirm('确定要清空所有闯关进度、星星和错题吗？此操作不可撤销。')) return;
    S = defaultState(); save();
    currentPart = -1;
    renderParent(); renderMap(); toast('进度已重置');
  });

  /* ---------- 启动 ---------- */
  syncSoundBtn();
  show('home');
  if (!('speechSynthesis' in window)) {
    setTimeout(function () { toast('当前设备不支持朗读，单词仍可正常学习'); }, 600);
  }
})();
