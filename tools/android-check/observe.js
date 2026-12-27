// Test-only observation of the two real playback routes. Keep native promise,
// audio, clock, autoplay and gesture behavior. Only note local MP3 paths.
(() => {
  "use strict";
  if (window.qaPlayback) return;
  const events = [], plays = [], bytes = new WeakMap(), clips = new WeakMap();
  const mark = label => {
    events.push(Math.round(performance.now()) + " " + label);
    if (events.length > 24) events.shift();
  };
  const path = uri => {
    if (!uri) return "";
    const url = new URL(uri, location.href);
    return url.origin === location.origin && url.pathname.endsWith(".mp3") ? url.pathname : "";
  };
  document.addEventListener("click", event => {
    if (event.isTrusted) mark("tap " + event.target.tagName);
  }, true);

  const play = HTMLMediaElement.prototype.play;
  HTMLMediaElement.prototype.play = function(...args) {
    const row = {element: this, path: path(this.src), buffers: []};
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
        return {route: "media", path: row.path, seconds: media.duration};
      }
      const [item] = row.buffers;
      if (row.buffers.length === 1 && media.paused && !media.ended &&
          item.elapsed >= item.duration - 0.05) {
        return {route: "buffer", path: row.path, seconds: item.duration};
      }
      return null;
    },
    trace() {
      const m = plays.at(-1)?.element;
      return {events, requests: plays.length, ready: m?.readyState, network: m?.networkState,
        error: m?.error?.code, paused: m?.paused, at: m?.currentTime, visibility: document.visibilityState};
    }
  };
})();
