/* P2 逻辑验收（Node）*/
global.window = global;
var mem = {};
global.localStorage = {
  getItem: function (k) { return mem[k] == null ? null : mem[k]; },
  setItem: function (k, v) { mem[k] = String(v); },
  removeItem: function (k) { delete mem[k]; },
};
require('./js/core.js');
require('./js/questions.js');
require('./js/speech.js');
var fs = require('fs');
var data = JSON.parse(fs.readFileSync('./workbook.json', 'utf-8'));
var pass = 0, fail = 0;
function ok(cond, name, extra) {
  if (cond) { pass++; console.log('PASS ' + name); }
  else { fail++; console.log('FAIL ' + name + (extra ? ' :: ' + extra : '')); }
}
function typesOf(qs) { var o = {}; qs.forEach(function (q) { o[q.type] = 1; }); return Object.keys(o); }

// 1. 新题型可生成，且结构合法
['soundDiff', 'longRead', 'longListen', 'speakScore'].forEach(function (t) {
  var q = null;
  for (var u = 1; u <= 6 && !q; u++) {
    try { q = Questions.buildMixed(data, [{ type: t, unit: u }])[0]; } catch (e) { }
    if (q && q.type !== t) q = null;
  }
  ok(!!q, '生成新题型 ' + t, q ? '' : '6 个单元均未生成');
  if (!q) return;
  if (q.options) ok(q.options.filter(function (o) { return o.ok; }).length === 1, t + ' 唯一正确答案');
  if (q.subs) ok(q.subs.every(function (s) { return s.options.filter(function (o) { return o.ok; }).length === 1; }), t + ' 每个小题唯一正确答案');
  if (t === 'soundDiff') {
    var pool = {};
    for (var i = 1; i <= q.unit; i++) data.units[i - 1].words.forEach(function (w) { pool[w.en] = 1; });
    ok(q.options.every(function (o) { return pool[o.t]; }), 'soundDiff 干扰项均在已学词库');
  }
  if (t === 'longRead' || t === 'longListen') {
    ok(q.subs.length >= 2 && q.passage && q.passage.length > 100, t + ' 长文与多小题');
    ok(Questions.pointCount([q]) === q.subs.length, t + ' 计分点=小题数');
  }
});

// 2. 语音辨音关
var sound = Questions.soundSet(data);
ok(sound.length === 10, '语音辨音关 10 题', '实际 ' + sound.length);
ok(sound.every(function (q) { return q.type === 'soundDiff' && q.unit >= 1 && q.unit <= 6; }), '辨音关全部为 soundDiff 且带真实单元');

// 3. 写作题
for (var u = 1; u <= 6; u++) {
  var ws = Questions.writingSet(data, u, 3);
  ok(ws.length === 3 && ws.every(function (w) { return w.cn && w.sample && w.keywords.length >= 1; }), 'U' + u + ' 写作题 3 道且带关键词/参考句');
}

// 4. 单元 Boss 扩题与题型覆盖
for (var u2 = 1; u2 <= 6; u2++) {
  var boss = Questions.build(data, u2, 'boss', 20);
  ok(boss.length === 20, 'U' + u2 + ' Boss 20 题');
  ok(typesOf(boss).length >= 6, 'U' + u2 + ' Boss 题型≥6', typesOf(boss).join(','));
  ok(Questions.pointCount(boss) >= 20, 'U' + u2 + ' Boss 计分点≥20');
}

// 5. 原有关卡未回归
ok(Questions.pointCount(Questions.revisionSet(data)) === 30, '总复习为 30 计分点');
ok(Questions.pointCount(Questions.finalSet(data)) === 40, '大Boss 为 40 计分点');
ok(Questions.daily(data, [], {}, 10).length === 10, '今日复习仍为 10 题');

// 6. 记录体系：辨音关全局记录
Core.load();
var r = Core.recordResult(0, 'sound', 8, 10, false, 'sound');
ok(!!Core.state().best['sound:final'] && Core.state().best['sound:final'].score === 8, '辨音关成绩写入 sound:final');
ok(r.gained > 0 && Core.state().xp === r.gained, '辨音关经验真实增加');
var r2 = Core.recordResult(2, 'writing', 2, 3, false, 'unit');
ok(!!Core.state().best['u2:writing'], '写作成绩写入 u2:writing');

// 7. 错题分类与导入导出
ok(Core.cats.indexOf('写作') >= 0, '错题分类含写作');
var exported = JSON.parse(JSON.stringify(Core.state()));
Core.reset();
ok(Core.state().xp === 0, '重置后经验清零');
Core.replaceState(exported);
ok(Core.state().xp === exported.xp && !!Core.state().best['sound:final'], '导入后进度完整恢复');

// 8. 语音相似度评分
ok(Speech.similarity('How are you?', 'how are you') === 100, '识别完全一致得 100 分');
var half = Speech.similarity('I would like some rice and beef', 'i want some rice');
ok(half > 0 && half < 60, '部分识别得分居中', String(half));
ok(Speech.similarity('vegetables', 'pencil') < 40, '完全不匹配得分低');

// 9. 快照保留题组字段
var lg = Questions.buildMixed(data, [{ type: 'longRead', unit: 3 }])[0];
var snap = Questions.snapshot(lg);
ok(!!snap.subs && snap.isGroup === true, '错题快照保留题组结构');
var redo = Questions.fromWrong(data, [{ key: 'k', cat: '阅读', unit: 3, q: 'test', answer: 'A', qdata: snap }], 1);
ok(redo.length === 1 && !!redo[0].subs, '题组错题可重练');

console.log('\nP2 RESULT: ' + pass + ' PASS / ' + fail + ' FAIL');
process.exit(fail ? 1 : 0);
