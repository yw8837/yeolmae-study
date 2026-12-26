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
image='system-images;android-35;google_apis;x86_64'
export PATH="$tools:$sdk/emulator:$sdk/platform-tools:$sdk/cmdline-tools/latest/bin:$PATH"

# Use only licences already present in the hosted SDK. No interactive acceptance.
sdkmanager --install "$image" "platforms;android-35" "build-tools;35.0.0" "emulator" </dev/null >sdk.log
test -f "$sdk/system-images/android-35/google_apis/x86_64/system.img"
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
launch=("$sdk/emulator/emulator")
if [[ -r /dev/kvm && -w /dev/kvm ]]; then
  echo "Emulator acceleration: runner KVM"
elif [[ -c /dev/kvm && "$(stat -c %G /dev/kvm)" == kvm ]]; then
  # The disposable hosted VM provides KVM through its existing device group.
  # Keep the same non-root uid. Do not change device modes or group membership.
  echo "Emulator acceleration: KVM device group"
  launch=(sudo -n -u "$(id -un)" -g kvm -- env "ANDROID_AVD_HOME=$ANDROID_AVD_HOME"
          "ANDROID_SDK_ROOT=$sdk" "ANDROID_HOME=$sdk" "$sdk/emulator/emulator")
else
  echo "Hosted runner has no usable KVM device" >&2
  exit 1
fi
adb start-server
"${launch[@]}" -avd study -port 5574 -accel on -no-window -no-audio -no-snapshot -no-boot-anim \
  -gpu software -memory 2048 -cores 2 -feature -Vulkan >emulator.log 2>&1 &
pid=$!
device=(adb -s emulator-5574)
cleanup() {
  du -sh "$work" "$sdk/system-images/android-35/google_apis/x86_64" || true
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
"${device[@]}" install -t probe.apk
"${device[@]}" shell input keyevent KEYCODE_WAKEUP
"${device[@]}" shell am instrument -w kr.yeolmae.disposable.studyqa/.Checks | tee report.log
grep -Fq 'result=ANDROID_STUDY_OK' report.log
