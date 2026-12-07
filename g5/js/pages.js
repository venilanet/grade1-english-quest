/* pages.js — 复习页、成长页、家长页 */
(function (global) {
  'use strict';
  var app = null;
  var esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]; }); };
  function init() { app = document.getElementById('app'); }
  var CATS = Core.cats;

  /* 写作练习：按课本句型写英文，本地检查关键词、语序与格式，不联网评分 */
  // 语序检查：① 疑问句疑问词后必须紧跟 be/助动词/情态动词（抓 What the can you do?）
  //           ② 参考句实词须按相同相对顺序出现在作答中（子序列），覆盖率过半才算语序正确
  function wordOrderOK(mine, sample) {
    var norm = function (s) {
      return String(s || '').toLowerCase().replace(/[.!?]+$/, '')
        .replace(/[^a-z0-9'\s]/g, ' ').split(/\s+/).filter(Boolean);
    };
    var mw = norm(mine), sw = norm(sample);
    if (!mw.length || !sw.length) return true;
    var qw = /^(what|where|when|how|why|who|which)$/;
    var aux = /^(am|is|are|was|were|do|does|did|can|could|will|would|should|may|might|must|have|has|had)$/;
    if (qw.test(mw[0]) && qw.test(sw[0]) && !aux.test(mw[1])) return false;
    var stop = /^(a|an|the|for|of|in|on|at|to)$/;
    var key = sw.filter(function (w) { return !stop.test(w); });
    if (key.length < 2) return true;
    var pos = 0, matched = 0;
    for (var i = 0; i < mw.length && pos < key.length; i++) {
      if (mw[i] === key[pos]) { matched++; pos++; }
    }
    return matched >= 2 && matched / key.length >= 0.5;
  }
  var writingState = null;
  function writingPage(data, unit) {
    if (!writingState || writingState.unit !== unit) {
      writingState = {
        unit: unit, items: Questions.writingSet(data, unit, 3),
        idx: 0, score: 0, done: [], input: '',
      };
    }
    if (!writingState.items.length) {
      app.innerHTML = UI.topbar({ back: true }) + '<main class="page"><div class="card muted">这个单元暂时没有可用于写作的课本句型。</div></main>';
      document.getElementById('btn-back').onclick = function () { global.App.go('unit', unit); };
      return;
    }
    if (writingState.idx >= writingState.items.length) return writingResult(data, unit);
    var it = writingState.items[writingState.idx];
    var h = UI.topbar({ back: true }) + '<main class="page">';
    h += '<div class="page-head"><h1>写作练习 · Unit ' + unit + '</h1><p>根据课本句型把中文写成英文。只做本地检查，不联网评分。</p></div>';
    h += '<div class="card"><div class="q-type">第 ' + (writingState.idx + 1) + '/' + writingState.items.length + ' 题 · 看中文写英文</div>';
    h += '<div class="q-prompt">' + esc(it.cn) + '</div>';
    h += '<div class="q-hint">可用关键词：' + it.keywords.map(function (k) { return esc(k); }).join(' · ') + '</div>';
    h += '<textarea id="write-input" rows="3" placeholder="在这里写出英文句子" style="width:100%;box-sizing:border-box;margin-top:12px;padding:12px;border:1px solid var(--line);border-radius:12px;font-size:16px;font-family:inherit">' + esc(writingState.input || '') + '</textarea>';
    h += '<button class="q-next" id="write-check" style="margin-top:12px">✓ 检查这一句</button>';
    h += '<div class="q-feedback" id="write-fb" hidden></div></div></main>' + UI.tabbar('map');
    app.innerHTML = h; UI.bindTabs();
    document.getElementById('btn-back').onclick = function () { writingState = null; global.App.go('unit', unit); };
    document.getElementById('write-check').onclick = function () {
      var mine = (document.getElementById('write-input').value || '').trim();
      if (!mine) { UI.toast('先写一句英文再检查'); return; }
      var low = mine.toLowerCase();
      var hit = it.keywords.filter(function (k) { return low.indexOf(k.toLowerCase()) >= 0; }).length;
      var cap = /^[A-Z]/.test(mine), punct = /[.!?]$/.test(mine);
      var words = mine.split(/\s+/).filter(Boolean).length;
      var need = Math.min(2, it.keywords.length);
      var order = wordOrderOK(mine, it.sample);
      var ok = hit >= need && cap && punct && words >= 3 && order;
      if (ok) writingState.score++;
      else Core.addWrong({
        cat: '写作', unit: unit, q: it.cn, answer: it.sample, mine: mine,
        explain: '课本参考句：' + it.sample,
      });
      writingState.done.push({ it: it, mine: mine, hit: hit, cap: cap, punct: punct, ok: ok });
      var fb = document.getElementById('write-fb'); fb.hidden = false;
      fb.className = 'q-feedback ' + (ok ? 'ok' : 'no');
      fb.innerHTML = (ok ? '<b>✅ 写得很不错！</b>' : '<b>再对照课本原句看一下</b>') +
        '<br>关键词：' + hit + '/' + it.keywords.length + ' · 语序 ' + (order ? '✓' : '✗') +
        ' · 首字母大写 ' + (cap ? '✓' : '✗') + ' · 句末标点 ' + (punct ? '✓' : '✗') +
        '<br>课本参考句：<b>' + esc(it.sample) + '</b>';
      if (ok) Speech.correct(); else Speech.wrong();
      var btn = document.createElement('button');
      btn.className = 'q-next'; btn.style.marginTop = '10px';
      btn.textContent = (writingState.idx + 1 >= writingState.items.length) ? '查看写作结果 →' : '下一句 →';
      btn.onclick = function () {
        writingState.idx++; writingState.input = ''; writingPage(data, unit);
      };
      fb.parentNode.appendChild(btn);
    };
  }

  function writingResult(data, unit) {
    var n = writingState.items.length, score = writingState.score;
    var res = Core.recordResult(unit, 'writing', score, n, false, 'unit');
    var h = UI.topbar({ back: true }) + '<main class="page">';
    h += '<div class="result-hero"><div class="score">' + score + '<span style="font-size:22px;color:var(--sub)">/' + n + '</span></div>';
    h += '<div class="stars">' + '★'.repeat(res.stars) + '<span style="color:#dfe6f0">' + '★'.repeat(3 - res.stars) + '</span></div>';
    h += '<div class="xp">' + (res.improved ? '🎉 刷新了自己的最高纪录！' : '每一次动笔都有收获') + '</div></div>';
    h += '<div class="section-title">逐句对照</div>';
    writingState.done.forEach(function (d, i) {
      h += '<div class="wrong-item"><div class="q">' + (i + 1) + '. ' + esc(d.it.cn) + '</div>' +
        '<div class="a">你写的：' + esc(d.mine) + (d.ok ? ' ✓' : '') + '</div>' +
        '<div class="muted">课本参考句：' + esc(d.it.sample) + '</div></div>';
    });
    h += '<button class="q-next" id="write-again" style="margin-top:16px">再写一次</button>';
    h += '<button class="q-next" id="write-back" style="margin-top:8px;background:#eef4ff;color:var(--blue-d)">返回单元</button>';
    h += '</main>' + UI.tabbar('map');
    app.innerHTML = h; UI.bindTabs();
    document.getElementById('btn-back').onclick = function () { writingState = null; global.App.go('unit', unit); };
    document.getElementById('write-again').onclick = function () { writingState = null; writingPage(data, unit); };
    document.getElementById('write-back').onclick = function () { writingState = null; global.App.go('unit', unit); };
  }

  function reviewPage(data) {
    Core.touchDay();
    var s = Core.state();
    var filter = global.App.reviewFilter || '全部';
    var list = s.wrongBook.filter(function (w) { return filter === '全部' || w.cat === filter; });
    var h = UI.topbar({ title: '错题本与复习' }) + '<main class="page">';
    h += '<div class="hero" style="background:linear-gradient(135deg,#0fa89a,#28c0b2)"><h1>今日复习</h1><p>优先练习错题和未掌握的内容，比学新内容更有效。</p>';
    h += '<div class="hero-stats"><div><b>' + s.wrongBook.length + '</b>错题总数</div><div><b>' + s.streak + '</b>连续天数</div><div><b>' + s.learnedDays.length + '</b>学习天数</div></div></div>';
    var dailyN = Questions.daily(data, s.wrongBook, s.wordKnown, 10).length;
    h += '<div class="tool-row"><button id="today-review" class="on">▶ 今日复习（' + dailyN + '题）</button>' +
      '<button id="redo-wrong" class="' + (s.wrongBook.length ? '' : 'off') + '" ' + (s.wrongBook.length ? '' : 'style="opacity:.45"') + '>🔁 错题重练（' + s.wrongBook.length + '题）</button>' +
      '<button id="export-wrong">📄 导出清单</button></div>';
    h += '<div class="section-title">错题分类</div><div class="filter-row">' + CATS.map(function (c) {
      return '<button data-c="' + c + '" class="' + (c === filter ? 'on' : '') + '">' + c + '</button>';
    }).join('') + '</div>';
    if (!list.length) h += '<div class="card muted">这个分类下还没有错题，继续保持！</div>';
    list.slice(0, 50).forEach(function (w) {
      h += '<div class="wrong-item"><div class="top"><span class="tag">' + esc(w.cat) + ' · U' + (w.unit || '?') + '</span><span class="muted">错 ' + (w.times || 1) + ' 次</span></div>' +
        '<div class="q">' + esc(w.q) + '</div><div class="a">正确：' + esc(w.answer) + '</div>' +
        (w.explain ? '<div class="muted">' + esc(w.explain) + '</div>' : '') + '</div>';
    });
    h += '</main>' + UI.tabbar('review');
    app.innerHTML = h; UI.bindTabs();
    document.querySelectorAll('[data-c]').forEach(function (b) {
      b.onclick = function () { global.App.reviewFilter = b.dataset.c; reviewPage(data); };
    });
    document.getElementById('today-review').onclick = function () { global.App.startReview(false); };
    document.getElementById('redo-wrong').onclick = function () {
      if (!s.wrongBook.length) { UI.toast('暂无错题，先去做 Boss 吧'); return; }
      global.App.startReview(true);
    };
    document.getElementById('export-wrong').onclick = function () {
      var text = '五年级英语闯关 · 错题清单\n生成日期：' + Core.today() + '\n\n';
      s.wrongBook.forEach(function (w, i) {
        text += (i + 1) + '. [' + w.cat + ' · Unit ' + w.unit + '] ' + w.q + '\n   正确答案：' + w.answer + (w.explain ? '\n   说明：' + w.explain : '') + '\n\n';
      });
      var blob = new Blob([text], { type: 'text/plain;charset=utf-8' });
      var a = document.createElement('a'); a.href = URL.createObjectURL(blob);
      a.download = '英语错题清单_' + Core.today() + '.txt'; a.click();
      setTimeout(function () { URL.revokeObjectURL(a.href); }, 1000);
      UI.toast('清单已导出，可打印');
    };
  }

  function growPage() {
    var s = Core.state(), lp = Core.levelProgress();
    var h = UI.topbar({ title: '我的成长' }) + '<main class="page">';
    h += '<div class="hero"><h1>Level ' + lp.lv + '</h1><p>经验值 ' + s.xp + ' · 距离下一级还需 ' + Math.max(0, lp.need - lp.cur) + ' XP</p>';
    h += '<div class="prog" style="background:rgba(255,255,255,.3);border-radius:5px;height:8px;margin-top:12px"><i style="display:block;height:100%;width:' + lp.pct + '%;background:#fff;border-radius:5px"></i></div></div>';
    h += '<div class="stat-grid"><div class="stat-box"><b>' + s.xp + '</b><span>累计经验值</span></div><div class="stat-box"><b>' + s.streak + '</b><span>当前连续天数</span></div>' +
      '<div class="stat-box"><b>' + Core.knownCount(global.App.data) + '</b><span>已掌握单词</span></div>' +
      '<div class="stat-box"><b>' + Object.keys(s.best).length + '</b><span>通关记录</span></div>' +
      '<div class="stat-box"><b>' + (s.readDays || []).length + '</b><span>跟读打卡天数</span></div>' +
      '<div class="stat-box"><b>' + (s.readCount || 0) + '</b><span>累计朗读次数</span></div></div>';
    h += '<div class="section-title">成就徽章</div><div class="badge-grid">';
    Core.badges.forEach(function (b) {
      var got = !!s.badges[b.id];
      h += '<div class="badge ' + (got ? 'got' : '') + '"><div class="bi">' + b.icon + '</div><div class="bn">' + b.name + '</div><div class="bd">' + b.desc + '</div></div>';
    });
    h += '</div><div class="section-title">我的历史最好成绩</div><div class="card">';
    var bestKeys = Object.keys(s.best);
    if (!bestKeys.length) h += '<p class="muted">还没有通关记录，去地图上选一关吧。</p>';
    bestKeys.forEach(function (k) {
      var b = s.best[k];
      h += '<div class="log-row"><span>' + esc(k.replace('u', 'Unit ').replace(':', ' · ').replace('rev · final', '总复习').replace('all · boss', '全册Boss').replace('sound · final', '语音辨音关')) + '</span><span>' + '★'.repeat(b.stars) + ' ' + b.score + '/' + b.total + '</span></div>';
    });
    h += '</div></main>' + UI.tabbar('grow');
    app.innerHTML = h; UI.bindTabs();
  }

  function parentPage() {
    var s = Core.state();
    var byCat = { };
    Core.cats.forEach(function (c) { if (c !== '全部') byCat[c] = 0; });
    s.wrongBook.forEach(function (w) { if (byCat[w.cat] != null) byCat[w.cat]++; else byCat['选择'] = (byCat['选择'] || 0) + 1; });
    var h = UI.topbar({ title: '家长中心' }) + '<main class="page">';
    h += '<div class="page-head"><h1>学习情况</h1><p>数据只保存在本机浏览器，不会上传。</p></div>';
    h += '<div class="stat-grid">';
    h += '<div class="stat-box"><b>' + s.logs.length + '</b><span>累计闯关次数</span></div>';
    h += '<div class="stat-box"><b>' + s.learnedDays.length + '</b><span>学习天数</span></div>';
    h += '<div class="stat-box"><b>' + s.streak + '</b><span>连续天数</span></div>';
    h += '<div class="stat-box"><b>' + s.xp + '</b><span>累计经验</span></div></div>';

    h += '<div class="section-title">各单元进度</div><div class="card">';
    for (var u = 1; u <= 6; u++) {
      var ud = global.App.data.units[u - 1];
      var known = ud.words.filter(function (w) { return s.wordKnown['u' + u + ':' + w.en]; }).length;
      var doneN = ['basic', 'mid', 'challenge', 'boss', 'sound', 'writing'].filter(function (k) { return !!Core.bestOf(u, k); }).length;
      h += '<div class="log-row"><span>Unit ' + u + ' ' + esc(ud.title) + '</span><span>' + known + '/' + ud.words.length + ' 词 · ' + doneN + '/6 关' + (Core.bossCleared(u) ? ' · Boss ✓' : '') + '</span></div>';
    }
    h += '</div>';

    h += '<div class="section-title">错题分类统计</div><div class="card">';
    Object.keys(byCat).forEach(function (c) {
      h += '<div class="log-row"><span>' + c + '</span><b>' + byCat[c] + '</b></div>';
    });
    h += '</div>';

    h += '<div class="section-title">最近学习记录</div><div class="card">';
    if (!s.logs.length) h += '<p class="muted">暂无记录。</p>';
    function logName(l) {
      if (l.scope === 'rev') return '总复习';
      if (l.scope === 'all') return '全册大Boss';
      if (l.scope === 'sound') return '语音辨音关';
      if (l.review) return (l.level === 'redo' ? '错题重练' : '今日复习');
      if (l.unit) return 'U' + l.unit + ' ' + esc(l.level === 'boss' ? 'Boss' : l.level);
      return esc(l.level);
    }
    s.logs.slice(0, 12).forEach(function (l) {
      var d = new Date(l.ts);
      h += '<div class="log-row"><span>' + (d.getMonth() + 1) + '/' + d.getDate() + ' ' + String(d.getHours()).padStart(2, '0') + ':' + String(d.getMinutes()).padStart(2, '0') + ' · ' + logName(l) + '</span><span>' + l.score + '/' + l.total + '</span></div>';
    });
    h += '</div>';

    h += '<div class="section-title">设置</div><div class="card">';
    h += '<div class="set-row"><label>朗读语速</label><input type="range" id="set-rate" min="0.5" max="1.3" step="0.05" value="' + s.settings.rate + '"><span id="rate-val">' + s.settings.rate + '</span></div>';
    h += '<div class="set-row"><label>音效</label><button id="set-sfx" class="part-tab ' + (s.settings.sfx ? 'on' : '') + '">' + (s.settings.sfx ? '开启' : '关闭') + '</button></div>';
    h += '<div class="set-row"><label>显示中文提示</label><button id="set-cn" class="part-tab ' + (s.settings.showCn ? 'on' : '') + '">' + (s.settings.showCn ? '开启' : '关闭') + '</button></div>';
    h += '<div class="set-row"><label>朗读音色</label><select id="set-voice"><option value="auto">自动选择</option>' +
      Speech.getVoices().map(function (v) { return '<option value="' + esc(v.name) + '" ' + (s.settings.voice === v.name ? 'selected' : '') + '>' + esc(v.name) + '</option>'; }).join('') + '</select></div>';
    h += '</div>';
    h += '<div class="section-title">数据管理（换设备时用）</div><div class="card">';
    h += '<p class="muted">不需要登录。导出文件可在另一台设备导入，继续同一份进度。</p>';
    h += '<div class="tool-row"><button id="export-data">📦 导出学习数据</button><button id="import-data">📥 导入学习数据</button></div>';
    h += '<input type="file" id="import-file" accept="application/json,.json" hidden></div>';
    h += '<button class="danger-btn" id="reset">⚠️ 一键重置全部进度</button>';
    h += '<p class="muted" style="text-align:center;margin-top:20px">教材依据：' + esc(global.App.data.meta.book) + '<br>内容来自课本 P2–P88 截图逐页整理</p>';
    h += '</main>' + UI.tabbar('parent');
    app.innerHTML = h; UI.bindTabs();

    document.getElementById('set-rate').oninput = function () {
      s.settings.rate = +this.value; document.getElementById('rate-val').textContent = this.value; Core.save();
    };
    document.getElementById('set-rate').onchange = function () { Speech.speak('This is the speed.'); };
    document.getElementById('set-sfx').onclick = function () {
      s.settings.sfx = !s.settings.sfx; Core.save(); parentPage();
    };
    document.getElementById('set-cn').onclick = function () {
      s.settings.showCn = !s.settings.showCn; Core.save(); parentPage();
    };
    document.getElementById('set-voice').onchange = function () { s.settings.voice = this.value; Core.save(); Speech.speak('Hello, this is my voice.'); };
    document.getElementById('export-data').onclick = function () {
      var payload = { app: 'g5english-quest', version: 1, exportedAt: new Date().toISOString(), state: Core.state() };
      var blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json;charset=utf-8' });
      var a = document.createElement('a'); a.href = URL.createObjectURL(blob);
      a.download = '五年级英语进度_' + Core.today() + '.json'; a.click();
      setTimeout(function () { URL.revokeObjectURL(a.href); }, 1000);
      UI.toast('学习数据已导出');
    };
    var importFile = document.getElementById('import-file');
    document.getElementById('import-data').onclick = function () { importFile.value = ''; importFile.click(); };
    importFile.onchange = function () {
      var f = importFile.files && importFile.files[0]; if (!f) return;
      var reader = new FileReader();
      reader.onload = function () {
        var st = null;
        try {
          var obj = JSON.parse(reader.result);
          st = obj && obj.state;
          if (!st || typeof st !== 'object' || typeof st.xp !== 'number' || !st.settings) throw new Error('bad format');
        } catch (e) { UI.toast('导入失败：文件格式不对'); return; }
        UI.modal('导入学习数据', '将用文件中的进度覆盖本机当前进度，确定继续吗？', [
          { label: '取消', onClick: function () { } },
          { label: '确认导入', primary: true, onClick: function () {
            try { Core.replaceState(st); UI.toast('导入成功'); global.App.go('map'); }
            catch (e) { UI.toast('导入失败：' + e.message); }
          } },
        ]);
      };
      reader.readAsText(f);
    };
    document.getElementById('reset').onclick = function () {
      UI.modal('确认重置', '将删除本机保存的全部进度、错题和成就，且不可恢复。建议先导出错题清单。', [
        { label: '取消', onClick: function () { } },
        { label: '确认重置', primary: true, onClick: function () { Core.reset(); UI.toast('进度已重置'); global.App.go('map'); } },
      ]);
    };
  }

  global.Pages = { init: init, writingPage: writingPage, reviewPage: reviewPage,
    growPage: growPage, parentPage: parentPage };
})(window);
