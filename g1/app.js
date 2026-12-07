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
    { key: 'spell',    name: '字母关', icon: '🔤' },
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
    return {
      progress: {}, wrong: [], stats: {}, sound: true, rate: 0.75, sequential: false,
      xp: 0, streak: 0, lastCheck: '', stickers: [], readDays: [], readCount: 0
    };
  }
  function today() {
    var d = new Date();
    return d.getFullYear() + '-' + ('0' + (d.getMonth() + 1)).slice(-2) + '-' + ('0' + d.getDate()).slice(-2);
  }
  /* ---------- 跟读打卡：录音 / 回放 / 识别打分 / 错词标红 ---------- */
  function escHtml(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c];
    });
  }
  function normWords(s) {
    return String(s || '').toLowerCase()
      .replace(/[^a-z0-9\s]/g, ' ').replace(/\s+/g, ' ').trim().split(' ').filter(Boolean);
  }
  function scoreDetail(target, said) {
    var a = normWords(target), b = normWords(said), m = a.length, n = b.length, d = [], i, j;
    for (i = 0; i <= m; i++) { d[i] = []; d[i][0] = 0; }
    for (j = 0; j <= n; j++) d[0][j] = 0;
    for (i = 1; i <= m; i++) for (j = 1; j <= n; j++) {
      d[i][j] = a[i - 1] === b[j - 1] ? d[i - 1][j - 1] + 1 : Math.max(d[i - 1][j], d[i][j - 1]);
    }
    var ok = [], ii = m, jj = n;
    while (ii > 0 && jj > 0) {
      if (a[ii - 1] === b[jj - 1]) { ok[ii - 1] = true; ii--; jj--; }
      else if (d[ii - 1][jj] >= d[ii][jj - 1]) ii--;
      else jj--;
    }
    var raw = String(target || '').trim().split(/\s+/);
    return {
      score: m ? Math.round(d[m][n] / Math.max(m, n) * 100) : 0,
      heard: said || '',
      words: raw.map(function (w, k) { return { w: w, ok: !!ok[k] || !/[a-z0-9]/i.test(w) }; }),
    };
  }
  function markReading() {
    var t = today();
    S.readCount = (S.readCount || 0) + 1;
    if (S.readDays.indexOf(t) < 0) {
      S.readDays.push(t);
      S.xp = (S.xp || 0) + 5;
      save(); renderHome();
      return { days: S.readDays.length, fresh: true };
    }
    save();
    return { days: S.readDays.length, fresh: false };
  }
  function openReader(text, cn) {
    var old = document.getElementById('reader-modal');
    if (old && old.parentNode) old.parentNode.removeChild(old);
    var box = document.createElement('div');
    box.className = 'modal'; box.id = 'reader-modal';
    box.innerHTML = '<div class="modal-inner reader-inner">' +
      '<h3>🎙 跟读打卡</h3>' +
      '<div class="reader-target">' + escHtml(text) + '</div>' +
      (cn ? '<div class="muted" style="margin-top:4px">' + escHtml(cn) + '</div>' : '') +
      '<div class="tool-row" style="justify-content:center;margin-top:14px;flex-wrap:wrap">' +
      '<button id="rd-say">🔊 听原句</button><button id="rd-rec" class="on">🎙 开始录音</button>' +
      '<button id="rd-stop" disabled>⏹ 停止</button><button id="rd-score">🎤 打分</button></div>' +
      '<div id="rd-status" class="muted" style="text-align:center;margin:8px 0">录音后可回放，再点打分；不支持录音时仍可打分或自评</div>' +
      '<div id="rd-audio" style="text-align:center"></div>' +
      '<div id="rd-detail" class="speak-detail" hidden></div>' +
      '<div class="modal-actions"><button class="primary" id="rd-close">完成</button></div></div>';
    document.body.appendChild(box);
    var heard = '', recording = false;
    function byId(id) { return document.getElementById(id); }
    function status(t) { byId('rd-status').textContent = t; }
    function showDetail(d) {
      byId('rd-detail').hidden = false;
      byId('rd-detail').innerHTML = '<div class="sd-title">发音参考 ' + d.score + ' 分 · 红色为待练习的词</div>' +
        '<div class="sd-words">' + d.words.map(function (x) {
          return '<span class="' + (x.ok ? 'ok' : 'bad') + '">' + escHtml(x.w) + '</span>';
        }).join(' ') + '</div><div class="sd-heard">识别到：' + escHtml(d.heard || '（未识别）') + '</div>';
    }
    byId('rd-say').onclick = function () { speak(text); };
    byId('rd-rec').onclick = function () {
      if (recording) return;
      if (!window.MediaRecorder || !navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
        status('此设备不支持录音，可直接打分或自评'); return;
      }
      status('🔴 正在录音… 请大声朗读');
      byId('rd-rec').disabled = true; byId('rd-stop').disabled = false; heard = '';
      navigator.mediaDevices.getUserMedia({ audio: true }).then(function (stream) {
        var chunks = [];
        try {
          var rec = new MediaRecorder(stream);
          rec.ondataavailable = function (e) { if (e.data && e.data.size) chunks.push(e.data); };
          rec.start(); recording = true;
          var SR = window.SpeechRecognition || window.webkitSpeechRecognition;
          if (SR) {
            try {
              var r = new SR(); r.lang = 'en-US'; r.interimResults = false; r.maxAlternatives = 1;
              r.onresult = function (e) {
                heard = (e.results && e.results[0] && e.results[0][0] && e.results[0][0].transcript) || '';
              };
              r.start();
            } catch (e) { }
          }
          byId('rd-stop').onclick = function () {
            if (!recording) return;
            recording = false; byId('rd-rec').disabled = false; byId('rd-stop').disabled = true;
            status('录音完成，可回放或打分');
            rec.onstop = function () {
              try {
                var blob = new Blob(chunks, { type: rec.mimeType || 'audio/webm' });
                byId('rd-audio').innerHTML = '<audio controls src="' + URL.createObjectURL(blob) + '" style="max-width:100%;height:38px"></audio>';
                var rr = markReading();
                status('🎙 已打卡 · 累计 ' + rr.days + ' 天' + (rr.fresh ? '，首次今天 +5 XP' : ''));
              } catch (e) { }
              stream.getTracks().forEach(function (t) { t.stop(); });
            };
            rec.stop();
          };
        } catch (e) { status('录音启动失败，可自评'); byId('rd-rec').disabled = false; byId('rd-stop').disabled = true; }
      }).catch(function () {
        status('麦克风未授权，可打分或自评');
        byId('rd-rec').disabled = false; byId('rd-stop').disabled = true;
      });
    };
    byId('rd-score').onclick = function () {
      if (!heard) { status('还没听到朗读，请再录一次；若设备不支持可直接自评'); return; }
      showDetail(scoreDetail(text, heard));
      markReading();
      beep(true);
    };
    byId('rd-close').onclick = function () { if (box.parentNode) box.parentNode.removeChild(box); };
  }
  function dayDiff(a, b) {
    var pa = String(a).split('-').map(Number), pb = String(b).split('-').map(Number);
    if (pa.length !== 3 || pb.length !== 3) return 99;
    return Math.round((Date.UTC(pb[0], pb[1] - 1, pb[2]) - Date.UTC(pa[0], pa[1] - 1, pa[2])) / 86400000);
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
        o.xp = Math.max(0, parseInt(o.xp, 10) || 0);
        o.streak = Math.max(0, parseInt(o.streak, 10) || 0);
        o.lastCheck = o.lastCheck || '';
        if (!Array.isArray(o.stickers)) o.stickers = [];
        o.stickers = o.stickers.map(function (x) { return (typeof x === 'string') ? { id: x, label: x, date: '' } : x; });
        if (!Array.isArray(o.readDays)) o.readDays = [];
        o.readCount = Math.max(0, parseInt(o.readCount, 10) || 0);
        for (var uid in o.progress) {
          if (!o.progress[uid] || typeof o.progress[uid] !== 'object') o.progress[uid] = { levels: {} };
          if (!o.progress[uid].levels || typeof o.progress[uid].levels !== 'object') o.progress[uid].levels = {};
          if (!o.progress[uid].learned || typeof o.progress[uid].learned !== 'object') o.progress[uid].learned = {};
        }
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
  function markAsked(en, ok, uid) {
    var st = statOf(en);
    st.asked++;
    if (ok) {
      st.correct++;
      var w = findWord(en);
      var target = (uid && uid !== 'grand' && uid !== 'review') ? uid : (w ? w.unit : '');
      if (target) {
        var p = unitState(target);
        if (!p.learned) p.learned = {};
        p.learned[w ? w.en : en] = true;
      }
    }
    save();
  }
  // 已学 = 真正玩过并答对过的词，且按单元独立计数
  function learnedCount(u) {
    var p = S.progress[u.id], learned = (p && p.learned) || {};
    var n = 0;
    u.words.forEach(function (w) { if (learned[w.en]) n++; });
    return n;
  }
  function isLearned(u, en) {
    var p = S.progress[u.id];
    return !!(p && p.learned && p.learned[en]);
  }
  function addXP(n) { S.xp = Math.max(0, S.xp + n); save(); }
  function starByMistakes(n) { return n === 0 ? 3 : (n <= 2 ? 2 : 1); }
  function checkIn() {
    var t = today();
    if (S.lastCheck === t) return false;
    S.streak = (S.lastCheck && dayDiff(S.lastCheck, t) === 1) ? (S.streak + 1) : 1;
    S.lastCheck = t;
    addXP(5);
    save();
    toast('今日打卡成功 · 连续 ' + S.streak + ' 天，+5 XP');
    return true;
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

  /* ===== 自然拼读：字母音 + 单词拼读 ===== */
  // 字母音用美式短音；say 为 TTS 近似发音文本，ipa 为屏幕显示音标
  var PHONICS_SOUND = {
    a: { ipa: '/æ/', say: 'ah' }, b: { ipa: '/b/', say: 'buh' },
    c: { ipa: '/k/', say: 'kuh' }, d: { ipa: '/d/', say: 'duh' },
    e: { ipa: '/e/', say: 'eh' }, f: { ipa: '/f/', say: 'fuh' },
    g: { ipa: '/g/', say: 'guh' }, h: { ipa: '/h/', say: 'huh' },
    i: { ipa: '/ɪ/', say: 'ih' }, j: { ipa: '/dʒ/', say: 'juh' },
    k: { ipa: '/k/', say: 'kuh' }, l: { ipa: '/l/', say: 'luh' },
    m: { ipa: '/m/', say: 'mm' }, n: { ipa: '/n/', say: 'nn' },
    o: { ipa: '/ɒ/', say: 'ah' }, p: { ipa: '/p/', say: 'puh' },
    q: { ipa: '/kw/', say: 'kwuh' }, r: { ipa: '/r/', say: 'ruh' },
    s: { ipa: '/s/', say: 'sss' }, t: { ipa: '/t/', say: 'tuh' },
    u: { ipa: '/ʌ/', say: 'uh' }, v: { ipa: '/v/', say: 'vuh' },
    w: { ipa: '/w/', say: 'wuh' }, x: { ipa: '/ks/', say: 'ks' },
    y: { ipa: '/j/', say: 'yuh' }, z: { ipa: '/z/', say: 'zzz' }
  };
  function letterSound(lower, el) {
    var p = PHONICS_SOUND[lower];
    if (!p) return;
    if (el) { el.classList.add('speaking'); setTimeout(function () { el.classList.remove('speaking'); }, 1000); }
    speak(p.say);
  }
  // 点单词：先读整词（正确读音），再用自然拼读音逐音素拼读，最后再读一遍整词
  function spellWord(word, el) {
    if (!('speechSynthesis' in window)) { toast('这台设备不支持朗读'); return; }
    stopSpeech();
    if (el) el.classList.add('speaking');
    var token = speechToken, i = 0;
    var letters = word.split('').filter(function (c) { return /[a-z]/i.test(c); });
    // 拼读用自然拼读音（buh / ah / kuh…），不是字母名（bee / ay / see）
    var sounds = letters.map(function (c) {
      return (PHONICS_SOUND[c.toLowerCase()] || {}).say || c;
    });
    var seq = [word].concat(sounds).concat([word]); // 整词 → 拼读 → 整词
    function next() {
      if (token !== speechToken || i >= seq.length) {
        if (el) el.classList.remove('speaking');
        return;
      }
      var item = seq[i++], isWord = (i === 1 || i === seq.length);
      var u = new SpeechSynthesisUtterance(item);
      u.lang = 'en-US'; u.rate = isWord ? S.rate : Math.max(0.75, S.rate * 0.85); u.pitch = 1.15;
      var v = pickVoice(); if (v) u.voice = v;
      var done = false, timer;
      function adv() {
        if (done || token !== speechToken) return;
        done = true; if (timer) clearTimeout(timer);
        setTimeout(next, isWord ? 120 : 90);
      }
      u.onend = adv; u.onerror = adv;
      timer = setTimeout(adv, Math.max(650, item.length * 200 / Math.max(S.rate, 0.5)));
      try { window.speechSynthesis.speak(u); } catch (e) { adv(); }
    }
    next();
  }
  // 连读本册字母音（a-l）
  function playLetterSounds() {
    if (!('speechSynthesis' in window)) { toast('这台设备不支持朗读'); return; }
    var lines = D.letters.filter(function (l) { return l.unit; }).map(function (l) {
      return { en: (PHONICS_SOUND[l.lower] || {}).say || l.lower, el: null };
    });
    speakLines(lines);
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
  // 虚词不用 emoji 猜图，改显示中文文字卡
  var NO_PIC = { "I'm": 1, please: 1, my: 1, a: 1, what: 1, this: 1, "It's": 1, no: 1,
                 "how many": 1, "how old": 1, you: 1, colour: 1, world: 1 };
  function noPic(w) { return !!(NO_PIC[w.en] || (w && w.noPic)); }
  function initial(w) { return (String(w.en).charAt(0) || '').toLowerCase(); }
  function uniqueInitials(list) {
    var seen = {}, out = [];
    list.forEach(function (w) {
      var k = initial(w);
      if (!k || seen[k]) return;
      seen[k] = true; out.push(w);
    });
    return out;
  }
  // 不放回抽词（只按词本身去重，保证覆盖全部词）
  function pickUniqueWords(pool, n, used) {
    used = used || {};
    var cand = shuffle(pool.filter(function (w) { return !used[w.en]; }));
    var out = cand.slice(0, n);
    out.forEach(function (w) { used[w.en] = true; });
    return out;
  }
  // 首字母题专用：首字母也不能重复
  function pickUniqueInitials(pool, n, used) {
    used = used || {};
    var cand = uniqueInitials(shuffle(pool.filter(function (w) { return !used[w.en]; })));
    var out = cand.slice(0, n);
    out.forEach(function (w) { used[w.en] = true; });
    return out;
  }
  function optsFor(w, u) {
    var seen = {}, picks = [];
    function add(list) {
      uniqueInitials(shuffle(list)).forEach(function (x) {
        if (picks.length >= 3) return;
        if (x.en === w.en || seen[initial(x)]) return;
        seen[initial(x)] = true; picks.push(x);
      });
    }
    var local = u ? learnedPool(u) : allWords();
    add(local.filter(function (x) { return initial(x) !== initial(w); }));
    if (picks.length < 3) add(allWords().filter(function (x) { return initial(x) !== initial(w); }));
    return shuffle([w].concat(picks));
  }
  function makeListen(pool, u, n, used) {
    return pickUniqueWords(pool, n, used).map(function (t) {
      return { type: 'listen', target: t, options: optsFor(t, u) };
    });
  }
  function makePicture(pool, u, n, used) {
    return pickUniqueWords(pool, n, used).map(function (t) {
      return { type: 'picture', target: t, options: optsFor(t, u) };
    });
  }
  // 5 轮配对：每轮 4 组，全部不重复，覆盖本单元所有词
  function makeMatchRounds(pool, u, rounds) {
    var used = {}, out = [], src = shuffle(pool.slice()), guard = 0;
    for (var r = 0; r < rounds; r++) {
      var pairs = [];
      while (pairs.length < 4 && src.length && guard++ < 500) {
        var w = src.shift();
        if (used[w.en]) continue;
        used[w.en] = true; pairs.push(w);
      }
      if (!pairs.length) break;
      // 词数不能整除 4 时，补足 4 组（跨轮最多重复 1 词，保证「每轮 4 组」）
      while (pairs.length < 4) {
        var extra = pool.filter(function (x) {
          return !pairs.some(function (p) { return p.en === x.en; });
        })[0];
        if (!extra) break;
        pairs.push(extra);
      }
      out.push({ type: 'match', pairs: shuffle(pairs), round: out.length + 1, totalRounds: rounds });
    }
    return out;
  }
  function makeSentence(u, n, used) {
    var ss = shuffle(u.sentences.slice()), out = [];
    used = used || {};
    for (var i = 0; i < ss.length && out.length < (n || ss.length); i++) {
      var key = ss[i].text + '|' + ss[i].answer;
      if (used[key]) continue;
      used[key] = true;
      out.push({ type: 'sentence', sentence: ss[i], options: shuffle(ss[i].options) });
    }
    return out;
  }
  // 给上句选下句：课本对话问答对，干扰项也是课本原句
  var pairUsedGlobal = {};
  function makeSentenceNext(u, n) {
    var pool = (D.dialogPairs || []).filter(function (p) {
      return !u || !p.unit || p.unit === u.id;
    });
    if (!pool.length) pool = (D.dialogPairs || []).slice();
    var out = [];
    shuffle(pool).forEach(function (p) {
      if (out.length >= n) return;
      if (pairUsedGlobal[p.q]) return;
      pairUsedGlobal[p.q] = true;
      out.push({ type: 'sentenceNext', pair: p, options: shuffle([p.a].concat(p.opts)) });
    });
    return out;
  }
  function unitLetters(u) {
    var chars = (u.letters && u.letters.chars) || [], out = [];
    chars.forEach(function (c) {
      var found = D.letters.filter(function (l) { return l.lower === c; })[0];
      out.push(found || { upper: c.toUpperCase(), lower: c, examples: [] });
    });
    return out;
  }
  // 字母关①：听音选字母（只考小写字母名/音）
  function makeLetterName(u, n, used) {
    var ls = shuffle(unitLetters(u)).filter(function (l) { return !used[l.lower]; });
    // 本单元字母不足时，用本册已学字母（a-l）补足，保证字母关练习量
    if (ls.length < n) {
      var have = {};
      ls.forEach(function (l) { have[l.lower] = 1; });
      var extra = shuffle(D.letters.filter(function (l) { return l.unit && !have[l.lower] && !used[l.lower]; }));
      for (var k = 0; k < extra.length && ls.length < n; k++) { ls.push(extra[k]); have[extra[k].lower] = 1; }
    }
    return ls.slice(0, n).map(function (l) {
      used[l.lower] = true;
      var others = shuffle(D.letters.filter(function (x) { return x.lower !== l.lower; })).slice(0, 3);
      return {
        type: 'letterName', answer: l.lower, letter: l,
        target: { en: l.lower, zh: '字母 ' + l.upper, emoji: '🔤', tag: 'letter' },
        options: shuffle([l.lower].concat(others.map(function (x) { return x.lower; })))
      };
    });
  }
  // 字母关②：首字母配对（只拼首字母，不拼整词）
  function makeLetterInitial(pool, u, n, used) {
    var words = pickUniqueInitials(pool.filter(function (w) { return w.en.indexOf(' ') < 0; }), n, used);
    return words.map(function (w) {
      var ch = initial(w);
      var others = shuffle(D.letters.filter(function (x) { return x.lower !== ch; })).slice(0, 3);
      return {
        type: 'letterInitial', answer: ch, target: w,
        options: shuffle([ch].concat(others.map(function (x) { return x.lower; })))
      };
    });
  }
  function buildUnitQuestions(u, level, part) {
    var pool = wordPool(u, part), used = {}, letterUsed = {}, sentUsed = {};
    if (level === 'listen') return makeListen(pool, u, pool.length, used);
    if (level === 'picture') return makePicture(pool, u, pool.length, used);
    if (level === 'match') return makeMatchRounds(pool, u, 5);
    if (level === 'sentence') return shuffle(
      makeSentence(u, u.sentences.length, sentUsed).concat(makeSentenceNext(u, 4)));
    if (level === 'spell') {
      var a = makeLetterName(u, 3, letterUsed);
      var b = makeLetterInitial(pool, u, 3, used);
      return shuffle(a.concat(b));
    }
    if (level === 'boss') {
      var gens = [
        function () { return makeListen(pool, u, 1, used)[0]; },
        function () { return makePicture(pool, u, 1, used)[0]; },
        function () { return makeSentence(u, 1, sentUsed)[0]; },
        function () { return makeSentenceNext(u, 1)[0]; },
        function () { return makeLetterInitial(pool, u, 1, used)[0]; },
        function () { return makeLetterName(u, 1, letterUsed)[0]; }
      ];
      var qs = [], gi = 0;
      while (qs.length < 9 && gi < 80) {
        var q = gens[gi % gens.length]();
        gi++;
        if (q) qs.push(q);
      }
      return shuffle(qs).concat(makeMatchRounds(pool, u, 1));
    }
    if (level === 'review') {
      var all = [];
      all = all.concat(makeListen(pool, u, 4, used));
      all = all.concat(makePicture(pool, u, 4, used));
      all = all.concat(makeSentence(u, 4, sentUsed));
      all = all.concat(makeSentenceNext(u, 2));
      all = all.concat(makeLetterInitial(pool, u, 2, used));
      all = all.concat(makeLetterName(u, 2, letterUsed));
      return shuffle(all).slice(0, 14).concat(makeMatchRounds(pool, u, 1));
    }
    return [];
  }
  function buildGrandQuestions() {
    var all = allWords(), used = {}, sentUsed = {}, qs = [];
    qs = qs.concat(makeListen(all, null, 6, used));
    qs = qs.concat(makePicture(all, null, 6, used));
    D.units.forEach(function (u) { qs = qs.concat(makeSentence(u, 1, sentUsed)); });
    qs = qs.concat(makeSentenceNext(null, 4));
    qs = qs.concat(makeLetterInitial(all, null, 5, used));
    return shuffle(qs).slice(0, 19).concat(makeMatchRounds(all, null, 1));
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

  /* ---------- 场景图：简笔 SVG，人物靠衣服/动作/物品区分，不靠肤色 ---------- */
  var LOOKS = {
    'Ken': ['#3F7FBF', '📖'], 'Ann': ['#E46A6A', '🎈'], 'Li Ran': ['#3FA88C', '🎩'],
    'Beibei': ['#8E6BD1', '🧸'], 'Li Wei': ['#E8A33D', '🎒'], 'Lily': ['#D36FA8', '🌸'],
    'Mum': ['#C05252', '☕'], 'Dad': ['#4A6FA5', '📰'], 'Chen Zhe': ['#5A8F63', '📘'],
    'Cindy': ['#D97A5A', '🎀'], 'Coco': ['#7A6FC4', '🍬'], 'Jack': ['#4F86A8', '⚽'],
    'Lin Li': ['#C46E8A', '🎨'], 'Mike': ['#6B8E4E', '🏀'], 'Lisa': ['#B06BA8', '🎵'],
    'Li Mei': ['#D4844A', '🌻'], 'Jay': ['#5B7FB5', '🎧'], 'Lulu': ['#8B9B3F', '🤖'],
    'Ms Chen': ['#B85C6A', '📋'], 'Andy': ['#3E8E9B', '🚗'], 'Liu Miao': ['#A873B8', '🪁'],
    'Mr Wang': ['#5276A6', '📐'], 'Lucy': ['#D07BA0', '🎀'], 'Lin Hao': ['#6E9C63', '🎾']
  };
  var PAIRS = {
    'bag': '📚', 'book': '✏️', 'pencil': '📄', 'ruler': '📐', 'hat': '🌟', 'key': '🚪',
    'kite': '☁️', 'lock': '🔑', 'lollipop': '🍬', 'gift': '🎀', 'hammer': '🔩',
    'apple': '🍃', 'banana': '🍌', 'ice cream': '🍦', 'jacket': '🧣', 'jeep': '🛞',
    'insect': '🌿', 'jump': '🦘', 'fish': '🌊', 'frog': '🪷', 'egg': '🍳', 'elephant': '🌳',
    'duck': '💧', 'dog': '🦴', 'cat': '🧶', 'cow': '🌾', 'sun': '🌻', 'sea': '🏖️',
    'tree': '🌿', 'robot': '⚙️', 'teacher': '📋', 'friend': '🤝', 'family': '🏠',
    'birthday': '🎁', 'December': '❄️', 'zoo': '🦁', 'door': '🔒', 'number': '🔢',
    'team': '👥', 'child': '🧒', 'boys': '👦', 'world': '🌍'
  };
  function colorFrom(s) {
    var h = 0;
    for (var i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) % 360;
    return 'hsl(' + h + ',55%,55%)';
  }
  function svgWrap(inner, size) {
    var n = size || 80;
    return '<svg class="scene-svg" viewBox="0 0 120 120" width="' + n + '" height="' + n + '" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">' +
      '<rect x="0" y="0" width="120" height="120" rx="18" fill="#F4FAFF"/>' + inner + '</svg>';
  }
  function personSvg(w, size) {
    var look = LOOKS[w.en] || [colorFrom(w.en), '⭐'];
    return svgWrap('<circle cx="60" cy="112" r="50" fill="#DCF0E2"/>' +
      '<path d="M36 118 L40 78 Q60 68 80 78 L84 118 Z" fill="' + look[0] + '"/>' +
      '<circle cx="60" cy="52" r="21" fill="#F0C08A"/>' +
      '<circle cx="53" cy="50" r="2.4" fill="#3B2A1A"/><circle cx="67" cy="50" r="2.4" fill="#3B2A1A"/>' +
      '<path d="M54 62 Q60 68 66 62" stroke="#3B2A1A" stroke-width="2.4" fill="none" stroke-linecap="round"/>' +
      '<path d="M78 84 L94 64" stroke="#F0C08A" stroke-width="7" stroke-linecap="round"/>' +
      '<text x="12" y="112" font-size="22">' + look[1] + '</text>', size);
  }
  function greetSvg(size) {
    return svgWrap('<circle cx="102" cy="20" r="11" fill="#FFD166"/>' +
      '<circle cx="60" cy="112" r="52" fill="#DCF0E2"/>' +
      '<path d="M18 118 L22 84 Q34 76 46 84 L50 118 Z" fill="#3F7FBF"/>' +
      '<circle cx="34" cy="64" r="16" fill="#F0C08A"/>' +
      '<path d="M46 80 L60 62" stroke="#F0C08A" stroke-width="6" stroke-linecap="round"/>' +
      '<path d="M70 118 L74 84 Q86 76 98 84 L102 118 Z" fill="#E46A6A"/>' +
      '<circle cx="86" cy="64" r="16" fill="#F0C08A"/>' +
      '<path d="M74 80 L60 62" stroke="#F0C08A" stroke-width="6" stroke-linecap="round"/>', size);
  }
  function actionSvg(sit, size) {
    return svgWrap('<circle cx="60" cy="112" r="50" fill="#FFF3D6"/>' +
      '<rect x="72" y="76" width="30" height="6" rx="2" fill="#A9744F"/>' +
      '<rect x="76" y="82" width="5" height="32" fill="#A9744F"/>' +
      '<rect x="94" y="82" width="5" height="32" fill="#A9744F"/>' +
      '<circle cx="42" cy="' + (sit ? 54 : 38) + '" r="15" fill="#F0C08A"/>' +
      '<path d="M42 ' + (sit ? 71 : 55) + ' L42 ' + (sit ? 88 : 96) + '" stroke="#3F7FBF" stroke-width="12" stroke-linecap="round"/>' +
      (sit ? '<path d="M42 86 L72 86" stroke="#3F7FBF" stroke-width="10" stroke-linecap="round"/>'
           : '<path d="M32 96 L26 110 M52 96 L58 110" stroke="#3B2A1A" stroke-width="6" stroke-linecap="round"/>'), size);
  }
  function animalSvg(w, size) {
    var en = w.en, face = '#F0C08A', extra = '';
    if (/cat/.test(en)) { face = '#E8A95B'; extra = '<path d="M38 42 L32 22 L52 34 Z M82 42 L88 22 L68 34 Z" fill="#E8A95B"/>'; }
    else if (/dog/.test(en)) { face = '#D9A05B'; extra = '<ellipse cx="34" cy="58" rx="9" ry="18" fill="#B98248"/><ellipse cx="86" cy="58" rx="9" ry="18" fill="#B98248"/>'; }
    else if (/duck/.test(en)) { face = '#FFD166'; extra = '<ellipse cx="60" cy="92" rx="34" ry="22" fill="#FFD166"/><path d="M88 86 L108 92 L88 98 Z" fill="#F08C3C"/>'; }
    else if (/cow/.test(en)) { face = '#F2F2F2'; extra = '<circle cx="44" cy="50" r="10" fill="#3B2A1A"/><circle cx="80" cy="66" r="8" fill="#3B2A1A"/>'; }
    else if (/frog/.test(en)) { face = '#7DBE6A'; extra = '<circle cx="40" cy="34" r="12" fill="#7DBE6A"/><circle cx="80" cy="34" r="12" fill="#7DBE6A"/><circle cx="40" cy="34" r="5" fill="#fff"/><circle cx="80" cy="34" r="5" fill="#fff"/>'; }
    else if (/elephant/.test(en)) { face = '#9AA9BD'; extra = '<ellipse cx="34" cy="62" rx="14" ry="24" fill="#9AA9BD"/><ellipse cx="86" cy="62" rx="14" ry="24" fill="#9AA9BD"/>'; }
    else if (/fish|insect|robot/.test(en)) { face = colorFrom(en); extra = '<circle cx="60" cy="104" r="16" fill="' + face + '" opacity="0.45"/>'; }
    return svgWrap('<circle cx="60" cy="112" r="50" fill="#E7F5E9"/>' + extra +
      '<ellipse cx="60" cy="62" rx="30" ry="28" fill="' + face + '"/>' +
      '<circle cx="49" cy="58" r="3" fill="#3B2A1A"/><circle cx="71" cy="58" r="3" fill="#3B2A1A"/>' +
      '<path d="M52 74 Q60 80 68 74" stroke="#3B2A1A" stroke-width="2.4" fill="none" stroke-linecap="round"/>', size);
  }
  function colourSvg(w, size) {
    var cols = ['#E46A6A', '#FFD166', '#4F9BD8', '#6DBE72', '#A9744F'];
    var ball = '<path d="M60 24 Q92 52 60 90 Q28 52 60 24 Z" fill="' + (cols[['red','yellow','blue','green','brown'].indexOf(w.en)] || colorFrom(w.en)) + '"/>';
    return svgWrap('<circle cx="60" cy="110" r="46" fill="#FFF6E2"/>' + ball +
      '<path d="M60 90 L60 112" stroke="#8B6B4A" stroke-width="2"/>' +
      '<circle cx="26" cy="28" r="7" fill="#E46A6A"/><circle cx="94" cy="30" r="7" fill="#4F9BD8"/><circle cx="88" cy="94" r="6" fill="#6DBE72"/>', size);
  }
  function numberSvg(w, size) {
    var m = String(w.en).match(/\d|one|two|three|four|five|six|seven|eight|nine|ten/i);
    var map = { one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10 };
    var n = m ? (map[String(m[0]).toLowerCase()] || parseInt(m[0], 10) || 1) : 1;
    var dots = '';
    for (var i = 0; i < Math.min(n, 10); i++) {
      dots += '<circle cx="' + (24 + (i % 5) * 18) + '" cy="' + (88 + Math.floor(i / 5) * 16) + '" r="5" fill="#4F9BD8"/>';
    }
    return svgWrap('<rect x="10" y="8" width="100" height="104" rx="18" fill="#FFF6E2"/>' +
      '<text x="60" y="78" text-anchor="middle" font-size="56" font-weight="bold" fill="#3F7FBF">' + n + '</text>' + dots, size);
  }
  function objectSvg(w, size) {
    var partner = PAIRS[w.en] || '✨';
    return svgWrap('<rect x="8" y="86" width="104" height="8" rx="4" fill="#E5C9A6"/>' +
      '<circle cx="60" cy="112" r="40" fill="#EAF5EA"/>' +
      '<text x="60" y="72" text-anchor="middle" font-size="52">' + w.emoji + '</text>' +
      '<text x="96" y="80" text-anchor="middle" font-size="24">' + partner + '</text>', size);
  }
  /* 课本原图映射（北师大版《小学英语活动课程》一上 U1-U6，全部取自教材逐页原图） */
  var BOOK_PICS = {
    /* U1 My friends —— 题目用图一律无英文印字，避免读字泄题 */
    'hello': 'clean_ann.png', 'hi': 'clean_ken.png', "I'm": 'im_lily_v3.png',
    'stand up': 'clean_class4.png', 'sit down': 'clean_class3.png', 'please': 'clean_class4.png',
    'my': 'clean_mum_wave.png', 'friends': 'friends_v7.png',
    'Ken': 'clean_ken.png', 'Ann': 'clean_ann.png', 'Li Ran': 'clean_liran.png', 'Beibei': 'clean_beibei.png',
    'Li Wei': 'clean_liwei.png', 'Lily': 'im_lily_v3.png', 'Mum': 'mum2.png', 'Dad': 'dad2.png',
    'apple': 'apple.png', 'boy': 'boy.png', 'banana': 'banana.png',
    /* U2 About me */
    'a': 'u2_boy.png',
    'girl': 'u2_girl.png', 'robot': 'u2_robot.png', 'teacher': 'u2_teacher.png',
    'cat': 'cat.png', 'cow': 'cow.png', 'duck': 'duck.png', 'dog': 'dog.png',
    'Chen Zhe': 'chen_zhe.png', 'Mr Wang': 'mr_wang.png', 'Cindy': 'cindy.png',
    'Coco': 'coco.png', 'Jack': 'jack.png', 'Lin Li': 'lin_li.png',
    'Mike': 'mike.png', 'Lisa': 'lisa.png', 'Li Mei': 'li_mei.png', 'Jay': 'jay.png',
    'Lulu': 'lulu.png', 'Ms Chen': 'ms_chen.png', 'Andy': 'andy.png', 'Liu Miao': 'liu_miao.png',
    /* U3 At school */
    'what': 'what_final.png', 'this': 'this_final3.png', "It's": 'its_final.png',
    'bag': 'bag_cartoon.png', 'book': 'book_cartoon.png', 'pencil': 'pencil_cartoon.png',
    'ruler': 'ruler_cartoon.png', 'no': 'no_scene.png', 'school': 'school_final.png',
    'egg': 'egg_pic.png', 'elephant': 'elephant_pic.png', 'fish': 'fish_pic.png', 'frog': 'frog_pic.png',
    /* U4 A colourful world */
    'colour': 'colour_swatches.png',
    'red': 'red_sun.png', 'yellow': 'yellow_trees.png', 'blue': 'blue_sea.png',
    'green': 'green_field.png', 'brown': 'brown_horses.png', 'world': 'world_scene.png',
    'gift': 'gift.png', 'hat': 'hat.png', 'hammer': 'hammer.png',
    'sun': 'sun_cartoon.png', 'sea': 'sea_cartoon.png', 'tree': 'tree_final.png',
    /* U5 Teams */
    'team': 'team_cartoon.png', 'how many': 'team_photo.png', 'child': 'team_cartoon.png',
    /* 数字题用图只留点阵，不印数字/英文，避免看图直接读出答案 */
    'one': 'dot3_one.png', 'two': 'dot3_two.png', 'three': 'dot3_three.png',
    'four': 'dot3_four.png', 'five': 'dot3_five.png', 'number': 'number_cards.png',
    'jeep': 'jeep_final.png', 'insect': 'insect.png', 'ice cream': 'ice_cream.png',
    'jacket': 'jacket.png', 'jump': 'jump.png',
    /* U6 Happy Birthday */
    'happy birthday': 'birthday_song.png', 'how old': 'birthday_scene.png',
    'you': 'birthday_scene.png',
    'six': 'dot2_six.png', 'seven': 'dot2_seven.png', 'eight': 'dot2_eight.png',
    'nine': 'dot2_nine.png', 'ten': 'dot2_ten.png', 'December': 'december.png',
    'key': 'key.png', 'kite': 'kite.png', 'lock': 'lock.png', 'lollipop': 'lollipop.png',
    'zoo': 'zoo_final.png', 'door': 'door_final.png',
    'family': 'family_final.png', 'friend': 'friend_final.png'
  };
  function bookPic(w, size) {
    var f = BOOK_PICS[w.en];
    if (!f) return null;
    var s = size || 80;
    return '<span class="book-pic" style="width:' + s + 'px;height:' + s + 'px">' +
      '<img src="pics/' + f + '" alt="' + escHtml(w.en) + '"></span>';
  }
  function sceneSvg(w, size) {
    if (!w) return svgWrap('<text x="60" y="72" text-anchor="middle" font-size="52">❓</text>', size);
    var bp = bookPic(w, size);
    if (bp) return bp;
    if (noPic(w)) return '<span class="scene-word">' + w.zh + '</span>';
    if (w.tag === 'name') return personSvg(w, size);
    if (w.en === 'hello' || w.en === 'hi') return greetSvg(size);
    if (w.en === 'stand up' || w.en === 'sit down') return actionSvg(w.en === 'sit down', size);
    if (/^(red|yellow|blue|green|brown)$/.test(w.en)) return colourSvg(w, size);
    if (/^(one|two|three|four|five|six|seven|eight|nine|ten|\d)$/.test(w.en)) return numberSvg(w, size);
    if (/^(cat|cow|duck|dog|fish|frog|elephant|insect)$/.test(w.en)) return animalSvg(w, size);
    return objectSvg(w, size);
  }
  function optionFace(w, size) {
    return sceneSvg(w, size || 80) + (w.tag === 'name' ? '<span class="opt-name">' + w.en + '</span>' : '');
  }

  /* ---------- 各页面渲染 ---------- */
  function renderMap() {
    $('star-total').textContent = '⭐' + totalStar() + ' · ⚡' + S.xp + ' · 🔥' + S.streak + '天';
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
    }).join('') + '<button class="level-card reading" data-reading="1">' +
      '<span class="level-icon">🎙</span><span class="level-name">跟读打卡</span>' +
      '<span class="level-stars">录音 · 打分</span></button>';
  }
  function wordCardHtml(w) {
    var u = getUnit(currentUnitId);
    var learned = u ? isLearned(u, w.en) : false;
    return '<div class="word-card' + (learned ? ' learned' : '') + '">' +
      '<span class="wc-emoji">' + sceneSvg(w, 58) + '</span>' +
      '<span class="wc-en">' + w.en + '</span>' +
      '<span class="wc-zh">' + w.zh + '</span>' +
      (learned ? '<span class="wc-check">✓</span>' : '') +
      '<button class="speaker-btn" data-speak="' + w.en + '">🔊</button>' +
      '<button class="rec-btn" data-rec="' + escHtml(w.en) + '" data-rec-zh="' + escHtml(w.zh) + '">🎙</button></div>';
  }
  function renderWordPart() {
    var u = getUnit(currentUnitId);
    var list = wordPool(u, currentPart);
    $('word-cards').innerHTML = list.map(wordCardHtml).join('');
  }
  function lineHtml(en, zh, extraCls) {
    return '<div class="dlg-line ' + (extraCls || '') + '" data-line="' + en.replace(/"/g, '&quot;') + '">' +
      '<div><div class="dlg-en">' + en + '</div>' + (zh ? '<div class="dlg-zh">' + zh + '</div>' : '') + '</div>' +
      '<button class="speaker-btn sm" data-speak="' + en.replace(/"/g, '&quot;') + '">🔊</button>' +
      '<button class="rec-btn sm" data-rec="' + escHtml(en) + '" data-rec-zh="' + escHtml(zh || '') + '">🎙</button></div>';
  }
  function renderSentences(u) {
    var scene = u.id === 'u1'
      ? '<div class="dialogue-scene"><img src="pics/hello_scene.png" alt="课本对话场景：Hello Ken"><span>课本原图 · Hello, I am Ken</span></div>'
      : '';
    var html = '<div class="sent-block"><div class="block-head"><div class="block-title">💬 对话与句型</div><button class="readall" data-readall="dialogue-box">▶ 全部朗读</button></div>' + scene + '<div class="dlg-box" id="dialogue-box">' +
      u.dialogue.map(function (d) {
        return '<div class="dlg-line" data-line="' + d.en.replace(/"/g, '&quot;') + '">' +
          '<span class="dlg-sp">' + d.speaker + '</span>' +
          '<div><div class="dlg-en">' + d.en + '</div><div class="dlg-zh">' + d.zh + '</div></div>' +
          '<button class="speaker-btn sm" data-speak="' + d.en.replace(/"/g, '&quot;') + '">🔊</button>' +
          '<button class="rec-btn sm" data-rec="' + escHtml(d.en) + '" data-rec-zh="' + escHtml(d.zh) + '">🎙</button></div>';
      }).join('') + '</div></div>';
    if (u.instructions && u.instructions.length) {
      html += '<div class="sent-block"><div class="block-head"><div class="block-title">📢 课堂用语</div><button class="readall" data-readall="instruction-box">▶ 全部朗读</button></div><div class="dlg-box" id="instruction-box">' +
        u.instructions.map(function (en) {
          var z = D.classroom.filter(function (c) { return c.en === en; })[0];
          return lineHtml(en, z ? z.zh : '', '');
        }).join('') + '</div></div>';
    }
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
      '<button class="chant-play" data-kind="abc">▶ 字母歌</button>' +
      '<button class="chant-play" data-kind="sound">▶ 字母音</button></div>' +
      '<div class="letter-tip">点字母读名字 · 点红色音标读自然拼读 · 点单词先听读音再听拼读</div>' +
      '<div class="letter-grid">' + D.letters.map(function (l) {
        var ph = PHONICS_SOUND[l.lower] || { ipa: '' };
        return '<div class="letter-item' + (l.common ? ' common' : '') + '">' +
          '<button class="li-name" data-speak="' + l.upper + '"><b>' + l.upper + l.lower + '</b></button>' +
          '<button class="li-sound" data-lsound="' + l.lower + '" title="自然拼读音">' + ph.ipa + '</button>' +
          '<div class="li-words">' + l.examples.map(function (w) {
            return '<button class="li-word" data-lspell="' + escHtml(w) + '">' + escHtml(w) + '</button>';
          }).join('') + '</div></div>';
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
    var cnt = $('sticker-count'), wall = $('sticker-wall');
    if (cnt) cnt.textContent = S.stickers.length + ' 枚';
    if (wall) wall.innerHTML = S.stickers.length
      ? S.stickers.map(function (s) {
          return '<div class="sticker"><span>🎊</span><small>' + s.label + '</small></div>';
        }).join('')
      : '<div class="hint-line">还没有贴纸，三星通关就能得到哦</div>';
  }
  function renderHome() {
    var h = $('home-stats');
    if (h) h.innerHTML = '<span>⚡ ' + S.xp + ' XP</span><span>🔥 连续 ' + S.streak + ' 天</span><span>🎊 ' + S.stickers.length + ' 枚贴纸</span><span>🎙 跟读 ' + (S.readDays || []).length + ' 天</span>';
    var b = $('btn-checkin');
    if (b) {
      var done = S.lastCheck === today();
      b.textContent = done ? ('✅ 今天已打卡 · 连续 ' + S.streak + ' 天') : '📅 今日打卡 +5 XP';
      b.disabled = done;
    }
  }
  function renderWrong() {
    var box = $('wrong-list');
    if (!S.wrong.length) { box.innerHTML = '<div class="empty-state">还没有错题，继续闯关吧 🎉</div>'; return; }
    box.innerHTML = S.wrong.map(function (w) {
      var fw = findWord(w.en);
      var pic = fw ? bookPic(fw, 46) : null;
      return '<div class="wrong-word"><span class="ww-emoji">' + (pic || w.emoji) + '</span>' +
        '<span class="ww-en">' + w.en + '</span><span class="ww-zh">' + w.zh + '</span>' +
        '<button class="speaker-btn" data-speak="' + w.en + '">🔊</button>' +
      '<button class="rec-btn" data-rec="' + escHtml(w.en) + '" data-rec-zh="' + escHtml(w.zh) + '">🎙</button></div>';
    }).join('');
  }
  function renderParent() {
    var ps = $('parent-sum');
    if (ps) ps.innerHTML = '<div class="prow"><span>总经验</span><span>⚡ ' + S.xp + ' XP</span></div>' +
      '<div class="prow"><span>连续打卡</span><span>🔥 ' + S.streak + ' 天（今天' + (S.lastCheck === today() ? '已打卡' : '未打卡') + '）</span></div>' +
      '<div class="prow"><span>贴纸收藏</span><span>🎊 ' + S.stickers.length + ' 枚</span></div>' +
      '<div class="prow"><span>跟读打卡</span><span>🎙 ' + (S.readDays || []).length + ' 天 · 累计 ' + (S.readCount || 0) + ' 次</span></div>';
    $('parent-progress').innerHTML = D.units.map(function (u) {
      var st = S.progress[u.id], lv = st && st.levels ? st.levels : {};
      var done = LEVELS.filter(function (l) { return lv[l.key]; }).length;
      return '<div class="prow"><span>Unit ' + u.no + ' ' + u.title + '</span>' +
        '<span>' + done + '/' + LEVELS.length + ' 关 · 词 ' + learnedCount(u) + '/' + u.words.length + ' · ⭐' + unitStar(u.id) + '</span></div>';
    }).join('') + '<div class="prow"><span>全册大Boss</span><span>' + (getLevelStar('grand', 'boss') ? '已挑战 ⭐' + getLevelStar('grand', 'boss') : '未挑战') + '</span></div>';
    $('parent-wrong').innerHTML = S.wrong.length
      ? S.wrong.map(function (w) {
          var fw = findWord(w.en);
          var pic = fw ? bookPic(fw, 28) : null;
          return '<div class="prow"><span>' + w.en + ' ' + (pic || w.emoji) + '</span>' +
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
    else if (q.type === 'sentenceNext') renderSentenceNext(body, q);
    else if (q.type === 'letterName') renderLetterName(body, q);
    else if (q.type === 'letterInitial') renderLetterInitial(body, q);
    else renderPicture(body, q);
  }
  function renderListen(box, q) {
    box.innerHTML = '<div class="q-card">' +
      '<div class="q-instruction">👂 听一听，选出你听到的单词</div>' +
      '<button class="speaker-big" data-speak="' + q.target.en + '">🔊</button>' +
      '<div class="speaker-hint">点喇叭可以反复听</div>' +
      '<div class="pic-options">' + q.options.map(function (o) {
        return '<button class="pic-option" data-ans="' + o.en + '">' + optionFace(o, 76) + '</button>';
      }).join('') + '</div></div>';
    setTimeout(function () { if (G) speak(q.target.en); }, 250);
  }
  function renderPicture(box, q) {
    box.innerHTML = '<div class="q-card">' +
      '<div class="q-instruction">🖼️ 看图，选出正确的英文单词（点图片可以听）</div>' +
      '<button class="pic-main" data-speak="' + q.target.en + '">' + optionFace(q.target, 96) + '</button>' +
      '<div class="opt-options">' + q.options.map(function (o) {
        return '<button class="opt-btn" data-ans="' + o.en + '">' + o.en + '</button>';
      }).join('') + '</div></div>';
  }
  function renderSentence(box, q) {
    var s = q.sentence, parts = s.text.split('___');
    var full = s.text.replace('___', s.answer);
    box.innerHTML = '<div class="q-card">' +
      '<div class="q-instruction">💬 听句子，选出正确的单词补全</div>' +
      '<div class="q-text">' + parts[0] + '<span class="blank">___</span>' + (parts[1] || '') + '</div>' +
      '<div class="q-tools"><button class="q-speak" data-speak="' + full.replace(/"/g, '&quot;') + '">🔊 听句子</button>' +
      '<button class="q-hint-btn" id="sent-hint">💡 提示中文</button></div>' +
      '<div class="q-zh hidden" id="sent-zh">' + s.zh + '</div>' +
      '<div class="opt-options">' + q.options.map(function (o) {
        return '<button class="opt-btn" data-ans="' + o + '">' + o + '</button>';
      }).join('') + '</div></div>';
    var hint = document.getElementById('sent-hint');
    if (hint) hint.onclick = function () {
      var zh = document.getElementById('sent-zh');
      if (zh) zh.classList.toggle('hidden');
    };
    setTimeout(function () { if (G) speak(full); }, 250);
  }
  // 句型关②：给上句选下句（课本对话问答）
  function renderSentenceNext(box, q) {
    var p = q.pair;
    box.innerHTML = '<div class="q-card">' +
      '<div class="q-instruction">💬 听上句，选出正确的下句</div>' +
      '<div class="dlg-box next-dialogue">' +
        '<div class="dlg-line"><span class="dlg-sp">上句</span>' +
          '<span class="dlg-en">' + p.q + '</span>' +
          '<button class="speaker-btn sm" data-speak="' + p.q.replace(/"/g, '&quot;') + '">🔊</button></div>' +
      '</div>' +
      '<div class="q-tools"><button class="q-speak" data-speak="' + p.q.replace(/"/g, '&quot;') + '">🔊 听上句</button>' +
      '<button class="q-hint-btn" id="next-hint">💡 提示中文</button></div>' +
      '<div class="q-zh hidden" id="next-zh">' + p.zh + '</div>' +
      '<div class="opt-options next-options">' + q.options.map(function (o) {
        return '<button class="opt-btn next-opt" data-ans="' + o.replace(/"/g, '&quot;') + '">' + o + '</button>';
      }).join('') + '</div></div>';
    var hint = document.getElementById('next-hint');
    if (hint) hint.onclick = function () {
      var zh = document.getElementById('next-zh');
      if (zh) zh.classList.toggle('hidden');
    };
    setTimeout(function () { if (G) speak(p.q); }, 250);
  }
  // 字母关①：听音选字母（只考小写）
  function renderLetterName(box, q) {
    box.innerHTML = '<div class="q-card">' +
      '<div class="q-instruction">🔤 听一听，选出正确的字母（只看小写）</div>' +
      '<button class="speaker-big" data-speak="' + q.letter.upper + '">🔊</button>' +
      '<div class="speaker-hint">听字母名，再点下面的小写字母</div>' +
      '<div class="opt-options letters">' + q.options.map(function (o) {
        return '<button class="opt-btn" data-ans="' + o + '">' + o + '</button>';
      }).join('') + '</div></div>';
    setTimeout(function () { if (G) speak(q.letter.upper); }, 250);
  }
  // 字母关②：首字母配对（只拼首字母，不拼整词）
  function renderLetterInitial(box, q) {
    box.innerHTML = '<div class="q-card">' +
      '<div class="q-instruction">🔤 这个词的首字母是哪一个？（只选小写）</div>' +
      '<div class="pic-main">' + optionFace(q.target, 88) + '</div>' +
      '<button class="q-speak" data-speak="' + q.target.en + '">🔊 听单词</button>' +
      '<div class="opt-options letters">' + q.options.map(function (o) {
        return '<button class="opt-btn" data-ans="' + o + '">' + o + '</button>';
      }).join('') + '</div></div>';
  }
  function renderMatch(box, q) {
    box.innerHTML = '<div class="q-card">' +
      '<div class="q-instruction">🔗 第 ' + (q.round || 1) + '/' + (q.totalRounds || 1) + ' 轮 · 先点英文，再点对应图片</div>' +
      '<div class="match-area">' +
        '<div class="match-col">' + shuffle(q.pairs).map(function (p) {
          return '<button class="match-item" data-side="L" data-en="' + p.en + '">' + p.en + '</button>';
        }).join('') + '</div>' +
        '<div class="match-col">' + shuffle(q.pairs).map(function (p) {
          return '<button class="match-item" data-side="R" data-en="' + p.en + '">' +
            '<span class="mi-emoji">' + sceneSvg(p, 40) + '</span><span>' +
            (p.tag === 'name' ? p.en + ' · ' : '') + p.zh + '</span></button>';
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
  function isLetterQ(q) { return q.type === 'letterName' || q.type === 'letterInitial'; }
  function isSentenceQ(q) { return q.type === 'sentence' || q.type === 'sentenceNext'; }
  function answerOf(q) {
    if (q.type === 'sentence') return q.sentence.answer;
    if (q.type === 'sentenceNext') return q.pair.a;
    if (isLetterQ(q)) return q.answer;
    return q.target ? q.target.en : '';
  }
  function handleChoice(btn) {
    if (G.locked) return;
    var q = G.qs[G.idx];
    var ans = btn.getAttribute('data-ans');
    var correct = (ans === answerOf(q));
    if (correct) {
      G.locked = true; G.correct++;
      if (!G.wrongIdx[G.idx]) { G.wrongIdx[G.idx] = true; G.cleanPass++; }
      btn.classList.add('correct');
      beep(true); feedback(true, pick(PRAISE));
      if (q.type === 'sentence') {
        (function (txt) { setTimeout(function () { speak(txt); }, 180); })(q.sentence.text.replace('___', q.sentence.answer));
      } else if (q.type === 'sentenceNext') {
        (function (txt) { setTimeout(function () { speak(txt); }, 180); })(q.pair.q + ' ' + q.pair.a);
      }
      if (!isLetterQ(q) && !isSentenceQ(q)) markAsked(q.target.en, true, G.uid);
      if (G.level === 'wrongReview' && !isLetterQ(q)) addReviewHit(answerOf(q));
      setTimeout(nextQuestion, 1000);
    } else {
      G.mistakes++;
      // 点错一次，这题就再也不算「首次答对」
      G.wrongIdx[G.idx] = 'retried';
      if (!isLetterQ(q) && !isSentenceQ(q)) markAsked(q.target.en, false, G.uid);
      if (!isLetterQ(q)) recordWrong(answerOf(q));
      beep(false); btn.classList.add('wrong'); feedback(false, '再试一次吧！');
      (function (b) { setTimeout(function () { b.classList.remove('wrong'); }, 650); })(btn);
    }
  }
  // 一年级不做整词拼写：字母关只考字母名/音 + 首字母配对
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
      // 一道配对轮算一题：整轮只判定一次首次答对，后续配对成功不改成绩
      if (!G.wrongIdx[G.idx]) { G.wrongIdx[G.idx] = true; G.cleanPass++; }
      markAsked(en, true, G.uid);
      beep(true); feedback(true, '配对成功！');
      if (!$('game-body').querySelector('.match-item:not(.matched)')) { G.locked = true; setTimeout(nextQuestion, 900); }
    } else {
      G.mistakes++;
      G.wrongIdx[G.idx] = 'retried';
      markAsked(leftEn, false, G.uid); recordWrong(leftEn);
      beep(false); feedback(false, '点错啦，左边的英文还选着，直接点正确图片就行！');
      item.classList.add('wrong');
      (function (bad) { setTimeout(function () { bad.classList.remove('wrong'); }, 650); })(item);
      // 关键：保留 matchSel，不清空左侧选中，避免吞掉下一次正确点击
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
      var rxp = G.cleanPass * 8;
      addXP(rxp);
      $('result-line').textContent = '答对 ' + G.correct + '/' + G.qs.length + ' 题 · +' + rxp + ' XP，答对两次的单词已移出错题本';
      $('reward-card').style.display = 'none';
      $('btn-next').style.display = 'none';
      playSound('star');
      return;
    }
    var passed, star, wrongCount = 0;
    Object.keys(G.wrongIdx).forEach(function (k) { if (G.wrongIdx[k] === 'retried') wrongCount++; });
    if (G.level === 'boss' || G.level === 'grandboss') {
      var need = G.level === 'grandboss' ? 16 : 8;
      passed = G.cleanPass >= need;
    } else passed = true;
    // 全站统一：0 错 3 星、1-2 错 2 星、3 错以上 1 星
    star = starByMistakes(wrongCount);
    var wasClearedBefore = G.level === 'grandboss'
      ? getLevelStar('grand', 'boss') >= 2
      : unitCleared(G.uid);
    if (G.level === 'grandboss') setLevelStar('grand', 'boss', star);
    else setLevelStar(G.uid, starKey(G.level, G.part), star);
    var xpGain = G.cleanPass * 8 + (passed ? 20 : 0) + (star === 3 ? 10 : 0);
    addXP(xpGain);
    if (star === 3) {
      var u0 = getUnit(G.uid);
      var sid = G.level + ':' + G.uid + ':' + G.part;
      var label = (G.uid === 'grand' ? '全册大Boss' : 'Unit ' + (u0 ? u0.no : '') + ' · ' + levelName(G.level)) +
        (G.part >= 0 && u0 ? ' · ' + partName(u0, G.part) : '');
      if (!S.stickers.some(function (x) { return x.id === sid; })) {
        S.stickers.push({ id: sid, label: label, date: today() });
        save();
      }
    }

    show('result');
    $('result-emoji').textContent = passed ? '🎉' : '💪';
    $('result-title').textContent = passed ? '太棒啦！' : '差一点点！';
    $('result-stars').textContent = '★'.repeat(star) + '☆'.repeat(3 - star);
    $('result-line').textContent = '首次答对 ' + G.cleanPass + '/' + G.qs.length + ' 题 · 错 ' + wrongCount + ' 题 · +' + xpGain + ' XP' +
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
    } else if (star === 3) {
      $('reward-card').style.display = 'block';
      $('reward-card').innerHTML = '<span class="rw-emoji">🎊</span><span class="rw-name">三星满分！贴纸已收藏（共 ' + S.stickers.length + ' 枚）</span>';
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
    if (!e.target.closest('[data-ans],.match-item,[data-speak],[data-rec],.chant-line,.dlg-line')) playSound('click');
    var rb = e.target.closest('[data-rec]');
    if (rb) { openReader(rb.getAttribute('data-rec'), rb.getAttribute('data-rec-zh') || ''); return; }
    var g = e.target.closest('[data-go]');
    if (!g) return;
    var p = g.getAttribute('data-go');
    if (p === 'home') renderHome();
    if (p === 'map') renderMap();
    if (p === 'badges') renderBadges();
    if (p === 'wrong') renderWrong();
    if (p === 'parent') renderParent();
    show(p);
  });
  $('btn-start').addEventListener('click', function () { renderMap(); show('map'); });
  $('btn-checkin').addEventListener('click', function () {
    checkIn(); renderHome(); renderMap(); renderParent();
  });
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
    if (e.target.closest('[data-reading]')) {
      var u0 = getUnit(currentUnitId);
      var first = u0 && u0.dialogue && u0.dialogue[0];
      openReader(first ? first.en : 'Hello!', first ? first.zh : '你好！');
      return;
    }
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
      if (kind === 'sound') { playLetterSounds(); return; }
      speakLines(lines);
      return;
    }
    var snd = e.target.closest('[data-lsound]');
    if (snd) { letterSound(snd.getAttribute('data-lsound'), snd); return; }
    var spl = e.target.closest('[data-lspell]');
    if (spl) { spellWord(spl.getAttribute('data-lspell'), spl); return; }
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
  renderHome();
  show('home');
  if (!('speechSynthesis' in window)) {
    setTimeout(function () { toast('当前设备不支持朗读，单词仍可正常学习'); }, 600);
  }
})();
