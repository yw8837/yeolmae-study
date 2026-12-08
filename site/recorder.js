class MalssiRecorder extends HTMLElement {
  connectedCallback() {
    if (!navigator.mediaDevices?.getUserMedia || !window.MediaRecorder) return;
    this.innerHTML = '<button type="button" class="button secondary">내 답변 녹음</button> <small aria-live="polite">이 문항에서만 다시 들을 수 있어요.</small><audio controls hidden aria-label="내 답변"></audio>';
    this.style.display = "block";
    this.style.marginBlock = "1rem";
    this.button = this.querySelector("button");
    this.player = this.querySelector("audio");
    this.player.style.maxWidth = "100%";
    this.status = this.querySelector("small");
    this.button.onclick = () => this.recorder?.state === "recording" ? this.stop() : this.start();
    this.onHidden = () => { if (document.hidden) this.stop(); };
    document.addEventListener("visibilitychange", this.onHidden);
  }
  showRecording(url) {
    this.url = url;
    this.player.src = url;
    this.player.hidden = false;
    this.button.textContent = "다시 녹음";
    this.status.textContent = "내 답변을 들어 보세요.";
  }
  stop() {
    if (this.recorder?.state === "recording") {
      this.button.disabled = true;
      this.recorder.stop();
    }
    this.stream?.getTracks().forEach(track => track.stop());
    clearTimeout(this.limit);
  }
  async start() {
    this.button.disabled = true;
    this.player.pause();
    window.speechSynthesis?.cancel();
    this.status.textContent = "마이크 연결 중…";
    try {
      const stream = await navigator.mediaDevices.getUserMedia({audio:true});
      if (!this.isConnected || document.hidden) {
        stream.getTracks().forEach(track => track.stop());
        this.status.textContent = "녹음을 다시 시작할 수 있어요.";
        return;
      }
      this.stream = stream;
      const recorder = new MediaRecorder(stream);
      const chunks = [];
      recorder.ondataavailable = event => { if (event.data.size) chunks.push(event.data); };
      recorder.onstop = () => {
        stream.getTracks().forEach(track => track.stop());
        const target = this.isConnected ? this : document.querySelector("malssi-recorder");
        if (!target?.player || target.dataset.question !== this.dataset.question) return;
        if (target.url) URL.revokeObjectURL(target.url);
        target.showRecording(URL.createObjectURL(new Blob(chunks, {type: recorder.mimeType})));
        target.button.disabled = false;
      };
      this.recorder = recorder;
      recorder.start();
      this.button.textContent = "녹음 마치기";
      this.status.textContent = "녹음 중 · 최대 2분";
      this.limit = setTimeout(() => this.stop(), 120000);
    } catch {
      this.stop();
      this.status.textContent = "마이크를 쓸 수 없어요. 소리 내어 답한 뒤 예시와 비교해 보세요.";
    } finally {
      this.button.disabled = false;
    }
  }
  disconnectedCallback() {
    this.stop();
    document.removeEventListener("visibilitychange", this.onHidden);
    if (this.url) {
      const oldUrl = this.url;
      this.url = null;
      queueMicrotask(() => {
        const next = document.querySelector("malssi-recorder");
        if (this.dataset.question && next?.dataset.question === this.dataset.question && next.player) {
          next.showRecording(oldUrl);
        } else {
          URL.revokeObjectURL(oldUrl);
        }
      });
    }
  }
}
if (window.customElements) customElements.define("malssi-recorder", MalssiRecorder);

