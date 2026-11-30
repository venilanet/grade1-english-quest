/* 专项验收：历史数据清洗 / 题量 / 录音跟读 / 计数 */
var fs = require('fs');
var pass = 0, fail = 0;
function ok(c, m, x) { if (c) { pass++; console.log('PASS ' + m); } else { fail++; console.log('FAIL ' + m + (x ? ' :: ' + x : '')); } }

global.window = global;
var store = {};
global.localStorage = {
  getItem: function (k) { return Object.prototype.hasOwnProperty.call(store, k) ? store[k] : null; },
  setItem: function (k, v) { store[k] = String(v); },
  removeItem: function (k) { delete store[k]; },
};
global.document = {
  getElementById: function () { return null; },
  createElement: function () { return { style: {}, classList: { add: function () { }, remove: function () { } }, appendChild: function () { }, querySelectorAll: function () { return []; } }; },
  body: { appendChild: function () { } },
};

/* 1. 历史错题快照清洗 */
store['g5english_quest_v1'] = JSON.stringify({ wrongBook: [
  { key: 'x1', cat: '听力', unit: 5, q: 'What does Mum say is good for you?', answer: 'Ice cream', explain: '课本原句：Vegetables are good for you.' },
  { key: 'x2', cat: '选择', unit: 3, q: 'brush（（用刷子）刷净，刷亮）', answer: 'brush', explain: "What's the matter" },
] });
require('./js/core.js');
var s = Core.load();
ok(s.wrongBook[0].answer === 'Vegetables', '旧错题 Ice cream 已纠正为 Vegetables');
ok(!/（（/.test(s.wrongBook[1].q), '历史双括号已清洗');
ok(/What's the matter\?/.test(s.wrongBook[1].explain), '历史缺问号已补齐');

/* 2. U6 计数与索引一致 */
var data = require('./workbook.json');
var c = Core.counts(data.units[5]);
ok(c.words + c.phrases === 40, 'U6 卡片计数去重后为 40', c.words + '+' + c.phrases);

/* 3. 题量与覆盖面 */
require('./js/questions.js');
var rev = Questions.revisionSet(data), fin = Questions.finalSet(data);
ok(Questions.pointCount(rev) === 30, '总复习 30 计分点', Questions.pointCount(rev));
ok(Questions.pointCount(fin) === 40, '大 Boss 40 计分点', Questions.pointCount(fin));
var rt = {}, ft = {}, fu = {};
rev.forEach(function (q) { rt[q.type] = 1; });
fin.forEach(function (q) { ft[q.type] = 1; fu[q.unit] = 1; });
ok(Object.keys(rt).length >= 8, '总复习题型 ≥ 8 种', Object.keys(rt).length);
ok(Object.keys(fu).length === 6, '大 Boss 覆盖全部 6 单元', Object.keys(fu).join(','));

/* 4. 语料标点 */
var wbText = fs.readFileSync('workbook.json', 'utf8');
ok(/"en": "What's the matter\?"/.test(wbText), "课本语料 What's the matter? 带问号");
var qsrc = fs.readFileSync('js/questions.js', 'utf8');
ok(!/answerDisplay: [a-zA-Z.]+\.en \+ '（'/.test(qsrc), '答案展示不再叠加外层括号');
ok(/shown\.join\(' '\) \+ tail/.test(qsrc), '填空题保留句末问号');

/* 5. 录音 / 打分 / 打卡 API */
require('./js/speech.js');
ok(['canRecord', 'startRecord', 'stopRecord', 'scoreDetail'].every(function (k) { return typeof Speech[k] === 'function'; }), '录音与逐词评分 API 齐全');
var sd = Speech.scoreDetail('Hello how are you', 'hello how is you');
ok(sd.words.length === 4 && sd.words[2].ok === false && sd.words[3].ok === true, '错词可逐词定位标红', JSON.stringify(sd.words));
global.UI = { toast: function () { } };
var r = Core.markReading();
ok(r.days >= 1 && Core.state().readCount >= 1, '跟读打卡记录天数与次数');

/* 6. 界面入口 */
var uiSrc = fs.readFileSync('js/ui.js', 'utf8');
ok(/id="word-rec"/.test(uiSrc), '单词页有录音跟读按钮');
ok(/id="sent-rec"/.test(uiSrc), '句型页有录音跟读按钮');
ok(/k: 'reading'/.test(uiSrc), '单元页有跟读打卡入口');
var qzSrc = fs.readFileSync('js/quiz.js', 'utf8');
ok(/id="rec-btn"/.test(qzSrc), '跟读题有录音按钮');
ok(/speak-detail/.test(qzSrc), '跟读题有错词标红区');
var pgSrc = fs.readFileSync('js/pages.js', 'utf8');
ok(/跟读打卡天数/.test(pgSrc), '成长页显示跟读打卡');

console.log('\nP3 RESULT: ' + pass + ' PASS / ' + fail + ' FAIL');
process.exit(fail ? 1 : 0);
