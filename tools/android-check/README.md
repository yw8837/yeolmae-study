# 안드로이드에서 운영 주소 확인하기

이 APK는 테스트 전용 에뮬레이터에서 운영 사이트를 여는 작은 WebView다. 배포본에 설치하지 않는다. 실제 사용자 프로필이나 사용 중인 에뮬레이터로 검사하지 않는다. 검사 창이 보이는 동안만 화면을 켜 둔다. 창이 가려지거나 포커스를 잃으면 터치 전에 최대 15초 기다린 뒤 멈춘다. 구글과 카카오는 웹뷰 밖으로 나가는 인증 주소까지만 관찰하며, 외부 페이지 진입과 개인 인증을 차단한다.

Windows에 JDK 17, Android SDK Platform 35, Build Tools 35.0.0과 Platform Tools가 필요하다. 한글 경로에서 SDK가 실패하면 SDK를 가리키는 영문 경로를 사용한다. 전용 AVD는 E 드라이브에 두고, 명령을 실행할 때만 환경 변수를 지정한다. 빌드용 키와 APK는 추적하지 않는 `output/word-trip-qa/android`에만 생성한다.

```powershell
$env:ANDROID_HOME = "$env:LOCALAPPDATA\Android\Sdk"
$env:ANDROID_AVD_HOME = "E:\AndroidAVD"
$adb = "$env:ANDROID_HOME\platform-tools\adb.exe"
python tools/android-check/build.py
if ($LASTEXITCODE) { throw "Build failed" }
# 다른 작업에 사용하지 않는 새 API 35 AVD studyvoice35를 5592 포트에서 부팅한 뒤 실행한다.
$id = "emulator-5592"
if ((& $adb -s $id shell getprop ro.kernel.qemu) -ne "1") { throw "Not an emulator" }
if ((& $adb -s $id emu avd name | Select-Object -First 1) -ne "studyvoice35") { throw "Unexpected AVD" }
& $adb -s $id install --no-incremental -r -t output/word-trip-qa/android/probe.apk
if ($LASTEXITCODE) { throw "Install failed" }
if ((& $adb -s $id shell pm clear kr.yeolmae.disposable.studyqa) -ne "Success") { throw "Need fresh test state" }
& $adb -s $id shell am instrument -w kr.yeolmae.disposable.studyqa/.Checks
```

성공 시 마지막 결과는 `ANDROID_STUDY_OK`다. 좌표 터치, 가로 넘침, 음원 주소와 재생 종료, 가나 보통·느린 재생 길이, 단어 힌트와 발음 비교를 확인한다. 재생 종료는 기기의 스피커 출력이나 사람의 청취 만족도를 보장하지 않는다. 갤럭시 실물, 삼성 인터넷, Chrome 앱과 WebView의 차이는 별도 검토 대상이다.
