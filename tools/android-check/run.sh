#!/usr/bin/env bash
# Only run on a disposable hosted runner. Do not install on a connected phone.
set -euo pipefail
[[ "${GITHUB_ACTIONS:-}" == true && "${RUNNER_ENVIRONMENT:-}" == github-hosted && "$RUNNER_OS" == Linux ]]
src="$GITHUB_WORKSPACE/tools/android-check"
work="$RUNNER_TEMP/study-android"
export ANDROID_AVD_HOME="$work/avd"
mkdir -p "$ANDROID_AVD_HOME" "$work/classes" "$work/dex"
cd "$work"
sdk="${ANDROID_SDK_ROOT:?}"
tools="$sdk/build-tools/35.0.0"
jar="$sdk/platforms/android-35/android.jar"
# AOSP avoids background account services on a CPU-only CI host.
image='system-images;android-36;default;x86_64'
export PATH="$tools:$sdk/emulator:$sdk/platform-tools:$sdk/cmdline-tools/latest/bin:$PATH"

# Use only licences already present in the hosted SDK. No interactive acceptance.
sdkmanager --install "$image" "platforms;android-35" "build-tools;35.0.0" "emulator" </dev/null >sdk.log
test -f "$sdk/system-images/android-36/default/x86_64/system.img"
aapt2 link -I "$jar" --manifest "$src/AndroidManifest.xml" -o unsigned.apk
javac -encoding UTF-8 --release 11 -cp "$jar" -d classes "$src"/*.java
d8 --min-api 29 --lib "$jar" --output dex classes/kr/yeolmae/disposable/studyqa/*.class
jar uf unsigned.apk -C dex classes.dex
zipalign -f 4 unsigned.apk aligned.apk
# Standard disposable debug signing identity. Never uploaded, cached or used for a release.
keytool -genkeypair -keystore debug.p12 -storepass android -keypass android -alias disposable \
  -dname "CN=Android QA" -keyalg RSA -validity 2
apksigner sign --ks debug.p12 --ks-pass pass:android --out probe.apk aligned.apk
apksigner verify probe.apk

echo no | avdmanager create avd --name study --package "$image" --device pixel_5
accel=on
cpu_args=()
if [[ -r /dev/kvm && -w /dev/kvm ]]; then
  echo "Emulator acceleration: runner KVM"
else
  # Recent emulators require an explicit opt-in to software translation.
  # Do not modify runner permissions or ask for access to the host device.
  echo "Emulator acceleration: software translation"
  export ANDROID_I_WANT_MY_TCG=yes
  accel=off
  # A generic legacy emulated CPU crashed Chromium before the first page.
  # Use the complete set of CPU features that TCG itself can emulate.
  cpu_args=(-qemu -cpu max)
fi
adb start-server
emulator -avd study -port 5574 -accel "$accel" -no-window -no-audio -no-snapshot -no-boot-anim \
  -skin 720x1280 -dpi-device 320 \
  -gpu software -memory 3072 -cores 2 -feature -Vulkan "${cpu_args[@]}" >emulator.log 2>&1 &
pid=$!
device=(adb -s emulator-5574)
cleanup() {
  du -sh "$work" "$sdk/system-images/android-36/default/x86_64" || true
  if kill -0 "$pid" 2>/dev/null; then "${device[@]}" emu kill || true; fi
}
trap cleanup EXIT
ready=0
for i in {1..240}; do
  if ! kill -0 "$pid" 2>/dev/null; then tail -n 20 emulator.log; exit 1; fi
  if [[ "$("${device[@]}" shell getprop sys.boot_completed 2>/dev/null | tr -d '\r')" == 1 ]]; then ready=1; break; fi
  if (( i % 12 == 0 )); then echo "Boot check $i"; fi
  sleep 5
done
if [[ $ready != 1 ]]; then tail -n 20 emulator.log; exit 1; fi
[[ "$("${device[@]}" shell getprop ro.kernel.qemu | tr -d '\r')" == 1 ]]
"${device[@]}" shell 'grep -m1 -w flags /proc/cpuinfo' | cut -c 1-250
"${device[@]}" install --no-incremental -t probe.apk
"${device[@]}" shell input keyevent KEYCODE_WAKEUP
"${device[@]}" shell am instrument -w kr.yeolmae.disposable.studyqa/.Checks | tee report.log
if ! grep -Fq 'result=ANDROID_STUDY_OK' report.log; then
  # No request URLs, device history or provider output in logs. This AVD
  # contains only this disposable test profile and the stock image.
  "${device[@]}" logcat -b crash -b main -b system -d -v brief \
    'AndroidRuntime:E' 'chromium:E' 'DEBUG:F' 'libc:F' 'ActivityManager:W' '*:S' \
    | grep -v 'pc 0000' | grep -Ei 'signal [0-9]|fatal|exception|abort message|crash|failed|ANR in|timed out|waited|out of memory|webview|studyqa|trichrome|renderer|sandboxed' \
    | grep -Eiv 'https?://|cookie|session|token|code=|state=|user_agent' | tail -n 22 || true
  exit 1
fi
