/* speech.js — 语音合成、iOS 音频解锁、音效 */
(function (global) {
  'use strict';
  var unlocked = false, ctx = null, mutedWarned = false, voices = [];

  function unlock() {
    if (unlocked) return;
    try {
      var AC = global.AudioContext || global.webkitAudioContext;
      if (AC) {
        ctx = new AC();
        var b = ctx.createBuffer(1, 1, 22050), src = ctx.createBufferSource();
        src.buffer = b; src.connect(ctx.destination); src.start(0);
        if (ctx.state === 'suspended') ctx.resume();
      }
    } catch (e) { }
    // iOS 需要一次真实用户点击触发的空 utterance
    try {
      if (global.speechSynthesis) {
        var u = new SpeechSynthesisUtterance(' ');
        u.volume = 0; global.speechSynthesis.speak(u);
      }
    } catch (e) { }
    unlocked = true;
    setTimeout(loadVoices, 200);
  }

  function loadVoices() {
    try { voices = global.speechSynthesis.getVoices() || []; } catch (e) { voices = []; }
  }
  if (global.speechSynthesis) {
    loadVoices();
    global.speechSynthesis.onvoiceschanged = loadVoices;
  }

  function pickVoice() {
    var pref = (global.Core && Core.state().settings.voice) || 'auto';
    if (pref !== 'auto') {
      var v = voices.filter(function (x) { return x.name === pref; })[0];
      if (v) return v;
    }
    var prefer = [
      /Samantha/i, /Karen/i, /Daniel/i, /Google US English/i,
      /Microsoft Aria/i, /Microsoft Zira/i, /en-US/i, /en_GB/i, /en-/i,
    ];
    for (var i = 0; i < prefer.length; i++) {
      var m = voices.filter(function (v) { return prefer[i].test(v.name) || prefer[i].test(v.lang); })[0];
      if (m) return m;
    }
    return null;
  }

  function speak(text, opts) {
    opts = opts || {};
    if (!global.speechSynthesis) { if (global.Toast) global.Toast('此设备暂不支持语音朗读'); return; }
    if (!unlocked) unlock();
    try { global.speechSynthesis.cancel(); } catch (e) { }
    var u = new SpeechSynthesisUtterance(String(text || ''));
    u.lang = 'en-US';
    var rate = (global.Core ? Core.state().settings.rate : 0.85);
    u.rate = opts.rate || rate;
    u.pitch = opts.pitch || 1;
    var v = pickVoice(); if (v) { u.voice = v; u.lang = v.lang; }
    if (opts.onend) u.onend = opts.onend;
    global.speechSynthesis.speak(u);
    return u;
  }

  function stop() { try { global.speechSynthesis.cancel(); } catch (e) { } }

  function tone(freq, dur, type, vol) {
    if (global.Core && !Core.state().settings.sfx) return;
    if (!ctx) {
      if (!unlocked) return;
    }
    try {
      if (!ctx) {
        var AC = global.AudioContext || global.webkitAudioContext;
        if (!AC) return; ctx = new AC();
      }
      if (ctx.state === 'suspended') ctx.resume();
      var o = ctx.createOscillator(), g = ctx.createGain();
      o.type = type || 'sine'; o.frequency.value = freq;
      g.gain.setValueAtTime(vol || 0.06, ctx.currentTime);
      g.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + (dur || 0.12));
      o.connect(g); g.connect(ctx.destination);
      o.start(); o.stop(ctx.currentTime + (dur || 0.12));
    } catch (e) { }
  }

  function correct() { tone(660, .1, 'sine'); setTimeout(function () { tone(880, .16, 'sine'); }, 95); }
  function wrong() { tone(240, .16, 'triangle', .045); }
  function badge() {
    [523, 659, 784, 1046].forEach(function (f, i) {
      setTimeout(function () { tone(f, .2, 'sine', .05); }, i * 110);
    });
  }
  function finish() {
    [523, 659, 784, 1046, 1318].forEach(function (f, i) {
      setTimeout(function () { tone(f, .24, 'sine', .055); }, i * 130);
    });
  }

  /* 真跟读：浏览器语音识别 + 词级相似度评分（不支持时由调用方降级为自评） */
  function normWords(s) {
    return String(s || '').toLowerCase()
      .replace(/\b(i'd)\b/g, 'i would').replace(/\b(i'm)\b/g, 'i am')
      .replace(/\b(i've)\b/g, 'i have').replace(/\b(it's)\b/g, 'it is')
      .replace(/\b(don't)\b/g, 'do not').replace(/\b(can't)\b/g, 'can not')
      .replace(/\b(you're)\b/g, 'you are').replace(/\b(we're)\b/g, 'we are')
      .replace(/\b(they're)\b/g, 'they are').replace(/\b(he's)\b/g, 'he is')
      .replace(/\b(she's)\b/g, 'she is').replace(/\b(let's)\b/g, 'let us')
      .replace(/\b(what's)\b/g, 'what is').replace(/\b(that's)\b/g, 'that is')
      .replace(/[^a-z0-9\s]/g, ' ').replace(/\s+/g, ' ').trim().split(' ').filter(Boolean);
  }
  function similarity(target, said) {
    var a = normWords(target), b = normWords(said);
    if (!a.length) return 0;
    var m = a.length, n = b.length, d = [], i, j;
    for (i = 0; i <= m; i++) { d[i] = []; d[i][0] = 0; }
    for (j = 0; j <= n; j++) d[0][j] = 0;
    for (i = 1; i <= m; i++) for (j = 1; j <= n; j++) {
      d[i][j] = a[i - 1] === b[j - 1] ? d[i - 1][j - 1] + 1 : Math.max(d[i - 1][j], d[i][j - 1]);
    }
    return Math.round(d[m][n] / Math.max(m, n) * 100);
  }
  function recognize(target, cb) {
    var SR = global.SpeechRecognition || global.webkitSpeechRecognition;
    if (!SR) { cb({ supported: false }); return; }
    var r;
    try { r = new SR(); } catch (e) { cb({ supported: false }); return; }
    var done = false;
    function finish(res) { if (done) return; done = true; cb(res); }
    try {
      r.lang = 'en-US'; r.interimResults = false; r.maxAlternatives = 1;
      r.onresult = function (e) {
        var said = (e.results && e.results[0] && e.results[0][0] && e.results[0][0].transcript) || '';
        finish({ supported: true, transcript: said, score: similarity(target, said) });
      };
      r.onerror = function (e) { finish({ supported: true, error: (e && e.error) || 'error', score: 0 }); };
      r.onend = function () { finish({ supported: true, error: 'no-speech', score: 0 }); };
      r.start();
    } catch (e) { finish({ supported: false }); }
  }

  /* 逐词评分：返回每个目标词是否读对，供界面标红错词 */
  function scoreDetail(target, said) {
    var a = normWords(target), b = normWords(said);
    var m = a.length, n = b.length, d = [], i, j;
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
      words: raw.map(function (w, k) {
        return { w: w, ok: !!ok[k] || !/[a-z0-9]/i.test(w) };
      }),
    };
  }

  /* 录音 + 回放：MediaRecorder 保存本地 Blob，不上传、不联网 */
  var rec = null, recChunks = [], recStream = null;
  function canRecord() {
    return !!(global.MediaRecorder && global.navigator && navigator.mediaDevices && navigator.mediaDevices.getUserMedia);
  }
  function startRecord(cb) {
    if (!canRecord()) { cb({ ok: false }); return; }
    try {
      navigator.mediaDevices.getUserMedia({ audio: true }).then(function (stream) {
        try {
          recStream = stream; recChunks = [];
          rec = new MediaRecorder(stream);
          rec.ondataavailable = function (e) { if (e.data && e.data.size) recChunks.push(e.data); };
          rec.start();
          cb({ ok: true });
        } catch (e) { cb({ ok: false }); }
      }).catch(function () { cb({ ok: false }); });
    } catch (e) { cb({ ok: false }); }
  }
  function stopRecord(cb) {
    if (!rec) { cb({ ok: false }); return; }
    try {
      rec.onstop = function () {
        try {
          var blob = new Blob(recChunks, { type: rec.mimeType || recChunks[0].type || 'audio/webm' });
          var url = (global.URL && URL.createObjectURL) ? URL.createObjectURL(blob) : '';
          rec = null;
          if (recStream) { recStream.getTracks().forEach(function (t) { t.stop(); }); recStream = null; }
          cb({ ok: true, url: url, blob: blob });
        } catch (e) { cb({ ok: false }); }
      };
      rec.stop();
    } catch (e) { rec = null; cb({ ok: false }); }
  }

  function checkMute() {
    if (mutedWarned) return;
    // 部分设备无法可靠检测静音，仅在明显低音量时给一次温柔提示
    try {
      if (global.speechSynthesis && voices.length === 0) {
        mutedWarned = true;
        if (global.Toast) global.Toast('若听不到声音，请检查设备音量或静音开关');
      }
    } catch (e) { }
  }

  global.Speech = {
    unlock: unlock, speak: speak, stop: stop, loadVoices: loadVoices,
    getVoices: function () { return voices; },
    correct: correct, wrong: wrong, badge: badge, finish: finish,
    recognize: recognize, similarity: similarity, scoreDetail: scoreDetail,
    canRecord: canRecord, startRecord: startRecord, stopRecord: stopRecord,
    checkMute: checkMute,
  };
})(window);
