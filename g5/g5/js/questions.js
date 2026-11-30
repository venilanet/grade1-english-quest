/* questions.js — 10 类题型、三档难度、干扰项仅取本单元及之前单元 */
(function (global) {
  'use strict';

  var TYPES = {
    listenWord: '听音选词', listenPic: '听音选义', spellListen: '听音拼写',
    spellCn: '看中文拼写', matchPhrase: '短语搭配', orderSentence: '句子排序',
    fillBlank: '选词填空', listenComp: '听力理解', readComp: '阅读理解',
    sentenceXform: '句型转换', followRead: '跟读练习',
    soundDiff: '语音辨音', longRead: '长阅读', longListen: '长听力',
    speakScore: '真跟读评分', writing: '写作练习',
  };
  // 错题分类在 core.js 中唯一定义，这里只引用
  var CATS = (global.Core && global.Core.cats) || ['全部', '听音选词', '拼写', '选择', '排序', '听力', '阅读', '语法', '口语'];
  var CAT_OF = {
    listenWord: '听音选词', listenPic: '听音选词',
    spellListen: '拼写', spellCn: '拼写',
    matchPhrase: '选择', fillBlank: '选择', sentenceXform: '选择',
    orderSentence: '排序', listenComp: '听力', readComp: '阅读',
    followRead: '口语', soundDiff: '听音选词', longRead: '阅读', longListen: '听力',
    speakScore: '口语', writing: '写作',
  };

  function shuffle(a) {
    a = a.slice();
    for (var i = a.length - 1; i > 0; i--) {
      var j = Math.floor(Math.random() * (i + 1)); var t = a[i]; a[i] = a[j]; a[j] = t;
    }
    return a;
  }
  function pick(a, n) { return shuffle(a).slice(0, n); }
  function sample(a) { return a[Math.floor(Math.random() * a.length)]; }

  function allWordsUpTo(data, unit) {
    var out = [];
    for (var i = 1; i <= unit; i++) {
      (data.units[i - 1].words || []).forEach(function (w) { out.push(w); });
    }
    return out;
  }
  function allPhrasesUpTo(data, unit) {
    var out = [];
    for (var i = 1; i <= unit; i++) {
      (data.units[i - 1].phrases || []).forEach(function (p) { out.push(Object.assign({ unit: i }, p)); });
    }
    return out;
  }

  function distractorWords(pool, correctEn, n, keyFn) {
    keyFn = keyFn || function (w) { return w.en; };
    var cand = pool.filter(function (w) { return keyFn(w) !== correctEn; });
    return pick(cand, n);
  }

  /* 每类题生成函数返回统一结构：
     {type, typeName, cat, prompt, hint, audio, options:[{t,ok}], answer:index,
      explain, spell:{target,slots,letters}, order:{tokens,answer}, segment} */
  var GEN = {};

  GEN.listenWord = function (ctx) {
    var w = ctx.forcedWord || sample(ctx.unitData.words);
    var pool = allWordsUpTo(ctx.data, ctx.unit);
    var ds = distractorWords(pool, w.en, 3);
    var opts = shuffle([{ t: w.en, ok: true }].concat(ds.map(function (d) { return { t: d.en, ok: false }; })));
    return {
      type: 'listenWord', typeName: TYPES.listenWord, cat: CAT_OF.listenWord,
      prompt: '听一听，选出你听到的单词', hint: '点绿色按钮可以再听一遍',
      audio: w.en, options: opts, answer: opts.findIndex(function (o) { return o.ok; }),
      answerDisplay: w.en + '：' + w.cn + '）',
      explain: w.en + ' = ' + w.cn, key: 'listenWord:' + w.en,
    };
  };

  GEN.listenPic = function (ctx) {
    var w = ctx.forcedWord || sample(ctx.unitData.words.filter(function (x) { return x.cn; }));
    var pool = allWordsUpTo(ctx.data, ctx.unit);
    var ds = distractorWords(pool, w.en, 3);
    var opts = shuffle([{ t: w.cn, ok: true }].concat(ds.map(function (d) { return { t: d.cn, ok: false }; })));
    return {
      type: 'listenPic', typeName: TYPES.listenPic, cat: CAT_OF.listenPic,
      prompt: '听一听，选出正确的中文意思', hint: '注意听清单词的第一个音',
      audio: w.en, options: opts, answer: opts.findIndex(function (o) { return o.ok; }),
      answerDisplay: w.en + '：' + w.cn + '）',
      explain: w.en + ' = ' + w.cn, key: 'listenPic:' + w.en,
    };
  };

  function spellingQ(ctx, w, mode) {
    var letters = w.en.replace(/[^a-zA-Z\-]/g, '').split('');
    return {
      type: mode, typeName: mode === 'spellListen' ? TYPES.spellListen : TYPES.spellCn,
      cat: CAT_OF[mode],
      prompt: mode === 'spellListen' ? '听一听，点击字母拼出单词' : '看中文，点击字母拼出英文',
      hint: '可点“首字母提示”或“重新听”',
      audio: mode === 'spellListen' ? w.en : null,
      spell: { target: w.en.replace(/[^a-zA-Z\-]/g, ''), cn: w.cn, letters: shuffle(letters) },
      explain: w.en + ' = ' + w.cn, key: mode + ':' + w.en,
    };
  }

  GEN.spellListen = function (ctx) {
    var pool = ctx.unitData.words.filter(function (w) { return w.writing && w.en.replace(/[^a-zA-Z]/g, '').length >= 3; });
    if (!pool.length) pool = ctx.unitData.words.filter(function (w) { return w.en.replace(/[^a-zA-Z]/g, '').length >= 3; });
    return spellingQ(ctx, ctx.forcedWord || sample(pool), 'spellListen');
  };

  GEN.spellCn = function (ctx) {
    var pool = ctx.unitData.words.filter(function (w) { return w.writing && w.en.replace(/[^a-zA-Z]/g, '').length >= 3; });
    if (!pool.length) pool = ctx.unitData.words.filter(function (w) { return w.en.replace(/[^a-zA-Z]/g, '').length >= 3; });
    return spellingQ(ctx, ctx.forcedWord || sample(pool), 'spellCn');
  };

  GEN.matchPhrase = function (ctx) {
    var p = sample(ctx.unitData.phrases);
    var pool = allPhrasesUpTo(ctx.data, ctx.unit);
    var ds = pool.filter(function (d) { return d.en !== p.en && d.cn !== p.cn; });
    var seenCn = { }; seenCn[p.cn] = 1;
    var uniq = [];
    ds.forEach(function (d) { if (!seenCn[d.cn]) { seenCn[d.cn] = 1; uniq.push(d); } });
    var opts = shuffle([{ t: p.cn, ok: true }].concat(pick(uniq, 3).map(function (d) { return { t: d.cn, ok: false }; })));
    return {
      type: 'matchPhrase', typeName: TYPES.matchPhrase, cat: CAT_OF.matchPhrase,
      prompt: '为短语选择正确意思', hint: p.en,
      options: opts, answer: opts.findIndex(function (o) { return o.ok; }),
      answerDisplay: p.en + '：' + p.cn + '）',
      explain: p.en + ' = ' + p.cn, key: 'matchPhrase:' + p.en,
    };
  };

  GEN.orderSentence = function (ctx) {
    var s = sample(ctx.unitData.sentences.filter(function (x) { return x.en.split(/\s+/).length >= 4; }));
    var tokens = s.en.replace(/[.?!]$/, '').split(/\s+/);
    var shown = shuffle(tokens);
    // 常见同义语序也判对，避免 beef and rice / rice and beef 这类合理答案被误判
    var alts = [];
    if (/^I'd like\s/.test(s.en)) alts.push(s.en.replace(/[.?!]$/, '').replace(/^(I'd like)\s+(.+)$/, '$1 $2'));
    var m = s.en.match(/^(I'd like)\s+(\w+)\s+and\s+(\w+)[.?!]?$/);
    if (m) alts.push("I'd like " + m[3] + ' and ' + m[2]);
    return {
      type: 'orderSentence', typeName: TYPES.orderSentence, cat: CAT_OF.orderSentence,
      prompt: '把打乱的单词排成正确的句子', hint: '点单词依次放入，点已放入的可以撤回',
      order: { tokens: shown, answer: s.en.replace(/[.?!]$/, ''), alts: alts.filter(function (a, i, arr) { return arr.indexOf(a) === i; }) },
      explain: s.en + ' = ' + s.cn, key: 'orderSentence:' + s.en,
    };
  };

  GEN.fillBlank = function (ctx) {
    var s = sample(ctx.unitData.sentences.filter(function (x) { return x.en.split(/\s+/).length >= 4; }));
    var tail = /[.?!]$/.test(s.en) ? s.en.charAt(s.en.length - 1) : '';
    var toks = (tail ? s.en.slice(0, -1) : s.en).split(/\s+/);
    var idx = Math.floor(Math.random() * toks.length);
    var ans = toks[idx];
    var pool = allWordsUpTo(ctx.data, ctx.unit).map(function (w) { return w.en; });
    var ds = pick(pool.filter(function (w) { return w.toLowerCase() !== ans.toLowerCase().replace(/[^a-zA-Z]/g, ''); }), 3);
    var shown = toks.slice(); shown[idx] = '____';
    var opts = shuffle([{ t: ans, ok: true }].concat(ds.map(function (d) { return { t: d, ok: false }; })));
    return {
      type: 'fillBlank', typeName: TYPES.fillBlank, cat: CAT_OF.fillBlank,
      prompt: '选择合适的单词补全句子', hint: shown.join(' ') + tail,
      options: opts, answer: opts.findIndex(function (o) { return o.ok; }),
      explain: s.en + ' = ' + s.cn, key: 'fillBlank:' + s.en + ':' + idx,
      audio: s.en,
    };
  };

  function readingQ(ctx, type) {
    var ds = ctx.unitData.discourses.filter(function (d) { return d.questions && d.questions.length; });
    var d = sample(ds);
    var q = sample(d.questions);
    var opts = q.options.map(function (t, i) { return { t: t, ok: i === q.answer }; });
    return {
      type: type, typeName: TYPES[type], cat: CAT_OF[type],
      prompt: q.q, hint: '根据语篇内容选择',
      passage: d.title + '\n' + d.lines.map(function (l) { return (l.speaker ? l.speaker + ': ' : '') + l.en; }).join('\n'),
      options: opts, answer: q.answer, explain: q.explain,
      key: type + ':' + q.q, segment: d,
    };
  }
  GEN.readComp = function (ctx) { return readingQ(ctx, 'readComp'); };
  GEN.listenComp = function (ctx) {
    var q = readingQ(ctx, 'listenComp');
    q.cat = CAT_OF.listenComp; q.audio = q.segment.lines.map(function (l) {
      return (l.speaker ? l.speaker + '. ' : '') + l.en;
    }).join(' ');
    q.hint = '先听语篇，再作答（可点重听）';
    return q;
  };

  GEN.sentenceXform = function (ctx) {
    var s = sample(ctx.unitData.sentences.filter(function (x) { return /^(Can|Does|Is|Are|Would|What|Where|How)/i.test(x.en); }));
    if (!s) s = sample(ctx.unitData.sentences);
    var en = s.en;
    // 干扰项必须是有文字的同单元问句/答句，不足时从已学单元补足
    var pool = [];
    for (var i = 1; i <= ctx.unit; i++) {
      ctx.data.units[i - 1].sentences.forEach(function (x) {
        if (x.en && x.en !== en && pool.indexOf(x.en) < 0) pool.push(x.en);
      });
    }
    var opts = shuffle([{ t: en, ok: true }].concat(
      pick(pool.filter(function (t) { return t !== en; }), 3).map(function (t) { return { t: t, ok: false }; })));
    return {
      type: 'sentenceXform', typeName: TYPES.sentenceXform, cat: CAT_OF.sentenceXform,
      prompt: '选出与中文对应的正确问句/答句', hint: s.cn,
      options: opts, answer: opts.findIndex(function (o) { return o.ok; }),
      answerDisplay: en + '：' + s.cn + '）',
      explain: en + ' = ' + s.cn, key: 'sentenceXform:' + en,
      audio: en,
    };
  };

  GEN.followRead = function (ctx) {
    var s = sample(ctx.unitData.sentences);
    return {
      type: 'followRead', typeName: TYPES.followRead, cat: CAT_OF.followRead,
      prompt: '听一听，大声跟读这句话', hint: '只播放，不做语音评分',
      audio: s.en, passage: s.en + '\n' + s.cn,
      explain: '多读几遍会更流利', key: 'followRead:' + s.en,
      noScore: true,
    };
  };

  /* 语音辨音：干扰项只取本单元及之前单元里拼写/发音相近的词，不引入课本外词 */
  function editDistance(a, b) {
    var m = a.length, n = b.length, d = [];
    for (var i = 0; i <= m; i++) d[i] = [i];
    for (var j = 0; j <= n; j++) d[0][j] = j;
    for (var i2 = 1; i2 <= m; i2++) for (var j2 = 1; j2 <= n; j2++) {
      d[i2][j2] = Math.min(d[i2 - 1][j2] + 1, d[i2][j2 - 1] + 1,
        d[i2 - 1][j2 - 1] + (a.charAt(i2 - 1) === b.charAt(j2 - 1) ? 0 : 1));
    }
    return d[m][n];
  }
  GEN.soundDiff = function (ctx) {
    var all = allWordsUpTo(ctx.data, ctx.unit).filter(function (w) { return /^[a-zA-Z]+$/.test(w.en); });
    var local = (ctx.unitData.words || []).filter(function (w) { return /^[a-zA-Z]+$/.test(w.en); });
    var w = ctx.forcedWord || sample(local.length ? local : all);
    var similar = all.filter(function (x) {
      if (x.en.toLowerCase() === w.en.toLowerCase()) return false;
      var d = editDistance(x.en.toLowerCase(), w.en.toLowerCase());
      var sameFirst = x.en.charAt(0).toLowerCase() === w.en.charAt(0).toLowerCase();
      return d <= 2 || sameFirst;
    });
    var ds = pick(similar, 3);
    if (ds.length < 3) {
      var extra = all.filter(function (x) {
        return x.en.toLowerCase() !== w.en.toLowerCase() && ds.every(function (d) { return d.en !== x.en; });
      });
      ds = ds.concat(pick(extra, 3 - ds.length));
    }
    var opts = shuffle([{ t: w.en, ok: true }].concat(ds.map(function (d) { return { t: d.en, ok: false }; })));
    return {
      type: 'soundDiff', typeName: TYPES.soundDiff, cat: CAT_OF.soundDiff,
      prompt: '听一听，选出你听到的单词', hint: '注意听清每个音，别只看首字母',
      audio: w.en, options: opts, answer: opts.findIndex(function (o) { return o.ok; }),
      answerDisplay: w.en + '：' + w.cn + '）',
      explain: w.en + ' = ' + w.cn, key: 'soundDiff:' + w.en,
    };
  };

  /* 长语篇题组：同单元 2-3 篇课本语篇拼接，每题组含 2-3 个小题，共享同一篇长文 */
  function longGroup(ctx, type) {
    var ds = (ctx.unitData.discourses || []).filter(function (d) { return d.questions && d.questions.length; });
    if (!ds.length) return GEN.readComp(ctx);
    var chosen = pick(ds, Math.min(3, ds.length));
    var passage = chosen.map(function (d, i) {
      return (i + 1) + '. ' + d.title + '\n' + d.lines.map(function (l) {
        return (l.speaker ? l.speaker + ': ' : '') + l.en;
      }).join('\n');
    }).join('\n\n');
    var audio = chosen.map(function (d) {
      return d.lines.map(function (l) { return (l.speaker ? l.speaker + '. ' : '') + l.en; }).join(' ');
    }).join(' ');
    var subs = chosen.map(function (d) {
      var q = sample(d.questions);
      return {
        prompt: '【' + d.title + '】' + q.q,
        options: q.options.map(function (t, k) { return { t: t, ok: k === q.answer }; }),
        answer: q.answer, explain: q.explain || ('答案依据：' + d.title),
      };
    });
    return {
      type: type, typeName: TYPES[type], cat: CAT_OF[type],
      prompt: type === 'longListen' ? '听一段较长的语篇，回答下面的问题' : '读一段较长的语篇，回答下面的问题',
      hint: type === 'longListen' ? '可以点播放键重听，全部答完后可查看原文' : '语篇较长，可以上下滚动查看',
      passage: passage, audio: type === 'longListen' ? audio : null,
      subs: subs, isGroup: true, revealAfter: type === 'longListen',
      explain: '语篇来自课本 ' + ctx.unitData.pages,
      key: type + ':' + chosen.map(function (d) { return d.title; }).join('|'),
    };
  }
  GEN.longRead = function (ctx) { return longGroup(ctx, 'longRead'); };
  GEN.longListen = function (ctx) { return longGroup(ctx, 'longListen'); };

  GEN.speakScore = function (ctx) {
    var s = sample(ctx.unitData.sentences);
    return {
      type: 'speakScore', typeName: TYPES.speakScore, cat: CAT_OF.speakScore,
      prompt: '先听一听，再点麦克风大声跟读这句话', hint: '设备支持时会识别你的读音并给参考分；不支持时可自评',
      audio: s.en, passage: s.en + '\n' + s.cn, speak: { target: s.en },
      explain: '课本原句：' + s.en, key: 'speakScore:' + s.en,
    };
  };

  var BY_LEVEL = {
    basic: ['listenWord', 'listenPic', 'matchPhrase', 'fillBlank', 'followRead'],
    mid: ['spellListen', 'spellCn', 'matchPhrase', 'orderSentence', 'fillBlank', 'sentenceXform', 'soundDiff'],
    challenge: ['listenComp', 'readComp', 'orderSentence', 'sentenceXform', 'spellCn', 'fillBlank',
                'soundDiff', 'longRead', 'longListen'],
    boss: ['listenWord', 'listenPic', 'spellListen', 'spellCn', 'matchPhrase', 'orderSentence',
           'fillBlank', 'listenComp', 'readComp', 'sentenceXform', 'followRead',
           'soundDiff', 'soundDiff', 'longRead'],
  };

  /* 生成后统一打上来源单元，错题本据此记录真实 unitId */
  function tag(q, unit, group) {
    q.unit = unit;
    if (group) q.group = group;
    return q;
  }

  function build(data, unit, level, count) {
    var ud = data.units[unit - 1];
    var ctx = { data: data, unit: unit, unitData: ud };
    var types = BY_LEVEL[level] || BY_LEVEL.basic;
    count = count || (level === 'boss' ? 20 : 10);
    var out = [], seen = {};
    var i = 0;
    while (out.length < count && i < count * 12) {
      var t = types[i % types.length];
      var q = tag(GEN[t](ctx), unit);
      i++;
      if (seen[q.key]) continue;
      seen[q.key] = 1;
      if (level === 'challenge' && q.type === 'listenWord' && out.length % 3 !== 2) continue;
      out.push(q);
    }
    return shuffle(out);
  }

  /* 按指定题型配比跨单元抽题；spec = [{type, unit, group}, ...] */
  function buildMixed(data, spec) {
    var out = [], seen = {};
    spec.forEach(function (s) {
      var unit = s.unit || 1;
      var ud = data.units[unit - 1];
      var ctx = { data: data, unit: unit, unitData: ud };
      var guard = 0;
      while (!s._done && guard < 30) {
        guard++;
        var q = tag(GEN[s.type](ctx), unit, s.group);
        if (seen[q.key] && guard < 20) continue;
        seen[q.key] = 1;
        out.push(q);
        s._done = true;
      }
      delete s._done;
    });
    return shuffle(out);
  }

  /* 把题组按"计分点"精确裁剪/补足到目标题数（长阅读一组含 2-3 小题） */
  function fitToPoints(data, qs, target) {
    var guard = 0;
    var fillTypes = ['listenWord', 'spellCn', 'matchPhrase', 'fillBlank', 'orderSentence', 'sentenceXform', 'readComp'];
    while (pointCount(qs) < target && guard++ < 300) {
      var unit = (guard % 6) + 1;
      var t = fillTypes[guard % fillTypes.length];
      var q = tag(GEN[t]({ data: data, unit: unit, unitData: data.units[unit - 1] }), unit, '综合');
      if (q.subs) continue;
      var key = 'fit:' + q.key;
      if (qs.some(function (x) { return x.key === key; })) continue;
      q.key = key; qs.push(q);
    }
    guard = 0;
    while (pointCount(qs) > target && guard++ < 300) {
      var i = -1;
      for (var j = qs.length - 1; j >= 0; j--) { if (!qs[j].subs) { i = j; break; } }
      if (i < 0) break;
      qs.splice(i, 1);
    }
    return shuffle(qs);
  }

  var GROUP_OF = {
    listenWord: '听力', listenPic: '听力', listenComp: '听力', longListen: '听力', soundDiff: '辨音',
    spellListen: '拼写', spellCn: '拼写',
    matchPhrase: '词汇', fillBlank: '句型', sentenceXform: '句型', orderSentence: '排序',
    readComp: '阅读', longRead: '阅读', speakScore: '口语', followRead: '口语',
  };

  /* 单元总复习：30 计分点，覆盖听/拼/选/排序/句型/阅读/辨音/跟读，跨 6 单元 */
  function revisionSet(data) {
    var spec = [];
    var mix = [
      'listenWord', 'listenPic', 'listenComp', 'soundDiff', 'listenWord', 'listenPic',
      'longListen',
      'spellListen', 'spellCn', 'spellCn', 'spellListen', 'spellCn',
      'matchPhrase', 'fillBlank', 'fillBlank', 'matchPhrase',
      'orderSentence', 'orderSentence', 'orderSentence', 'orderSentence',
      'sentenceXform', 'sentenceXform', 'sentenceXform',
      'readComp', 'readComp', 'readComp', 'longRead', 'speakScore'
    ];
    mix.forEach(function (t, i) { spec.push({ type: t, unit: (i % 6) + 1, group: GROUP_OF[t] || '综合' }); });
    return fitToPoints(data, buildMixed(data, spec), 30);
  }

  /* 全册大Boss：40 计分点，四组覆盖听力/词汇句型/阅读语法/口语，跨 6 单元 */
  function finalSet(data) {
    var spec = [];
    var groups = [
      ['listenWord', 'listenPic', 'listenComp', 'soundDiff', 'listenWord', 'listenPic', 'listenComp', 'longListen', 'listenWord', 'soundDiff'],
      ['spellListen', 'spellCn', 'matchPhrase', 'spellListen', 'spellCn', 'fillBlank', 'matchPhrase', 'spellCn', 'spellListen', 'fillBlank'],
      ['orderSentence', 'sentenceXform', 'readComp', 'orderSentence', 'sentenceXform', 'readComp', 'longRead', 'orderSentence', 'sentenceXform', 'readComp'],
      ['readComp', 'speakScore', 'listenComp', 'orderSentence', 'readComp', 'fillBlank', 'soundDiff', 'speakScore', 'matchPhrase', 'listenPic']
    ];
    groups.forEach(function (g, gi) {
      g.forEach(function (t, i) { spec.push({ type: t, unit: ((gi * 10 + i) % 6) + 1, group: GROUP_OF[t] || '综合' }); });
    });
    return fitToPoints(data, buildMixed(data, spec), 40);
  }

  function snapshot(q) {
    return {
      type: q.type, typeName: q.typeName, cat: q.cat, prompt: q.prompt, hint: q.hint,
      audio: q.audio, options: q.options, answer: q.answer, explain: q.explain,
      spell: q.spell, order: q.order, passage: q.passage, answerDisplay: q.answerDisplay,
      noScore: q.noScore, subs: q.subs, isGroup: q.isGroup, revealAfter: q.revealAfter,
      speak: q.speak, group: q.group,
    };
  }

  /* 语音辨音关：10 题，覆盖 6 单元，全部为相近音辨别 */
  function soundSet(data) {
    var spec = [];
    for (var i = 0; i < 10; i++) spec.push({ type: 'soundDiff', unit: (i % 6) + 1, group: '辨音' });
    return buildMixed(data, spec);
  }

  /* 写作题：从课本核心句型生成"看中文写英文"任务，附关键词与课本原句 */
  function writingSet(data, unit, count) {
    var ud = data.units[unit - 1];
    var ss = (ud.sentences || []).filter(function (s) { return s.en && s.cn && s.en.split(/\s+/).length >= 3; });
    if (ss.length < 3) ss = (ud.sentences || []).slice();
    return pick(ss, Math.min(count || 3, ss.length)).map(function (s, i) {
      var words = s.en.replace(/[.?!]$/, '').split(/\s+/).filter(function (w) { return w.length > 2; });
      return {
        no: i + 1, cn: s.cn,
        keywords: pick(words, Math.min(3, words.length)),
        sample: s.en, unit: unit,
      };
    });
  }

  /* 计分点：普通题 1 分，题组按小题数计分 */
  function pointCount(qs) {
    return (qs || []).reduce(function (n, q) { return n + (q.subs ? q.subs.length : 1); }, 0);
  }

  function fromWrong(data, wrongItems, count) {
    var out = [];
    wrongItems.slice(0, count || 10).forEach(function (w) {
      var q = null;
      if (w.qdata) {
        q = Object.assign({}, w.qdata);
      } else {
        var unit = w.unit || 1;
        var ud = data.units[unit - 1] || data.units[0];
        var ctx = { data: data, unit: unit, unitData: ud };
        if ((w.cat === '拼写' || w.cat === '单词拼写') && w.answer) {
          var target = String(w.answer).replace(/[^a-zA-Z\-]/g, '');
          q = { type: 'spellCn', typeName: TYPES.spellCn, cat: '拼写',
            prompt: '看中文，重新拼出这个单词', hint: w.q,
            spell: { target: target, cn: w.q, letters: shuffle(target.split('')) },
            explain: w.answer + ' = ' + w.q, answerDisplay: w.answer };
        } else if (w.cat === '选择' || w.cat === '短语句型') {
          var opts = shuffle([{ t: w.answer, ok: true }].concat(
            pick(allPhrasesUpTo(data, unit).filter(function (p) { return p.cn !== w.answer; }), 3)
              .map(function (p) { return { t: p.cn, ok: false }; })));
          q = { type: 'matchPhrase', typeName: TYPES.matchPhrase, cat: '选择',
            prompt: '重新选择正确意思', hint: w.q, options: opts,
            answer: opts.findIndex(function (o) { return o.ok; }),
            answerDisplay: w.q + '：' + w.answer + '）', explain: w.q + ' = ' + w.answer };
        } else {
          q = readingQ(ctx, 'readComp');
        }
      }
      q.key = 'redo:' + w.key; q.wrongKey = w.key;
      if (q.options && (q.answer < 0 || q.answer >= q.options.length)) q.answer = 0;
      out.push(q);
    });
    return out;
  }

  /* 今日复习：已有错题 + 未掌握词；题数如实返回实际生成数量 */
  function daily(data, wrongItems, known, count) {
    count = count || 10;
    var out = [], seen = {};
    var redoN = Math.min(wrongItems.length, Math.ceil(count / 2));
    fromWrong(data, wrongItems, redoN).forEach(function (q) {
      if (!seen[q.key]) { seen[q.key] = 1; out.push(q); }
    });
    var candidates = [];
    for (var u = 1; u <= 6; u++) {
      (data.units[u - 1].words || []).forEach(function (w) {
        if (!known['u' + u + ':' + w.en]) candidates.push({ unit: u, word: w });
      });
    }
    if (!candidates.length) {
      for (var u2 = 1; u2 <= 6; u2++) {
        (data.units[u2 - 1].words || []).forEach(function (w) { candidates.push({ unit: u2, word: w }); });
      }
    }
    candidates = shuffle(candidates);
    var i = 0, guard = 0;
    while (out.length < count && guard < count * 10 && candidates.length) {
      var c = candidates[i % candidates.length]; i++; guard++;
      var ctx = { data: data, unit: c.unit, unitData: data.units[c.unit - 1], forcedWord: c.word };
      var q = (i % 2) ? GEN.listenWord(ctx) : GEN.spellCn(ctx);
      if (!seen[q.key]) { seen[q.key] = 1; out.push(q); }
    }
    return out;
  }

  global.Questions = {
    build: build, fromWrong: fromWrong, daily: daily, snapshot: snapshot,
    revisionSet: revisionSet, finalSet: finalSet, buildMixed: buildMixed,
    soundSet: soundSet, writingSet: writingSet, pointCount: pointCount,
    TYPES: TYPES, CATS: CATS, CAT_OF: CAT_OF, shuffle: shuffle,
  };
})(window);
