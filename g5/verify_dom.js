/* DOM 层流程验收：题组逐小题作答、真跟读降级、结果写入（Node 模拟 DOM）*/
global.window = global;
var mem = {};
global.localStorage = { getItem: function (k) { return mem[k] || null; }, setItem: function (k, v) { mem[k] = String(v); }, removeItem: function (k) { delete mem[k]; } };

function El(id) {
  this.id = id; this.dataset = {}; this.style = {}; this.children = []; this._html = ''; this.textContent = ''; this.hidden = false;
  this.classList = { add: function () { }, remove: function () { }, toggle: function () { }, contains: function () { return false; } };
}
var optCache = null;
Object.defineProperty(El.prototype, 'innerHTML', {
  get: function () { return this._html; },
  set: function (v) {
    this._html = String(v);
    if (this.id === 'app') {
      optCache = null;
      var m = this._html.match(/<div class="opts[^"]*" id="opts">([\s\S]*?)<\/div>/);
      if (m) get('opts')._html = m[1];
    }
  },
});
El.prototype.appendChild = function (c) { this.children.push(c); return c; };
El.prototype.querySelectorAll = function () { return []; };
El.prototype.querySelector = function () { return null; };
var els = {};
function get(id) {
  if (!els[id]) {
    els[id] = new El(id);
    if (id !== 'app') els[id].parentNode = get('app');
  }
  return els[id];
}
global.document = {
  readyState: 'complete',
  getElementById: get,
  createElement: function (tag) { return new El(tag); },
  addEventListener: function () { },
  querySelectorAll: function (sel) {
    if (sel === '#opts .opt') {
      if (!optCache) {
        var html = get('opts')._html || '';
        var n = (html.match(/data-i="\d+"/g) || []).length;
        optCache = [];
        for (var i = 0; i < n; i++) { var e = new El('opt' + i); e.dataset.i = String(i); optCache.push(e); }
      }
      return optCache;
    }
    return [];
  },
  querySelector: function () { return null; },
};
global.UI = {
  modal: function () { }, toast: function (m) { console.log('  toast:', m); },
  topbar: function () { return '<header class="topbar"></header>'; },
  tabbar: function () { return '<nav class="tabbar"></nav>'; },
  bindTabs: function () { },
};
global.Toast = global.UI.toast;
global.App = { go: function () { }, data: null };
require('./js/core.js');
require('./js/questions.js');
require('./js/speech.js');
require('./js/quiz.js');
require('./js/pages.js');
global.location = { hash: '' };
var fs = require('fs');
var data = JSON.parse(fs.readFileSync('./workbook.json', 'utf-8'));
App.data = data;
Core.load(); Quiz.init(); Pages.init();
var pass = 0, fail = 0;
function ok(c, n, x) { if (c) { pass++; console.log('PASS ' + n); } else { fail++; console.log('FAIL ' + n + (x ? ' :: ' + x : '')); } }
function appHtml() { return get('app')._html; }
function lastBtn() { var c = get('app').children; return c.length ? c[c.length - 1] : null; }
function clickOpts(answer) { var bs = document.querySelectorAll('#opts .opt'); if (bs[answer] && bs[answer].onclick) bs[answer].onclick(); }
function answerOne(q) {
  var ans = q.subs ? q.subs[q._subIdx || 0].answer : q.answer;
  clickOpts(ans);
  var b = lastBtn(); if (b && b.onclick) b.onclick();
}

// 1. 长阅读题组：逐小题走完
var gq = Questions.buildMixed(data, [{ type: 'longRead', unit: 3 }])[0];
Quiz.start({ scope: 'unit', unit: 3, level: 'challenge', from: 'map' }, [gq]);
ok(/小题 1\//.test(appHtml()), '长阅读从小题 1 开始');
ok(appHtml().indexOf('q-prompt') > 0 && appHtml().indexOf('opts') > 0, '长阅读渲染题干与选项');
for (var i = 0; i < gq.subs.length; i++) {
  answerOne(gq);
  if (i < gq.subs.length - 1) ok(new RegExp('小题 ' + (i + 2) + '/').test(appHtml()), '进入小题 ' + (i + 2));
}
ok(/闯关完成/.test(appHtml()), '长阅读答完进入结果页');
ok(!!Core.state().best['u3:challenge'], '长阅读成绩写入 u3:challenge');

// 2. 长听力：答完最后一小题显示原文
var lq = Questions.buildMixed(data, [{ type: 'longListen', unit: 5 }])[0];
Quiz.start({ scope: 'unit', unit: 5, level: 'challenge', from: 'map' }, [lq]);
ok(appHtml().indexOf('原文对照') < 0, '长听力答题时隐藏原文');
for (var j = 0; j < lq.subs.length; j++) {
  answerOne(lq);
  if (j === lq.subs.length - 1) ok(get('q-fb').parentNode.children.some(function (c) { return /原文对照/.test(c._html || ''); }), '长听力答完显示原文对照');
  else { var b2 = lastBtn(); if (b2 && b2.onclick) b2.onclick(); }
}

// 3. 真跟读：识别不支持时降级自评，仍可完成
var sq = Questions.buildMixed(data, [{ type: 'speakScore', unit: 2 }])[0];
var origRecognize = Speech.recognize;
Speech.recognize = function (t, cb) { cb({ supported: false }); };
Quiz.start({ scope: 'unit', unit: 2, level: 'challenge', from: 'map' }, [sq]);
ok(appHtml().indexOf('mic-btn') > 0, '真跟读渲染麦克风按钮');
get('mic-btn').onclick();
ok(/我读好了/.test(get('mic-btn').textContent), '不支持识别时降级为自评按钮');
get('mic-btn').onclick();
var finBtn = lastBtn(); if (finBtn && finBtn.onclick) finBtn.onclick();
ok(/闯关完成/.test(appHtml()), '自评后可完成跟读关');
ok(!!Core.state().best['u2:challenge'], '跟读成绩写入记录');
Speech.recognize = origRecognize;

// 4. 写作页渲染与逐句检查流程
Pages.writingPage(data, 1);
ok(appHtml().indexOf('写作练习 · Unit 1') > 0 && appHtml().indexOf('write-check') > 0, '写作页渲染');
for (var w = 0; w < 3; w++) {
  var m = appHtml().match(/可用关键词：([^<]+)<\/div>/);
  var kws = m ? m[1].split(' · ') : ['test'];
  get('write-input').value = 'I ' + kws.join(' ') + '.';
  get('write-check').onclick();
  ok(/q-feedback/.test(appHtml()) && /课本参考句/.test(get('write-fb')._html), '写作第 ' + (w + 1) + ' 句反馈');
  var wb = lastBtn(); if (wb && wb.onclick) wb.onclick();
}
ok(/写作结果|逐句对照/.test(appHtml()) || /逐句对照/.test(appHtml()), '写作完成进入对照页');
ok(!!Core.state().best['u1:writing'], '写作成绩写入 u1:writing');

// 4b. 写作语序检查：错序句不得满分
Pages.writingPage(data, 1);
var wm = appHtml().match(/可用关键词：([^<]+)<\/div>/);
var wk = wm ? wm[1].split(' · ') : ['can', 'you', 'do'];
var sample = (Questions.writingSet(data, 1, 3)[0] || {}).sample || '';
var badOrder = /^(what|where|when|how|why|who|which)\b/i.test(sample) ? 'What the can you do?' : wk.slice().reverse().join(' ');
get('write-input').value = badOrder;
get('write-check').onclick();
ok(/语序 ✗/.test(get('write-fb')._html), '写作语序错误被识别（不再只查关键词）', get('write-fb')._html.slice(0, 160));

// 5. 家长页：数据管理按钮渲染
Pages.parentPage();
ok(appHtml().indexOf('export-data') > 0 && appHtml().indexOf('import-data') > 0, '家长页含导出/导入入口');
ok(/6 关/.test(appHtml()), '家长页按 6 关统计进度');

console.log('\nDOM RESULT: ' + pass + ' PASS / ' + fail + ' FAIL');
process.exit(fail ? 1 : 0);
