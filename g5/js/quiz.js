/* quiz.js — 答题交互、拼写提示、结果页 */
(function (global) {
  'use strict';
  var app = null, esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]; }); };
  function init() { app = document.getElementById('app'); }

  var cur = null; // {questions, idx, score, results, meta}

  function levelName(k) {
    return ({ basic: '基础', mid: '提高', challenge: '挑战', boss: '单元Boss', final: '总复习',
      allboss: '全册大Boss', redo: '错题重练', daily: '今日复习',
      sound: '语音辨音', writing: '写作练习' })[k] || k;
  }
  function metaName(meta) {
    if (meta.scope === 'all') return '全册大Boss';
    if (meta.scope === 'rev') return '单元总复习';
    if (meta.scope === 'sound') return '语音辨音关';
    return levelName(meta.level);
  }

  function start(config, questions) {
    (questions || []).forEach(function (q) { if (q.subs) q._subIdx = 0; });
    cur = {
      questions: questions, idx: 0, score: 0, results: [],
      meta: config, answered: false,
      pointTotal: Questions.pointCount(questions),
    };
    render();
  }

  function advance() {
    var q = cur.questions[cur.idx];
    if (q && q.subs && (q._subIdx || 0) < q.subs.length - 1) {
      q._subIdx = (q._subIdx || 0) + 1;
      render();
    } else { cur.idx++; render(); }
  }

  function render() {
    var q = cur.questions[cur.idx];
    if (!q) return result();
    cur.answered = false;
    var total = cur.pointTotal || cur.questions.length;
    var donePoints = 0;
    for (var pi = 0; pi < cur.idx; pi++) {
      donePoints += cur.questions[pi].subs ? cur.questions[pi].subs.length : 1;
    }
    var subOffset = q.subs ? (q._subIdx || 0) : 0;
    // 题组：共享同一篇长文，逐小题作答
    var vq = q;
    if (q.subs) {
      var sub = q.subs[q._subIdx || 0];
      vq = Object.assign({}, q, {
        prompt: sub.prompt, options: sub.options, answer: sub.answer,
        explain: sub.explain, hint: q.hint || '',
      });
    }
    var h = '<header class="topbar"><button class="back" id="q-back">✕ 退出</button><div class="brand">' + esc(metaName(cur.meta)) + '</div><div class="spacer"></div><span class="chip">⚡ ' + Core.state().xp + '</span></header>';
    h += '<main class="quiz-wrap">';
    h += '<div class="quiz-bar"><span class="qnum">' + esc(metaName(cur.meta)) + ' · 第 ' + (cur.idx + 1) + '/' + cur.questions.length + ' 题' +
      (q.subs ? '（小题 ' + (subOffset + 1) + '/' + q.subs.length + '）' : '') + '</span>' +
      '<div class="qprog"><i style="width:' + ((donePoints + subOffset) / total * 100) + '%"></i></div><span class="qnum">✅ ' + cur.score + '</span></div>';

    h += '<div class="q-card"><div class="q-type">' + esc(vq.typeName || '') + ' · ' + esc(vq.cat || '') + '</div>';
    h += '<div class="q-prompt">' + esc(vq.prompt) + '</div><div class="q-hint">' + esc(vq.hint || '') + '</div>';

    if (q.audio) {
      h += '<button class="q-audio" id="q-audio">🔊 播放' + (q.type === 'listenComp' || q.type === 'longListen' ? '语篇' : '') + '</button>';
    }
    if (q.passage && q.type !== 'listenComp' && !(q.revealAfter && (q._subIdx || 0) < q.subs.length - 1)) {
      h += '<div class="seg" style="text-align:left"><div class="en" style="white-space:pre-line;font-size:17px;line-height:1.7;word-break:break-word">' + esc(q.passage) + '</div></div>';
    }

    if (vq.options) {
      h += '<div class="opts ' + (vq.options.length <= 2 ? 'two' : '') + '" id="opts">' +
        vq.options.map(function (o, i) { return '<button class="opt" data-i="' + i + '">' + esc(o.t) + '</button>'; }).join('') + '</div>';
    }
    if (q.speak) {
      h += '<div class="tool-row" style="justify-content:center;margin:12px 0;flex-wrap:wrap">' +
        '<button id="rec-btn" class="on">🎙 录音</button>' +
        '<button id="rec-stop" disabled>⏹ 停止</button>' +
        '<button id="mic-btn">🎤 智能打分</button></div>' +
        '<div id="mic-status" class="q-hint" style="text-align:center">先录音读一遍，可回放；再点智能打分。设备不支持时可自评</div>' +
        '<div id="rec-play" style="text-align:center;margin:8px 0"></div>' +
        '<div id="speak-detail" class="speak-detail" hidden></div>';
    }
    if (q.spell) {
      h += '<div class="spell-slots" id="slots">' + q.spell.target.split('').map(function () { return '<div class="slot">·</div>'; }).join('') + '</div>';
      if (q.spell.cn) h += '<div class="q-hint">中文：' + esc(q.spell.cn) + '</div>';
      h += '<div class="tool-row" style="justify-content:center"><button id="spell-hint">💡 首字母提示</button>' + (q.audio ? '<button id="spell-replay">🔊 重新听</button>' : '') + '<button id="spell-clear">⌫ 清空</button></div>';
      h += '<div class="keyboard" id="keys">' + q.spell.letters.map(function (l, i) { return '<button data-i="' + i + '">' + esc(l) + '</button>'; }).join('') + '</div>';
    }
    if (q.order) {
      h += '<div class="seg" id="order-slots" style="min-height:54px;text-align:left;font-size:17px;font-weight:700">（点下方单词，依次组成句子）</div>';
      h += '<div class="keyboard" id="order-keys">' + q.order.tokens.map(function (t, i) { return '<button data-i="' + i + '" style="width:auto;padding:0 12px;font-size:15px">' + esc(t) + '</button>'; }).join('') + '</div>';
      h += '<div class="tool-row" style="justify-content:center;margin-top:10px"><button id="order-submit" class="on">✓ 提交答案</button><button id="order-clear">⌫ 撤回</button></div>';
    }
    if (q.noScore) {
      h += '<button class="q-next" id="follow-done" style="margin-top:16px">🎤 我跟读完了，下一题 →</button>';
    }
    h += '<div class="q-feedback" id="q-fb" hidden></div>';
    h += '</div></main>';
    app.innerHTML = h;

    document.getElementById('q-back').onclick = function () {
      UI.modal('退出闯关', '当前进度不会保存为成绩，确定退出吗？', [
        { label: '继续答题', onClick: function () { } },
        { label: '确定退出', primary: true, onClick: function () { global.App.go(cur.meta.from || 'map'); } },
      ]);
    };

    if (q.audio) document.getElementById('q-audio').onclick = function () { Speech.speak(q.audio); };
    if (vq.options) bindOptions(vq);
    if (q.spell) bindSpell(q);
    if (q.order) bindOrder(q);
    if (q.speak) bindSpeak(q);
    if (q.noScore) {
      document.getElementById('follow-done').onclick = function () {
        cur.score++;
        Speech.correct();
        cur.results.push({ q: q, right: true, answer: '跟读完成', mine: '' });
        advance();
      };
    }
  }

  /* 真跟读：录音回放 + 语音识别打分 + 错词标红 + 打卡；不支持时降级为自评 */
  function bindSpeak(q) {
    var btn = document.getElementById('mic-btn'), status = document.getElementById('mic-status');
    var recBtn = document.getElementById('rec-btn'), stopBtn = document.getElementById('rec-stop');
    var playBox = document.getElementById('rec-play'), detailBox = document.getElementById('speak-detail');
    var tries = 0, best = 0, recording = false;

    function stamp() {
      try {
        var r = Core.markReading();
        if (global.UI && UI.toast) UI.toast('🎙 跟读已打卡 · 累计 ' + r.days + ' 天');
      } catch (e) { }
    }
    function showDetail(d) {
      if (!detailBox || !d) return;
      detailBox.hidden = false;
      detailBox.innerHTML = '<div class="sd-title">发音参考 ' + d.score + ' 分 · 红色为待练习的词</div>' +
        '<div class="sd-words">' + d.words.map(function (x) {
          return '<span class="' + (x.ok ? 'ok' : 'bad') + '">' + esc(x.w) + '</span>';
        }).join(' ') + '</div><div class="sd-heard">识别到：' + esc(d.heard || '（未识别）') + '</div>';
    }
    function tryAgain(msg) {
      btn.disabled = false; btn.textContent = '🎤 再打一次分';
      status.textContent = msg + '（最多 3 次，取最高分）';
    }

    if (recBtn) recBtn.onclick = function () {
      if (cur.answered || recording) return;
      if (!Speech.canRecord()) { status.textContent = '此设备不支持录音，可直接点智能打分或自评'; return; }
      status.textContent = '🔴 正在录音… 请大声朗读整句话';
      recBtn.disabled = true; stopBtn.disabled = false;
      Speech.startRecord(function (r) {
        if (!r.ok) {
          status.textContent = '麦克风不可用或未授权，可仍点智能打分';
          recBtn.disabled = false; stopBtn.disabled = true; return;
        }
        recording = true;
      });
    };
    if (stopBtn) stopBtn.onclick = function () {
      if (!recording) return;
      recording = false; recBtn.disabled = false; stopBtn.disabled = true;
      status.textContent = '录音完成，可回放或点智能打分';
      Speech.stopRecord(function (r) {
        if (r.ok && r.url) {
          playBox.innerHTML = '<audio controls src="' + r.url + '" style="max-width:100%;height:38px"></audio>';
          stamp();
        }
      });
    };

    btn.onclick = function () {
      if (cur.answered) return;
      btn.disabled = true; btn.textContent = '🎤 正在听…'; status.textContent = '请大声朗读整句话';
      Speech.recognize(q.speak.target, function (res) {
        if (!res.supported) {
          status.textContent = '此设备不支持语音识别。请自己朗读后点下面的按钮自评。';
          btn.textContent = '✅ 我读好了'; btn.disabled = false;
          btn.onclick = function () {
            if (cur.answered) return;
            cur.answered = true; cur.score++;
            stamp(); Speech.correct();
            cur.results.push({ q: q, right: true, answer: q.speak.target, mine: '自评完成' });
            finishFeedback(q, true, q.speak.target, '自评完成', '设备不支持自动识别，已按跟读完成计分');
          };
          return;
        }
        if (res.error) {
          tries++;
          if (tries >= 3) {
            cur.answered = true;
            cur.results.push({ q: q, right: false, answer: q.speak.target, mine: '未完成识别' });
            finishFeedback(q, false, q.speak.target, '未完成识别', '可以点“再闯一次”重试');
          } else tryAgain('没听清，' + ({ 'no-speech': '请靠近麦克风再读一遍', 'not-allowed': '请允许使用麦克风', 'network': '网络异常' }[res.error] || '再试一次'));
          return;
        }
        tries++;
        var d = Speech.scoreDetail(q.speak.target, res.transcript);
        showDetail(d);
        stamp();
        best = Math.max(best, d.score || 0);
        if (best >= 60 || tries >= 3) {
          var right = best >= 60;
          cur.answered = true;
          if (right) cur.score++;
          cur.results.push({ q: q, right: right, answer: q.speak.target, mine: res.transcript || '（未识别）' });
          finishFeedback(q, right, q.speak.target, res.transcript || '（未识别）',
            '发音参考分 ' + best + ' 分' + (right ? '，很棒！' : '，再听一遍原句试试'));
        } else tryAgain('这次 ' + (d.score || 0) + ' 分，再读一遍试试');
      });
    };
  }

  /* 跟读题专用反馈（不走 bindOptions 那套） */
  function finishFeedback(q, right, answerText, mineText, extra) {
    var fb = document.getElementById('q-fb'); fb.hidden = false;
    fb.className = 'q-feedback ' + (right ? 'ok' : 'no');
    fb.innerHTML = (right ? '<b>✅ 跟读完成！</b>' : '<b>再练一次会更好</b>') +
      '<br>课本原句：<b>' + esc(answerText) + '</b>' +
      (mineText ? '<br>你读到：' + esc(mineText) : '') +
      (extra ? '<br>' + esc(extra) : '');
    if (right) Speech.correct(); else Speech.wrong();
    var btn = document.createElement('button');
    btn.className = 'q-next'; btn.textContent = (cur.idx + 1 >= cur.questions.length) ? '查看闯关结果 →' : '下一题 →';
    btn.onclick = function () { advance(); };
    fb.parentNode.appendChild(btn);
    refreshScoreChip();
  }

  function refreshScoreChip() {
    var chips = document.querySelectorAll('.quiz-bar .qnum');
    if (chips.length > 1) chips[chips.length - 1].textContent = '✅ ' + cur.score;
  }

  function bindOptions(q) {
    document.querySelectorAll('#opts .opt').forEach(function (b) {
      b.onclick = function () {
        if (cur.answered) return;
        cur.answered = true;
        var i = +b.dataset.i, right = q.options[i].ok;
        document.querySelectorAll('#opts .opt').forEach(function (x, k) {
          x.classList.toggle('right', q.options[k].ok);
          if (k === i && !right) x.classList.add('wrong');
          x.disabled = true;
        });
        var ai = q.options.findIndex(function (o) { return o.ok; });
        finishOne(q, right, q.answerDisplay || q.options[ai].t, q.options[i].t);
      };
    });
  }

  function bindSpell(q) {
    var chosen = [], slots = document.getElementById('slots');
    var keys = document.getElementById('keys');
    function draw(bad) {
      slots.innerHTML = q.spell.target.split('').map(function (_, i) {
        var c = chosen[i];
        var cls = 'slot' + (bad && c && q.spell.target[i] !== c ? ' bad' : (c && q.spell.target[i] === c ? ' good' : ''));
        return '<div class="' + cls + '">' + (c || '·') + '</div>';
      }).join('');
      keys.querySelectorAll('button').forEach(function (b) { b.disabled = (b.dataset.used === '1'); });
    }
    keys.querySelectorAll('button').forEach(function (b) {
      b.onclick = function () {
        if (cur.answered || chosen.length >= q.spell.target.length) return;
        b.dataset.used = '1'; chosen.push(b.textContent); draw(null);
        if (chosen.length === q.spell.target.length) checkSpell();
      };
    });
    function checkSpell() {
      cur.answered = true;
      var mine = chosen.join(''), right = mine === q.spell.target;
      if (!right) draw(true);
      finishOne(q, right, q.spell.target, mine);
    }
    document.getElementById('spell-hint').onclick = function () {
      var first = q.spell.target[0];
      UI.toast('首字母是 ' + first + '，已为你填入');
      if (!chosen.length) {
        var k = Array.prototype.find.call(keys.querySelectorAll('button'), function (b) { return b.textContent === first && b.dataset.used !== '1'; });
        if (k) { k.dataset.used = '1'; chosen.push(first); draw(null); }
      }
    };
    if (document.getElementById('spell-replay')) document.getElementById('spell-replay').onclick = function () { Speech.speak(q.audio, { rate: 0.7 }); };
    document.getElementById('spell-clear').onclick = function () {
      if (cur.answered) return;
      chosen = []; keys.querySelectorAll('button').forEach(function (b) { b.dataset.used = ''; }); draw(null);
    };
  }

  function bindOrder(q) {
    var chosen = []; // [{i, t}]
    var slots = document.getElementById('order-slots'), keys = document.getElementById('order-keys');
    function draw() {
      if (!chosen.length) {
        slots.textContent = '（点下方单词，依次组成句子）';
      } else {
        slots.innerHTML = chosen.map(function (c, pos) {
          return '<span class="order-chip" data-pos="' + pos + '">' + esc(c.t) + '</span>';
        }).join(' ') + '<span class="muted" style="font-size:12px">（点单词可撤回）</span>';
        slots.querySelectorAll('.order-chip').forEach(function (s) {
          s.onclick = function () { removeAt(+s.dataset.pos); };
        });
      }
      keys.querySelectorAll('button').forEach(function (b) {
        b.disabled = chosen.some(function (c) { return String(c.i) === b.dataset.i; });
      });
    }
    function removeAt(pos) {
      if (cur.answered) return;
      var c = chosen.splice(pos, 1)[0];
      if (c) {
        var b = keys.querySelector('[data-i="' + c.i + '"]');
        if (b) b.disabled = false;
      }
      draw();
    }
    keys.querySelectorAll('button').forEach(function (b) {
      b.onclick = function () {
        if (cur.answered) return;
        chosen.push({ i: +b.dataset.i, t: q.order.tokens[+b.dataset.i] });
        draw();
      };
    });
    document.getElementById('order-clear').onclick = function () {
      if (cur.answered) return;
      chosen.slice().reverse().forEach(function (c, k) {
        var b = keys.querySelector('[data-i="' + c.i + '"]');
        if (b) b.disabled = false;
      });
      chosen = []; draw();
    };
    document.getElementById('order-submit').onclick = function () {
      if (cur.answered || !chosen.length) return;
      cur.answered = true;
      var mine = chosen.map(function (c) { return c.t; }).join(' ');
      var norm = function (s) { return s.replace(/\s+/g, ' ').trim().replace(/[.?!]$/, ''); };
      var accepted = [q.order.answer].concat(q.order.alts || []);
      var right = accepted.some(function (a) { return norm(mine) === norm(a); });
      finishOne(q, right, q.order.answer, mine);
    };
  }

  function finishOne(q, right, answerText, mineText) {
    var fb = document.getElementById('q-fb'); fb.hidden = false;
    var explain = q.explain || '';
    if (right) {
      cur.score++;
      fb.className = 'q-feedback ok';
      fb.innerHTML = '<b>✅ 答对了，继续保持！</b>' + esc(explain);
      Speech.correct();
      // 错题重练：答对累计 2 次才移出错题本
      if (q.wrongKey) {
        var cleared = Core.hitWrong(q.wrongKey);
        if (cleared) UI.toast('这道题已经掌握，移出错题本');
      }
    } else {
      fb.className = 'q-feedback no';
      fb.innerHTML = '<b>差一点，我们看一下</b>正确答案：<b>' + esc(answerText) + '</b>' +
        (mineText ? '<br>你的答案：' + esc(mineText) : '') +
        (explain ? '<br>' + esc(explain) : '');
      Speech.wrong();
      Core.addWrong({
        cat: q.cat || '其他', unit: q.unit || cur.meta.unit || 1,
        q: q.spell ? q.spell.cn :
          ((q.type === 'listenWord' || q.type === 'listenPic') ? q.audio :
            (q.hint && !/再听|听清|先听/.test(q.hint) ? q.hint : q.prompt)),
        answer: answerText, mine: mineText, explain: explain,
        qdata: Questions.snapshot(q),
      });
    }
    cur.results.push({ q: q, right: right, answer: answerText, mine: mineText });

    // 长听力：最后一个小题答完后展示课本原文，便于核对
    if (q.revealAfter && q.subs && (q._subIdx || 0) === q.subs.length - 1 && q.passage) {
      var rev = document.createElement('div');
      rev.className = 'seg'; rev.style.marginTop = '10px';
      rev.innerHTML = '<div class="en" style="white-space:pre-line;font-size:15px;line-height:1.6;word-break:break-word">' +
        '<b>📖 原文对照</b><br>' + esc(q.passage) + '</div>';
      fb.parentNode.appendChild(rev);
    }
    var btn = document.createElement('button');
    btn.className = 'q-next'; btn.textContent = (cur.idx + 1 >= cur.questions.length) ? '查看闯关结果 →' : '下一题 →';
    btn.onclick = function () { advance(); };
    fb.parentNode.appendChild(btn);
    if (q.noScore) {
      // 跟读题只播放，不判分：不计对错
      if (!right) { cur.score++; }
    }
    refreshScoreChip(); // ✅ 计数即时更新，不滞后一题
  }

  function result() {
    var total = cur.pointTotal || cur.questions.length, score = cur.score;
    var unit = cur.meta.unit || 0, level = cur.meta.level, scope = cur.meta.scope || 'unit';
    var isReview = !!cur.meta.isReview;
    var globalScope = (scope === 'rev' || scope === 'all' || scope === 'sound') ? scope : 'unit';
    // rev/all 也必须写入同一 store：rev:final / all:boss，地图/成长/家长同读
    var shouldRecord = (!isReview) && (unit > 0 || globalScope !== 'unit');
    var res = shouldRecord
      ? Core.recordResult(unit, level, score, total, isReview, globalScope)
      : { stars: 0, improved: false };
    var gained = isReview ? score * 3 : (res.gained != null ? res.gained : (10 + score * 4 + (res.stars || 0) * 5));
    if (isReview) Core.addXP(gained); // 复习也计入经验，但不写入关卡最高纪录
    var pct = Math.round(score / total * 100);
    var stars = res.stars || (pct >= 95 ? 3 : pct >= 80 ? 2 : pct >= 60 ? 1 : 0);
    var passed = (scope !== 'all') || (pct >= 80); // 全册大Boss 80% 才通关
    Speech.finish();
    var h = '<header class="topbar"><div class="brand">闯关完成</div><div class="spacer"></div><span class="chip gold">⚡ +' + gained + '</span></header>';
    h += '<main class="page"><div class="result-hero"><div class="score">' + score + '<span style="font-size:22px;color:var(--sub)">/' + total + '</span></div>';
    h += '<div class="stars">' + '★'.repeat(stars) + '<span style="color:#dfe6f0">' + '★'.repeat(3 - stars) + '</span></div>';
    h += '<div class="xp">' + (scope === 'all' && !passed ? '还差一点，80% 正确率即可通关' :
      (res.improved ? '🎉 刷新了自己的最高纪录！' : '每一次练习都有收获')) + '</div></div>';
    h += '<div class="card result-detail">';
    h += '<div class="row"><span>正确率</span><b>' + pct + '%' + (scope === 'all' ? (passed ? ' · 已通关' : ' · 未通关') : '') + '</b></div>';
    h += '<div class="row"><span>关卡</span><b>' + esc(metaName(cur.meta)) + '</b></div>';
    h += '<div class="row"><span>获得经验</span><b>+' + gained + ' XP</b></div>';
    h += '</div>';
    // 全册大Boss：按题型分组 + 按单元统计得分
    if (scope === 'all') {
      var byGroup = {}, byUnit = {};
      cur.results.forEach(function (r) {
        var g = r.q.group || '其他', u = r.q.unit || 0;
        if (!byGroup[g]) byGroup[g] = { s: 0, t: 0 };
        if (!byUnit['u' + u]) byUnit['u' + u] = { s: 0, t: 0 };
        byGroup[g].t++; byUnit['u' + u].t++;
        if (r.right) { byGroup[g].s++; byUnit['u' + u].s++; }
      });
      h += '<div class="section-title">得分分析 · 按题型</div><div class="card">';
      Object.keys(byGroup).forEach(function (g) {
        var x = byGroup[g];
        h += '<div class="row"><span>' + esc(g) + '</span><b>' + x.s + '/' + x.t + '</b></div>';
      });
      h += '</div><div class="section-title">得分分析 · 按单元</div><div class="card">';
      for (var u2 = 1; u2 <= 6; u2++) {
        var y = byUnit['u' + u2] || { s: 0, t: 0 };
        h += '<div class="row"><span>Unit ' + u2 + '</span><b>' + y.s + '/' + y.t + '</b></div>';
      }
      h += '</div>';
    }
    var wrongs = cur.results.filter(function (r) { return !r.right; });
    if (wrongs.length) {
      h += '<div class="section-title">这些题再看一眼</div>';
      wrongs.forEach(function (r) {
        h += '<div class="wrong-item"><div class="q">' + esc(r.q.prompt) + '</div><div class="a">正确答案：' + esc(r.answer) + '</div>' +
          (r.q.explain ? '<div class="muted">' + esc(r.q.explain) + '</div>' : '') + '</div>';
      });
    }
    h += '<button class="q-next" id="again" style="margin-top:16px">再闯一次</button>';
    h += '<button class="q-next" id="backmap" style="margin-top:8px;background:#eef4ff;color:var(--blue-d)">返回地图</button>';
    h += '</main>';
    app.innerHTML = h;
    document.getElementById('again').onclick = function () {
      if (isReview) { global.App.startReview(cur.meta.redo); return; }
      global.App.go('level', cur.meta);
    };
    document.getElementById('backmap').onclick = function () { global.App.go(cur.meta.from === 'review' ? 'review' : 'map'); };
  }

  global.Quiz = { init: init, start: start };
})(window);
