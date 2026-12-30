// Test-only observation of the two real playback routes. Keep native promise,
// audio, clock, autoplay and gesture behavior. Never log a data URL.
(() => {
  "use strict";
  if (window.qaLaunch) {
    // Only in the isolated startup run. Do not wait for onPageFinished: large
    // images may still be in flight even after the lesson accepts a real tap.
    const times=window.qaLaunch;
    const mark=name=>{if(times[name]==null)times[name]=Math.round(performance.now());};
    mark("attached");
    function hit(selector) {
      const el=document.querySelector(selector);
      if(!el || el.disabled)return false;
      const r=el.getBoundingClientRect();
      return r.width>0 && r.height>0 && el.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2));
    }
    document.addEventListener("click",ev=>{
      if(ev.isTrusted && ev.target.closest("#trial-round .primary"))mark("tap");
    },true);
    function offline() {
      if(window.StudyOffline?.state()==="ready")mark("offline");
    }
    addEventListener("studyofflinechange",offline);
    offline();
    function frame() {
      if(!times.button && hit("#trial-round .primary"))mark("button");
      if(times.tap && document.querySelector(".graded-phase-teach") && hit("[data-graded=next]"))mark("lesson");
      if(!times.lesson && performance.now()<125000)requestAnimationFrame(frame);
    }
    requestAnimationFrame(frame);
    return;
  }
  if (window.qaPlayback) return;
  const events = [], plays = [], bytes = new WeakMap(), clips = new WeakMap();
  const mark = label => {
    events.push(Math.round(performance.now()) + " " + label);
    if (events.length > 24) events.shift();
  };
  const path = uri => {
    if (!uri) return "";
    if (uri.startsWith("data:audio/")) {
      for (const label of ["사과", "사", "과", "바나나", "포도"]) {
        if (window.youngStarterClips?.[label] === uri || window.youngClips?.[label] === uri) {
          return "young/" + label;
        }
      }
      return "";
    }
    const url = new URL(uri, location.href);
    return url.origin === location.origin && url.pathname.endsWith(".mp3") ? url.pathname : "";
  };
  document.addEventListener("click", event => {
    if (event.isTrusted) mark("tap " + event.target.tagName);
  }, true);

  const play = HTMLMediaElement.prototype.play;
  HTMLMediaElement.prototype.play = function(...args) {
    const row = {element: this, path: path(this.src), buffers: [], requestedAt: performance.now()};
    // Retain the end of the first syllable even if the player is reused for the next.
    this.addEventListener("ended", () => {
      if (this.ended && !this.error && this.currentTime >= this.duration - 0.05 &&
          path(this.currentSrc || this.src) === row.path) {
        row.mediaEnd = {seconds: this.duration, at: performance.now()};
      }
    }, {once: true});
    this.addEventListener("playing", () => { row.everPlayed = true; });
    plays.push(row);
    mark("play " + row.path);
    for (const kind of ["playing", "pause", "waiting", "stalled", "canplay", "error", "ended"]) {
      this.addEventListener(kind, () => mark(kind), {once: true});
    }
    return play.apply(this, args);
  };

  // A slow decoder can legitimately switch the exact MP3 to Web Audio.
  // Trace the response through decoding to that source, not just any sound.
  const getBytes = Response.prototype.arrayBuffer;
  Response.prototype.arrayBuffer = function(...args) {
    const data = getBytes.apply(this, args);
    const row = plays.at(-1);
    if (row?.path && this.ok && path(this.url) === row.path) {
      mark("fetch " + row.path);
      data.then(b => bytes.set(b, row), () => mark("fetch failed"));
    }
    return data;
  };
  if (window.BaseAudioContext && window.AudioBufferSourceNode) {
    const decode = BaseAudioContext.prototype.decodeAudioData;
    BaseAudioContext.prototype.decodeAudioData = function(data, ...args) {
      const row = bytes.get(data);
      const result = decode.call(this, data, ...args);
      if (row) result.then(b => clips.set(b, row), () => mark("decode failed"));
      return result;
    };
    const start = AudioBufferSourceNode.prototype.start;
    AudioBufferSourceNode.prototype.start = function(...args) {
      const row = clips.get(this.buffer);
      if (row) {
        const item = {duration: this.buffer.duration, start: this.context.currentTime};
        row.buffers.push(item);
        mark("buffer start");
        this.addEventListener("ended", () => {
          item.elapsed = this.context.currentTime - item.start;
          item.endedAt = performance.now();
          mark("buffer ended");
        }, {once: true});
      }
      return start.apply(this, args);
    };
  }

  window.qaPlayback = {
    count: () => plays.length,
    result(index, expected) {
      const row = plays[index];
      if (plays.length !== index + 1 || !row?.path || !expected.includes(row.path)) return null;
      const media = row.element;
      if (media.ended && !media.error && !row.buffers.length && media.currentTime >= media.duration - 0.05) {
        return {route: "media", path: row.path, seconds: media.duration,
          rate: media.playbackRate, pitch: media.preservesPitch !== false};
      }
      const [item] = row.buffers;
      if (row.buffers.length === 1 && media.paused && !media.ended &&
          item.elapsed >= item.duration - 0.05) {
        return {route: "buffer", path: row.path, seconds: item.duration};
      }
      return null;
    },
    split(index, left = "young/사", right = "young/과") {
      const first = plays[index], second = plays[index + 1];
      const last = this.result(index + 1, [right]);
      if (first?.path !== left || !last) return null;
      const buffer = first.buffers[0];
      let end = first.mediaEnd;
      if (first.buffers.length) {
        if (end || first.buffers.length !== 1 || !(buffer.elapsed >= buffer.duration - 0.05)) return null;
        end = {seconds: buffer.duration, at: buffer.endedAt};
      }
      if (!end) return null;
      return {first: end.seconds, second: last.seconds, gap: Math.floor(second.requestedAt - end.at)};
    },
    unplayed(index, bufferCount) {
      const row = plays[index];
      return !!row && !row.everPlayed && !row.mediaEnd && row.element.paused &&
        row.element.currentTime === 0 && row.buffers.length === bufferCount;
    },
    trace() {
      const m = plays.at(-1)?.element;
      return {events, requests: plays.length, ready: m?.readyState, network: m?.networkState,
        error: m?.error?.code, paused: m?.paused, at: m?.currentTime, visibility: document.visibilityState};
    }
  };
})();
