/* Звук и вибрация: всё синтезируется в браузере (файлы не нужны).
   Если в config.js указан sound.music (mp3) — вместо встроенной мелодии играет он. */
(function () {
  "use strict";
  var C = window.WEDDING || {}, S = C.sound || {};
  var VOL = S.volume == null ? 0.35 : S.volume;
  var ctx, master, bus, noiseBuf, btn, musicEl = null;
  var on = true, musicOn = false, timers = [], chordI = 0;

  function pref(v) { try { if (v === undefined) return localStorage.getItem("wedding-sound"); localStorage.setItem("wedding-sound", v); } catch (e) {} return null; }
  if (pref() === "off") on = false;

  function init() {
    if (ctx) return true;
    var AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return false;
    ctx = new AC();
    master = ctx.createGain(); master.gain.value = on ? VOL : 0; master.connect(ctx.destination);
    var conv = ctx.createConvolver(); conv.buffer = impulse(2.6, 2.4);
    var wet = ctx.createGain(); wet.gain.value = 0.42; conv.connect(wet); wet.connect(master);
    var dry = ctx.createGain(); dry.connect(master);
    bus = ctx.createGain(); bus.connect(dry); bus.connect(conv);
    var n = ctx.sampleRate * 2; noiseBuf = ctx.createBuffer(1, n, ctx.sampleRate);
    var d = noiseBuf.getChannelData(0); for (var i = 0; i < n; i++) d[i] = Math.random() * 2 - 1;
    window.WSound._ctx = ctx; window.WSound._master = master;
    return true;
  }
  function impulse(sec, decay) {
    var len = ctx.sampleRate * sec, b = ctx.createBuffer(2, len, ctx.sampleRate);
    for (var c = 0; c < 2; c++) { var d = b.getChannelData(c); for (var i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, decay); }
    return b;
  }
  function env(g, t, a, peak, dec) {
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(peak, t + a);
    g.gain.exponentialRampToValueAtTime(0.0001, t + a + dec);
  }

  /* --- эффекты открытия --- */
  function crack(t) {
    var s = ctx.createBufferSource(); s.buffer = noiseBuf;
    var f = ctx.createBiquadFilter(); f.type = "lowpass"; f.frequency.value = 1100;
    var g = ctx.createGain(); env(g, t, 0.003, 0.5, 0.09);
    s.connect(f); f.connect(g); g.connect(bus); s.start(t, Math.random()); s.stop(t + 0.15);
    var o = ctx.createOscillator(), og = ctx.createGain();
    o.frequency.setValueAtTime(170, t); o.frequency.exponentialRampToValueAtTime(55, t + 0.18);
    env(og, t, 0.004, 0.6, 0.2); o.connect(og); og.connect(bus); o.start(t); o.stop(t + 0.3);
  }
  function rustle(t, dur) {
    var s = ctx.createBufferSource(); s.buffer = noiseBuf; s.loop = true;
    var hp = ctx.createBiquadFilter(); hp.type = "highpass"; hp.frequency.value = 1400;
    var bp = ctx.createBiquadFilter(); bp.type = "bandpass"; bp.Q.value = 0.7;
    bp.frequency.setValueAtTime(2200, t); bp.frequency.linearRampToValueAtTime(4600, t + dur);
    var g = ctx.createGain(); g.gain.setValueAtTime(0.0001, t);
    for (var x = 0; x < 14; x++) {            // «шуршание»: серия коротких всплесков
      var tt = t + (x / 14) * dur, p = 0.05 + Math.random() * 0.2;
      g.gain.linearRampToValueAtTime(p, tt + 0.02); g.gain.linearRampToValueAtTime(0.015, tt + 0.05);
    }
    g.gain.linearRampToValueAtTime(0.0001, t + dur + 0.1);
    s.connect(hp); hp.connect(bp); bp.connect(g); g.connect(bus); s.start(t, Math.random()); s.stop(t + dur + 0.2);
  }
  function bell(t, f, peak, dec) {
    [1, 2.01, 3.99].forEach(function (m, i) {
      var o = ctx.createOscillator(), g = ctx.createGain();
      o.type = "sine"; o.frequency.value = f * m;
      env(g, t, 0.008, peak / (i * 2.2 + 1), dec / (i + 1));
      o.connect(g); g.connect(bus); o.start(t); o.stop(t + dec + 0.2);
    });
  }
  function chime(t) { [659.25, 830.61, 987.77, 1318.51].forEach(function (f, i) { bell(t + i * 0.13, f, 0.22, 2.6); }); }

  /* --- фоновая мелодия (генеративная) --- */
  var CHORDS = [[130.81, 196.0, 261.63, 329.63], [110.0, 164.81, 220.0, 261.63], [87.31, 130.81, 174.61, 220.0], [98.0, 146.83, 196.0, 246.94]];
  var PENTA = [523.25, 587.33, 659.25, 783.99, 880.0, 1046.5];
  function pad() {
    if (!musicOn) return;
    var t = ctx.currentTime + 0.05, ch = CHORDS[chordI++ % CHORDS.length];
    ch.forEach(function (f, k) {
      [-4, 4].forEach(function (det) {
        var o = ctx.createOscillator(), lp = ctx.createBiquadFilter(), g = ctx.createGain();
        o.type = "triangle"; o.frequency.value = f; o.detune.value = det + k;
        lp.type = "lowpass"; lp.frequency.value = 800;
        g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(0.05, t + 2.2); g.gain.linearRampToValueAtTime(0.0001, t + 7);
        o.connect(lp); lp.connect(g); g.connect(bus); o.start(t); o.stop(t + 7.2);
      });
    });
    timers.push(setTimeout(pad, 6000));
  }
  function note() {
    if (!musicOn) return;
    bell(ctx.currentTime + 0.05, PENTA[Math.floor(Math.random() * PENTA.length)], 0.07, 3);
    timers.push(setTimeout(note, 1300 + Math.random() * 2200));
  }
  function startMusic() {
    if (musicOn) return; musicOn = true;
    if (S.music) {
      if (!musicEl) { musicEl = new Audio(S.music); musicEl.loop = true; }
      musicEl.volume = Math.min(1, VOL * 1.2);
      var p = musicEl.play(); if (p && p.catch) p.catch(function () {});
    } else { pad(); timers.push(setTimeout(note, 1800)); }
  }
  function stopMusic() {
    musicOn = false; timers.forEach(clearTimeout); timers = [];
    if (musicEl) musicEl.pause();
  }

  /* --- кнопка --- */
  var ICON_ON = '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M4 9.5v5h3.5L12 18.5v-13L7.5 9.5z"/><path d="M15.5 9a4 4 0 0 1 0 6M18 6.5a8 8 0 0 1 0 11"/></svg>';
  var ICON_OFF = '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M4 9.5v5h3.5L12 18.5v-13L7.5 9.5z"/><path d="M16 9.5l5 5M21 9.5l-5 5"/></svg>';
  function makeBtn() {
    if (btn) return;
    btn = document.createElement("button");
    btn.type = "button"; btn.className = "snd"; btn.setAttribute("aria-label", "Включить или выключить звук");
    btn.addEventListener("click", toggle);
    document.body.appendChild(btn); paint();
    requestAnimationFrame(function () { btn.classList.add("show"); });
  }
  function paint() { if (btn) btn.innerHTML = on ? ICON_ON : ICON_OFF; }

  function toggle() {
    on = !on; pref(on ? "on" : "off"); paint();
    if (!init()) return;
    if (ctx.resume) ctx.resume();
    master.gain.cancelScheduledValues(ctx.currentTime);
    master.gain.setTargetAtTime(on ? VOL : 0, ctx.currentTime, 0.15);
    if (on) startMusic(); else stopMusic();
  }

  document.addEventListener("visibilitychange", function () {
    if (!ctx) return;
    if (document.hidden) { if (ctx.suspend) ctx.suspend(); if (musicEl) musicEl.pause(); }
    else if (on) { if (ctx.resume) ctx.resume(); if (musicEl && musicOn) musicEl.play().catch(function () {}); }
  });

  window.WSound = {
    // вызывается по нажатию на конверт (жест пользователя — иначе браузер блокирует звук)
    open: function () {
      if (navigator.vibrate) { try { navigator.vibrate([35, 45, 20, 70, 90, 140]); } catch (e) {} }
      if (!init()) return;
      if (ctx.resume) ctx.resume();
      if (on) {
        var t = ctx.currentTime + 0.05;
        crack(t); rustle(t + 0.18, 0.75); chime(t + 0.95);
        timers.push(setTimeout(function () { if (on) startMusic(); }, 2600));
      }
      setTimeout(makeBtn, 1500);
    }
  };
})();
