/* app.js — 路由与初始化 */
(function (global) {
  'use strict';
  var suppressHash = false;

  function hashFor(page, param) {
    if (page === 'level') return null;
    var h = '#/' + page;
    if (page === 'study') h += '/' + param.u + '/' + (param.tab || 'words');
    else if (page === 'writing') h += '/' + param.u;
    else if (page === 'pick') h += '/' + param.u;
    else if (typeof param === 'number') h += '/' + param;
    else if (param && param.u) h += '/' + param.u;
    return h;
  }

  function renderRoute(page, param) {
    if (page === 'map') return UI.mapPage(App.data);
    if (page === 'unit') return UI.unitPage(App.data, param);
    if (page === 'study') return UI.studyPage(App.data, param.u, param.tab);
    if (page === 'writing') return Pages.writingPage(App.data, param.u);
    if (page === 'pick') return UI.pickPage(App.data, param.u);
    if (page === 'level') return startLevel(param);
    if (page === 'review') return Pages.reviewPage(App.data);
    if (page === 'grow') return Pages.growPage();
    if (page === 'parent') return Pages.parentPage();
  }

  function routeFromHash() {
    if (!App.data) return;
    var parts = (location.hash || '').replace(/^#\/?/, '').split('/');
    var p = parts[0] || 'map';
    if (p === 'unit' && parts[1]) return UI.unitPage(App.data, +parts[1]);
    if (p === 'study' && parts[1]) return UI.studyPage(App.data, +parts[1], parts[2] || 'words');
    if (p === 'writing' && parts[1]) return Pages.writingPage(App.data, +parts[1]);
    if (p === 'pick' && parts[1]) return UI.pickPage(App.data, +parts[1]);
    if (p === 'review') return Pages.reviewPage(App.data);
    if (p === 'grow') return Pages.growPage();
    if (p === 'parent') return Pages.parentPage();
    return UI.mapPage(App.data);
  }

  var App = {
    data: null,
    reviewFilter: '全部',
    go: function (page, param) {
      Speech.stop();
      global.scrollTo(0, 0);
      var hash = hashFor(page, param);
      if (hash && location.hash !== hash) {
        suppressHash = true;
        location.hash = hash;
      }
      return renderRoute(page, param);
    },
    startReview: function (isRedo) {
      if (!App.data) return;
      var s = Core.state();
      if (isRedo && !s.wrongBook.length) { UI.toast('暂无错题，先去做 Boss 吧'); return; }
      var qs = isRedo
        ? Questions.fromWrong(App.data, s.wrongBook, Math.min(12, s.wrongBook.length))
        : Questions.daily(App.data, s.wrongBook, s.wordKnown, 10);
      if (!qs.length) { UI.toast(isRedo ? '暂无错题，先去做 Boss 吧' : '暂时没有可复习的内容'); return; }
      Quiz.start({ level: isRedo ? 'redo' : 'daily', unit: 0, isReview: true, redo: !!isRedo, from: 'review' }, qs);
    },
  };

  global.addEventListener('hashchange', function () {
    if (suppressHash) { suppressHash = false; return; }
    routeFromHash();
  });

  function startLevel(param) {
    var scope = param.scope || 'unit';
    var level = param.level || 'basic';
    var qs;
    if (scope === 'unit') {
      qs = Questions.build(App.data, param.unit, level, level === 'boss' ? 20 : 10);
    } else if (scope === 'sound') {
      qs = Questions.soundSet(App.data);
    } else if (scope === 'rev') {
      qs = Questions.revisionSet(App.data);
    } else {
      qs = Questions.finalSet(App.data);
    }
    Quiz.start({
      scope: scope, level: level, unit: param.unit || 0,
      from: param.from || 'map',
    }, qs);
  }

  function boot() {
    Core.load();
    UI.init(); Quiz.init(); Pages.init();
    // iOS 首次交互解锁音频
    document.addEventListener('touchstart', function once() {
      Speech.unlock();
      Speech.loadVoices();
      document.removeEventListener('touchstart', once);
    }, { passive: true });
    document.addEventListener('click', function once() {
      Speech.unlock();
      Speech.loadVoices();
      document.removeEventListener('click', once);
    }, true);

    fetch('workbook.json?v=20261130f')
      .then(function (r) { if (!r.ok) throw new Error('data load failed'); return r.json(); })
      .then(function (data) {
        App.data = data;
        Core.checkBadges();
        routeFromHash();
        setTimeout(function () { Speech.checkMute(); }, 1200);
      })
      .catch(function (e) {
        var root = document.getElementById('app');
        root.dataset.err = (e && e.message) || String(e);
        root.innerHTML =
          '<div class="loading-screen"><div class="loader-logo">!</div><div class="loader-text">数据加载失败，请刷新重试</div></div>';
      });
  }

  global.App = App;
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
})(window);
