/* ui.js — 页面渲染 */
(function (global) {
  'use strict';
  var el = function (id) { return document.getElementById(id); };
  var esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]; }); };
  var app = null;

  function init() { app = el('app'); }

  function toast(msg) {
    var t = el('toast'); if (!t) return;
    t.textContent = msg; t.classList.add('show');
    clearTimeout(t._tm); t._tm = setTimeout(function () { t.classList.remove('show'); }, 2200);
  }

  function modal(title, msg, actions) {
    var m = el('modal');
    var html = '<div class="modal-inner"><h3>' + esc(title) + '</h3><p>' + esc(msg) + '</p><div class="modal-actions">';
    actions.forEach(function (a, i) { html += '<button class="' + (a.primary ? 'primary' : 'ghost') + '" data-i="' + i + '">' + esc(a.label) + '</button>'; });
    html += '</div></div>';
    m.innerHTML = html; m.hidden = false;
    m.querySelectorAll('button').forEach(function (b) {
      b.onclick = function () { var a = actions[+b.dataset.i]; m.hidden = true; if (a.onClick) a.onClick(); };
    });
  }

  /* 跟读打卡弹窗：录音 → 回放 → 识别打分 → 错词标红，全程本地处理 */
  function openReader(text, cn) {
    var old = el('reader-modal'); if (old && old.parentNode) old.parentNode.removeChild(old);
    var box = document.createElement('div');
    box.className = 'modal'; box.id = 'reader-modal';
    box.innerHTML = '<div class="modal-inner reader-inner">' +
      '<h3>🎙 跟读打卡</h3>' +
      '<div class="reader-target">' + esc(text) + '</div>' +
      (cn ? '<div class="muted" style="margin-top:4px">' + esc(cn) + '</div>' : '') +
      '<div class="tool-row" style="justify-content:center;margin-top:14px;flex-wrap:wrap">' +
      '<button id="rd-say">🔊 听原句</button><button id="rd-rec" class="on">🎙 开始录音</button>' +
      '<button id="rd-stop" disabled>⏹ 停止</button><button id="rd-score">🎤 打分</button></div>' +
      '<div id="rd-status" class="q-hint" style="text-align:center;margin:8px 0">录音后可回放，再点打分；不支持录音时仍可打分或自评</div>' +
      '<div id="rd-audio" style="text-align:center"></div>' +
      '<div id="rd-detail" class="speak-detail" hidden></div>' +
      '<div class="modal-actions"><button class="primary" id="rd-close">完成</button></div></div>';
    document.body.appendChild(box);
    var heard = '', recording = false;
    function setStatus(t) { el('rd-status').textContent = t; }
    function detail(d) {
      el('rd-detail').hidden = false;
      el('rd-detail').innerHTML = '<div class="sd-title">发音参考 ' + d.score + ' 分 · 红色为待练习的词</div>' +
        '<div class="sd-words">' + d.words.map(function (x) {
          return '<span class="' + (x.ok ? 'ok' : 'bad') + '">' + esc(x.w) + '</span>';
        }).join(' ') + '</div><div class="sd-heard">识别到：' + esc(d.heard || '（未识别）') + '</div>';
    }
    function scoreIt() {
      if (!heard) {
        setStatus('还没听到朗读，请再录一次；若设备不支持可直接自评');
        return;
      }
      detail(global.Speech.scoreDetail(text, heard));
      try { var r = Core.markReading(); toast('🎙 跟读打卡 · 累计 ' + r.days + ' 天'); } catch (e) { }
    }
    el('rd-say').onclick = function () { global.Speech.speak(text); };
    el('rd-rec').onclick = function () {
      if (recording) return;
      if (!global.Speech.canRecord()) { setStatus('此设备不支持录音，可直接点打分或自评'); return; }
      setStatus('🔴 正在录音… 请大声朗读');
      el('rd-rec').disabled = true; el('rd-stop').disabled = false;
      heard = '';
      global.Speech.startRecord(function (r) {
        if (!r.ok) { setStatus('麦克风不可用或未授权'); el('rd-rec').disabled = false; el('rd-stop').disabled = true; return; }
        recording = true;
        global.Speech.recognize(text, function (res) {
          if (res.supported && !res.error && res.transcript) heard = res.transcript;
        });
      });
    };
    el('rd-stop').onclick = function () {
      if (!recording) return;
      recording = false; el('rd-rec').disabled = false; el('rd-stop').disabled = true;
      setStatus('录音完成，可回放或打分');
      global.Speech.stopRecord(function (r) {
        if (r.ok && r.url) el('rd-audio').innerHTML = '<audio controls src="' + r.url + '" style="max-width:100%;height:38px"></audio>';
      });
    };
    el('rd-score').onclick = scoreIt;
    el('rd-close').onclick = function () {
      if (heard) { try { Core.markReading(); } catch (e) { } }
      if (box.parentNode) box.parentNode.removeChild(box);
    };
  }

  function topbar(opts) {
    opts = opts || {};
    var lp = Core.levelProgress();
    var h = '<header class="topbar">';
    if (opts.back) h += '<button class="back" id="btn-back">‹ 返回</button>';
    h += '<div class="brand"><i>E5</i>' + (opts.title || '五年级英语闯关') + '</div>';
    h += '<div class="spacer"></div>';
    if (opts.noStats) return h + '</header>';
    h += '<span class="chip">Lv.' + lp.lv + '</span>';
    h += '<span class="chip gold">⚡ ' + Core.state().xp + '</span>';
    h += '<span class="chip fire">🔥 ' + Core.state().streak + '</span>';
    h += '</header>';
    return h;
  }

  function tabbar(cur) {
    var tabs = [
      { k: 'map', ico: '🗺️', label: '地图' },
      { k: 'review', ico: '🔁', label: '复习' },
      { k: 'grow', ico: '🏅', label: '成长' },
      { k: 'parent', ico: '👨‍👩‍👧', label: '家长' },
    ];
    var h = '<nav class="tabbar">';
    tabs.forEach(function (t) {
      h += '<button data-k="' + t.k + '" class="' + (cur === t.k ? 'active' : '') + '"><span class="ico">' + t.ico + '</span>' + t.label + '</button>';
    });
    return h + '</nav>';
  }

  function bindTabs() {
    document.querySelectorAll('.tabbar button').forEach(function (b) {
      b.onclick = function () { global.App.go(b.dataset.k); };
    });
  }

  /* 地图页 */
  function mapPage(data) {
    Core.touchDay();
    var s = Core.state();
    var totalKnown = Core.knownCount(data);
    var done = Object.keys(s.best).length;
    var h = topbar() + '<main class="page">';
    h += '<div class="hero"><h1>五年级英语闯关</h1><p>' + esc(data.meta.book) + '</p>';
    h += '<div class="hero-stats"><div><b>' + totalKnown + '</b>已掌握单词</div><div><b>' + done + '</b>通关记录</div><div><b>' + s.streak + '</b>连续天数</div></div></div>';
    h += '<div class="section-title">闯关地图</div><p class="muted">全部关卡随时可进，不设解锁限制。金色标记是系统推荐，只作提示。</p>';
    h += '<div class="map-grid" style="margin-top:12px">';

    data.units.forEach(function (u) {
      var rec = s.recommended === u.id;
      var unitKey = 'u' + u.id;
      var lv = s.levels[unitKey] || {};
      var cleared = Object.keys(lv).length;
      var known = u.words.filter(function (w) { return s.wordKnown['u' + u.id + ':' + w.en]; }).length;
      var pct = Math.round(known / u.words.length * 100);
      h += '<button class="map-node" data-unit="' + u.id + '" style="border-color:' + (rec ? '#f0a020' : 'transparent') + '">';
      h += '<div class="unum">UNIT ' + String(u.id).padStart(2, '0') + '</div>';
      h += '<h3>' + esc(u.title) + '</h3><div class="cn">' + esc(u.titleCn) + ' · ' + u.pages + '</div>';
      h += '<div class="prog"><i style="width:' + pct + '%"></i></div>';
      h += '<div class="flags">';
      if (rec) h += '<span class="flag rec">⭐ 推荐下一关</span>';
      if (cleared) h += '<span class="flag done">✓ 已通关 ' + cleared + ' 项</span>';
      if (known) h += '<span class="flag">' + known + '/' + u.words.length + ' 词</span>';
      h += '</div></button>';
    });

    var revBest = s.best['rev:final'];
    h += '<button class="map-node special-node" data-level="rev"><div class="unum">REVISION · P74-77</div><h3>单元总复习</h3><div class="cn">New Year\'s party · 综合复习</div>';
    h += '<div class="flags">' + (revBest ? '<span class="flag done">✓ 最高 ' + revBest.score + '/' + revBest.total + '</span>' : '<span class="flag">尚未挑战</span>') + '</div></button>';
    var soundBest = s.best['sound:final'];
    h += '<button class="map-node special-node" data-level="sound"><div class="unum">PRONUNCIATION</div><h3>🎧 语音辨音关</h3><div class="cn">听相近音，选对单词 · 10 题</div>';
    h += '<div class="flags">' + (soundBest ? '<span class="flag done">✓ 最高 ' + soundBest.score + '/' + soundBest.total + '</span>' : '<span class="flag">辨音挑战</span>') + '</div></button>';
    var bossBest = s.best['all:boss'];
    h += '<button class="map-node boss-node" data-level="allboss"><div class="unum">FINAL BOSS</div><h3>👑 全册大Boss</h3><div class="cn">6 个单元全部内容综合挑战</div>';
    h += '<div class="flags">' + (bossBest ? '<span class="flag done">✓ 最高 ' + bossBest.score + '/' + bossBest.total + '</span>' : '<span class="flag">终极大关</span>') + '</div></button>';
    h += '</div></main>' + tabbar('map');

    app.innerHTML = h; bindTabs();
    document.querySelectorAll('.map-node[data-unit]').forEach(function (b) {
      b.onclick = function () { global.App.go('unit', +b.dataset.unit); };
    });
    document.querySelector('.map-node[data-level="rev"]').onclick = function () { global.App.go('level', { scope: 'rev', level: 'final' }); };
    document.querySelector('.map-node[data-level="sound"]').onclick = function () { global.App.go('level', { scope: 'sound', level: 'sound' }); };
    document.querySelector('.map-node[data-level="allboss"]').onclick = function () { global.App.go('level', { scope: 'all', level: 'boss' }); };
  }

  /* 单元页 */
  function unitPage(data, unitId) {
    var u = data.units[unitId - 1], s = Core.state(), c = Core.counts(u);
    var h = topbar({ back: true }) + '<main class="page">';
    h += '<div class="unit-hero"><h1>Unit ' + unitId + ' · ' + esc(u.title) + '</h1>';
    h += '<div class="q">单元问题：' + esc(u.question) + '</div><div class="pages">' + esc(u.pages) + ' · ' + esc(data.meta.book) + '</div></div>';

    h += '<div class="section-title">课本结构</div><div class="part-tabs">';
    h += '<span class="part-tab">Part A · ' + esc(u.partA) + '</span>';
    h += '<span class="part-tab">Part B · ' + esc(u.partB) + '</span>';
    h += '<span class="part-tab">Part C · Project → Reading time</span>';
    h += '</div>';

    h += '<div class="section-title">学习板块</div><div class="blocks">';
    var blocks = [
      { k: 'words', ico: '📖', n: '单词与短语', d: c.words + ' 词 · ' + c.phrases + ' 短语', cls: '' },
      { k: 'sentences', ico: '💬', n: '句型与对话', d: c.sentences + ' 核心句型 · ' + c.discourses + ' 篇对话', cls: '' },
      { k: 'texts', ico: '📄', n: '课文与故事', d: c.discourses + ' 篇语篇', cls: '' },
      { k: 'chants', ico: '🎵', n: '歌谣与 Chant', d: c.chants + ' 首', cls: '' },
      { k: 'grammar', ico: '💡', n: '语法小提示', d: c.grammar + ' 张卡片', cls: '' },
      { k: 'levels', ico: '🎮', n: '练习闯关', d: '基础 / 提高 / 挑战', cls: 'hl' },
      { k: 'sound', ico: '🎧', n: '语音辨音', d: '听相近音，选对单词', cls: '' },
      { k: 'writing', ico: '✍️', n: '写作练习', d: '按课本句型写 3 句', cls: '' },
      { k: 'reading', ico: '🎙', n: '跟读打卡', d: '录音回放 · 打分 · 错词标红', cls: '' },
      { k: 'boss', ico: '👾', n: '单元挑战 Boss', d: '综合本单元全部内容 · 20 题', cls: '' },
    ];
    blocks.forEach(function (b) {
      h += '<button class="block ' + b.cls + '" data-k="' + b.k + '"><span class="bi">' + b.ico + '</span><b>' + b.n + '</b><small>' + b.d + '</small></button>';
    });
    h += '</div></main>' + tabbar('map');

    app.innerHTML = h; bindTabs();
    el('btn-back').onclick = function () { global.App.go('map'); };
    document.querySelectorAll('.block').forEach(function (b) {
      b.onclick = function () {
        var k = b.dataset.k;
        if (k === 'words' || k === 'sentences' || k === 'texts' || k === 'chants' || k === 'grammar') global.App.go('study', { u: unitId, tab: k });
        else if (k === 'levels') global.App.go('pick', { u: unitId });
        else if (k === 'writing') global.App.go('writing', { u: unitId });
        else if (k === 'reading') {
          var sn = u.sentences[0];
          if (sn) openReader(sn.en, sn.cn);
        }
        else if (k === 'sound') global.App.go('level', { scope: 'sound', level: 'sound' });
        else global.App.go('level', { scope: 'unit', unit: unitId, level: 'boss' });
      };
    });
  }

  var STUDY_TABS = [
    { k: 'words', n: '单词短语' }, { k: 'sentences', n: '句型对话' }, { k: 'texts', n: '课文故事' },
    { k: 'chants', n: '歌谣' }, { k: 'grammar', n: '语法卡' },
  ];

  /* 学习页：单词 */
  function wordsView(u) {
    var s = Core.state();
    var seenEn = {}, items = [];
    u.words.forEach(function (w) { seenEn[w.en.toLowerCase()] = 1; items.push({ en: w.en, cn: w.cn, ipa: w.ipa, page: w.page, star: w.star, kind: 'word' }); });
    u.phrases.forEach(function (p) {
      if (seenEn[p.en.toLowerCase()]) return; // 已在单词表出现的短语（如 go hiking）不再重复列出
      seenEn[p.en.toLowerCase()] = 1;
      items.push({ en: p.en, cn: p.cn, star: false, kind: 'phrase' });
    });
    return {
      html: function (idx) {
        var it = items[idx];
        return '<div class="wc-tag ' + (it.star ? 'star' : '') + '">' + (it.star ? '★ 会写' : (it.kind === 'phrase' ? '短语' : '认读')) + '</div>' +
          (it.page ? '<div class="wc-page">课本 p.' + it.page + '</div>' : '') +
          '<div class="wc-word">' + esc(it.en) + '</div>' +
          (it.ipa ? '<div class="wc-ipa">' + esc(it.ipa) + '</div>' : '') +
          '<div class="wc-cn">' + esc(it.cn) + '</div>' +
          '<button class="play-btn" id="word-play">🔊 点读</button>' +
          '<button class="play-btn" id="word-rec">🎙 录音跟读</button>' +
          '<div class="mastery" id="mastery"></div>';
      },
      count: items.length,
      onRender: function (idx, root) {
        var it = items[idx];
        el('word-play').onclick = function () { Speech.speak(it.en); };
        el('word-rec').onclick = function () { openReader(it.en, it.cn); };
        var m = el('mastery');
        if (m) {
          m.innerHTML = '<button class="mbtn" id="mk-no" style="border-radius:999px;padding:6px 13px;font-size:12px;font-weight:700;background:#fff;box-shadow:var(--shadow)">还没掌握</button>' +
            '<button class="mbtn" id="mk-yes" style="border-radius:999px;padding:6px 13px;font-size:12px;font-weight:700;background:#e8f9ef;color:#0d7a43">✓ 已掌握</button>';
          el('mk-yes').onclick = function () { Core.markWord(u.id, it.en, true); toast('已标记掌握'); Speech.correct(); };
          el('mk-no').onclick = function () { Core.markWord(u.id, it.en, false); toast('继续加油，多读几遍'); };
        }
      },
      strip: items,
    };
  }

  /* 学习页：句型对话 */
  function sentencesView(u) {
    var s = Core.state();
    return {
      count: u.sentences.length + u.discourses.length,
      pagerLabel: '条（含课文对话）',
      html: function (idx) {
        var n = u.sentences.length;
        var toolbar = '<div class="tool-row"><button id="sent-play">▶ 朗读本句</button><button id="sent-rec">🎙 录音跟读</button><button id="sent-cn-toggle">显示/隐藏中文</button></div>';
        if (idx < n) {
          var sn = u.sentences[idx];
          return '<div class="q-type">核心句型 ' + (idx + 1) + '/' + n + '</div>' + toolbar +
            '<div class="seg" id="seg"><div class="sp">Useful expression</div><div class="en words" data-en="' + esc(sn.en) + '">' + esc(sn.en) + '</div><div class="cn">' + esc(sn.cn) + '</div></div>';
        }
        var d = u.discourses[idx - n];
        var body = d.lines.map(function (l) {
          return '<div class="seg"><div class="sp">' + esc(l.speaker || d.column) + '</div><div class="en words" data-en="' + esc(l.en) + '">' + esc(l.en) + '</div><div class="cn">' + esc(l.cn || '') + '</div></div>';
        }).join('');
        return '<div class="q-type">' + esc(d.column) + ' · ' + esc(d.title) + '</div>' + toolbar + body;
      },
      onRender: function (idx, root) {
        var n = u.sentences.length;
        var dLines = idx < n ? null : u.discourses[idx - n];
        var playText = idx < n ? u.sentences[idx].en : dLines.lines.map(function (l) { return l.en; }).join(' ');
        el('sent-play').onclick = function () { Speech.speak(playText); };
        el('sent-rec').onclick = function () {
          var cnText = idx < n ? u.sentences[idx].cn : dLines.lines.map(function (l) { return l.cn || ''; }).join(' ');
          openReader(playText, cnText);
        };
        var show = Core.state().settings.showCn;
        function applyCn() {
          root.querySelectorAll('.cn').forEach(function (c) { c.style.display = show ? '' : 'none'; });
        }
        applyCn();
        el('sent-cn-toggle').onclick = function () {
          show = !show; Core.state().settings.showCn = show; Core.save(); applyCn();
          toast(show ? '已显示中文' : '已隐藏中文');
        };
        var enEls = root.querySelectorAll('.en.words');
        enEls.forEach(function (e) {
          var text = e.dataset.en;
          e.innerHTML = text.split(/(\s+)/).map(function (t) {
            if (/^\s+$/.test(t)) return t;
            return '<span class="w" data-w="' + esc(t.replace(/[^A-Za-z']/g, '')) + '">' + esc(t) + '</span>';
          }).join('');
        });
        root.querySelectorAll('.w').forEach(function (w) {
          w.onclick = function () {
            var wd = w.dataset.w; if (!wd) return;
            var cn = lookupCN(u, wd);
            popExplain(wd + (cn ? ' = ' + cn : ''));
            root.querySelectorAll('.w.show').forEach(function (x) { x.classList.remove('show'); });
            w.classList.add('show');
            Speech.speak(wd);
          };
        });
      },
    };
  }

  function lookupCN(u, word) {
    var w = u.words.filter(function (x) { return x.en.toLowerCase() === word.toLowerCase(); })[0];
    if (w) return w.cn;
    var p = u.phrases.filter(function (x) { return x.en.toLowerCase() === word.toLowerCase(); })[0];
    return p ? p.cn : '';
  }

  function popExplain(text) {
    var p = document.querySelector('.explain-pop');
    if (p) p.remove();
    p = document.createElement('div'); p.className = 'explain-pop'; p.textContent = text;
    document.body.appendChild(p);
    clearTimeout(p._tm); p._tm = setTimeout(function () { p.remove(); }, 1800);
  }

  /* 学习页：课文故事 */
  function textsView(u) {
    return {
      count: u.discourses.length,
      html: function (idx) {
        var d = u.discourses[idx];
        var lines = d.lines.map(function (l, i) {
          return '<div class="seg story-line" data-line="' + i + '"><div class="sp">' + esc(l.speaker || d.column) + '</div><div class="en">' + esc(l.en) + '</div></div>';
        }).join('');
        var qs = d.questions.map(function (q, i) {
          return '<div class="card" style="margin-top:12px"><b>Q' + (i + 1) + '. ' + esc(q.q) + '</b><div class="opts" data-q="' + i + '">' +
            q.options.map(function (o, j) { return '<button class="opt" data-j="' + j + '">' + esc(o) + '</button>'; }).join('') +
            '</div><div class="q-feedback" id="fb-' + i + '" hidden></div></div>';
        }).join('');
        return '<div class="q-type">' + esc(d.column) + ' · ' + esc(d.title) + ' · ' + esc(d.page) + '</div>' +
          '<div class="tool-row"><button id="read-all">▶ 逐句朗读</button><button id="toggle-cn">显示/隐藏中文</button><button id="stop-read">■ 停止</button></div>' +
          lines + '<div class="section-title">读后理解</div>' + (qs || '<p class="muted">本篇为拓展语篇，无理解题。</p>');
      },
      onRender: function (idx, root) {
        var d = u.discourses[idx];
        var segs = root.querySelectorAll('.seg[data-line]');
        // 中文显示（辅助翻译，逐句对应放在 data 中）
        var cnMap = {};
        d.lines.forEach(function (l) { cnMap[l.en] = l.cn || ''; });
        segs.forEach(function (sg) {
          var en = sg.querySelector('.en').textContent;
          var c = document.createElement('div'); c.className = 'cn'; c.textContent = cnMap[en] || '';
          sg.appendChild(c);
        });
        var showCn = Core.state().settings.showCn;
        if (!showCn) root.querySelectorAll('.cn').forEach(function (c) { c.style.display = 'none'; });
        el('toggle-cn').onclick = function () {
          var st = Core.state(); st.settings.showCn = !st.settings.showCn; Core.save();
          var on = st.settings.showCn;
          root.querySelectorAll('.cn').forEach(function (c) { c.style.display = on ? '' : 'none'; });
          toast(on ? '已显示中文' : '已隐藏中文');
        };
        el('read-all').onclick = function () {
          var i = 0;
          function next() {
            if (i >= d.lines.length) return;
            segs.forEach(function (s) { s.classList.remove('active'); });
            segs[i].classList.add('active');
            Speech.speak(d.lines[i].en, { onend: function () { i++; setTimeout(next, 300); } });
          }
          next();
        };
        el('stop-read').onclick = function () { Speech.stop(); segs.forEach(function (s) { s.classList.remove('active'); }); };
        segs.forEach(function (sg, i) { sg.onclick = function () { Speech.speak(d.lines[i].en); }; });
        d.questions.forEach(function (q, qi) {
          root.querySelectorAll('[data-q="' + qi + '"] button').forEach(function (b) {
            b.onclick = function () {
              var j = +b.dataset.j;
              var fb = el('fb-' + qi); fb.hidden = false;
              var parent = b.parentNode;
              parent.querySelectorAll('button').forEach(function (x, k) {
                x.classList.toggle('right', k === q.answer);
                x.classList.toggle('wrong', k === j && j !== q.answer);
              });
              if (j === q.answer) { fb.className = 'q-feedback ok'; fb.innerHTML = '<b>✅ 答对了</b>' + esc(q.explain); Speech.correct(); }
              else { fb.className = 'q-feedback no'; fb.innerHTML = '<b>再看一眼</b>正确答案：' + esc(q.options[q.answer]) + '<br>' + esc(q.explain); Speech.wrong(); }
            };
          });
        });
      },
    };
  }

  /* 学习页：歌谣 / 语法 */
  function chantsView(u) {
    return {
      count: u.chants.length,
      html: function (idx) {
        var c = u.chants[idx];
        return '<div class="q-type">' + (c.kind === 'song' ? '单元歌曲' : '语音 Chant') + '</div>' +
          '<h2 style="font-size:20px;margin:8px 0 14px">' + esc(c.title) + '</h2>' +
          '<div class="tool-row"><button id="chant-play">▶ 跟读全文</button><button id="chant-stop">■ 停止</button></div>' +
          c.lines.map(function (l, i) { return '<div class="seg" data-i="' + i + '"><div class="en">' + esc(l) + '</div></div>'; }).join('');
      },
      onRender: function (idx, root) {
        var c = u.chants[idx];
        var segs = root.querySelectorAll('.seg');
        segs.forEach(function (sg, i) { sg.onclick = function () { Speech.speak(c.lines[i]); }; });
        el('chant-play').onclick = function () {
          var i = 0;
          function next() {
            if (i >= c.lines.length) return;
            segs.forEach(function (s) { s.classList.remove('active'); });
            segs[i].classList.add('active');
            Speech.speak(c.lines[i], { onend: function () { i++; setTimeout(next, 220); } });
          }
          next();
        };
        el('chant-stop').onclick = function () { Speech.stop(); segs.forEach(function (s) { s.classList.remove('active'); }); };
      },
    };
  }

  function grammarView(u) {
    return {
      count: u.grammar.length,
      html: function (idx) {
        var g = u.grammar[idx];
        return '<div class="q-type">语法卡 ' + (idx + 1) + '/' + u.grammar.length + '</div>' +
          '<div class="gram-card" style="margin-top:12px"><h3>' + esc(g.title) + '</h3><p>' + esc(g.explain) + '</p><div class="eg">' + esc(g.example) + '</div></div>' +
          '<button class="play-btn" id="gram-play">🔊 听例句</button>';
      },
      onRender: function (idx) { el('gram-play').onclick = function () { Speech.speak(u.grammar[idx].example); }; },
    };
  }

  function studyPage(data, unitId, tab) {
    var u = data.units[unitId - 1];
    var view = tab === 'words' ? wordsView(u) : tab === 'sentences' ? sentencesView(u) :
      tab === 'texts' ? textsView(u) : tab === 'chants' ? chantsView(u) : grammarView(u);
    var tabName = STUDY_TABS.filter(function (t) { return t.k === tab; })[0];
    var h = topbar({ back: true, title: 'U' + unitId + ' · ' + (tabName ? tabName.n : '') }) + '<main class="page">';
    h += '<div class="part-tabs">' + STUDY_TABS.map(function (t) {
      return '<button class="part-tab ' + (t.k === tab ? 'on' : '') + '" data-t="' + t.k + '">' + t.n + '</button>';
    }).join('') + '</div>';
    h += '<div id="study-body"></div>';
    h += '<div class="pager"><button id="prev">‹ 上一页</button><span class="idx" id="idx"></span><button id="next">下一页 ›</button></div>';
    h += '<div class="word-strip" id="strip"></div></main>' + tabbar('map');
    app.innerHTML = h; bindTabs();
    el('btn-back').onclick = function () { global.App.go('unit', unitId); };

    document.querySelectorAll('[data-t]').forEach(function (b) {
      b.onclick = function () { global.App.go('study', { u: unitId, tab: b.dataset.t }); };
    });

    var idx = 0, body = el('study-body');
    function render() {
      body.innerHTML = '<div class="word-card">' + view.html(idx) + '</div>';
      el('idx').textContent = (idx + 1) + ' / ' + view.count + (view.pagerLabel ? ' ' + view.pagerLabel : '');
      el('prev').disabled = idx <= 0; el('next').disabled = idx >= view.count - 1;
      var strip = el('strip');
      if (view.strip && view.strip.length <= 300) {
        strip.innerHTML = view.strip.map(function (it, i) {
          var known = Core.state().wordKnown['u' + unitId + ':' + it.en];
          return '<button data-i="' + i + '" class="' + (i === idx ? 'on ' : '') + (known ? 'known' : '') + '">' + esc(it.en) + '</button>';
        }).join('');
        strip.querySelectorAll('button').forEach(function (b) { b.onclick = function () { idx = +b.dataset.i; render(); }; });
      } else strip.innerHTML = '';
      if (view.onRender) view.onRender(idx, body);
    }
    el('prev').onclick = function () { if (idx > 0) { idx--; render(); } };
    el('next').onclick = function () { if (idx < view.count - 1) { idx++; render(); } };
    // 手机左右滑动翻卡
    var tx = 0, ty = 0;
    body.addEventListener('touchstart', function (e) { tx = e.touches[0].clientX; ty = e.touches[0].clientY; }, { passive: true });
    body.addEventListener('touchend', function (e) {
      var dx = e.changedTouches[0].clientX - tx, dy = e.changedTouches[0].clientY - ty;
      if (Math.abs(dx) > 60 && Math.abs(dx) > Math.abs(dy) * 1.5) {
        if (dx < 0 && idx < view.count - 1) { idx++; render(); }
        else if (dx > 0 && idx > 0) { idx--; render(); }
      }
    }, { passive: true });
    render();
  }

  /* 难度选择 */
  function pickPage(data, unitId) {
    var s = Core.state();
    var rec = 'basic';
    var done = (s.levels['u' + unitId] || {});
    if (done.challenge) rec = 'challenge'; else if (done.basic) rec = 'mid';
    var chosen = null;
    var h = topbar({ back: true, title: 'Unit ' + unitId + ' 练习闯关' }) + '<main class="page">';
    h += '<div class="page-head"><h1>Unit ' + unitId + ' 练习闯关</h1><p>可以自己选，也可以按系统推荐（⭐）。答错不会扣分，重点是超越自己。</p></div>';
    h += '<div class="level-pick">';
    [['basic', '基础', '听音选词 · 释义匹配'], ['mid', '提高', '拼写 · 排序 · 填空'], ['challenge', '挑战', '长句听说读写']].forEach(function (x) {
      h += '<button data-l="' + x[0] + '" class="">' + x[1] + (x[0] === rec ? ' ⭐' : '') + '<small>' + x[2] + '</small></button>';
    });
    h += '</div>';
    h += '<button id="start-practice" class="q-next" disabled style="margin-top:14px;opacity:.45">开始练习 →</button>';
    h += '<div class="section-title">我的最好成绩</div><div class="card">';
    ['basic', 'mid', 'challenge', 'boss', 'sound', 'writing'].forEach(function (k) {
      var b = Core.bestOf(unitId, k);
      h += '<div class="log-row"><span>' + ({ basic: '基础', mid: '提高', challenge: '挑战', boss: 'Boss', sound: '语音辨音', writing: '写作练习' })[k] + '</span><span>' + (b ? ('★'.repeat(b.stars || 0) + ' ' + b.score + '/' + b.total) : '未挑战') + '</span></div>';
    });
    h += '</div></main>';
    app.innerHTML = h;
    el('btn-back').onclick = function () { global.App.go('unit', unitId); };
    var startBtn = el('start-practice');
    document.querySelectorAll('[data-l]').forEach(function (b) {
      b.onclick = function () {
        chosen = b.dataset.l;
        document.querySelectorAll('[data-l]').forEach(function (x) { x.classList.toggle('on', x === b); });
        startBtn.disabled = false; startBtn.style.opacity = '1';
      };
    });
    startBtn.onclick = function () {
      if (!chosen) { toast('请先选一个难度'); return; }
      global.App.go('level', { scope: 'unit', unit: unitId, level: chosen });
    };
  }

  global.UI = {
    init: init, toast: toast, modal: modal, topbar: topbar, tabbar: tabbar,
    bindTabs: bindTabs, mapPage: mapPage, unitPage: unitPage, studyPage: studyPage,
    pickPage: pickPage, esc: esc, openReader: openReader,
  };
})(window);
