# 안드로이드에서 운영 주소 확인하기

이 APK는 전용 에뮬레이터에서 운영 사이트를 열어 보는 도구다. 배포 앱에는 들어가지 않는다. 실제 사용자 프로필이나 다른 작업에 쓰는 에뮬레이터로 검사하지 않는다. 구글과 카카오는 인증 요청의 목적지만 확인하고 외부 페이지 진입과 개인 인증을 차단한다.

- 검사 창이 보이는 동안만 화면을 켜 둔다. 창의 포커스가 돌아오지 않으면 최대 15초 뒤 멈춘다.
- 문서를 받은 시점과 [WebView가 내용을 그릴 준비를 마친 시점](https://developer.android.com/reference/android/webkit/WebViewClient#onPageFinished) 모두 90초 안에 들어와야 한다. 버튼까지 스크롤한 다음에는 화면이 갱신됐는지 확인하고 터치한다.
- [재생 관찰 코드](observe.js)는 APK에만 넣는다. 원래 재생 함수와 기기의 사용자 입력 정책을 유지한다. 터치 한 번에 요청한 MP3의 경로와 종료를 확인한다. 결과의 `media`는 미디어 요소로 재생한 경우다. `buffer`는 같은 파일의 응답이 Web Audio로 넘어가서 디코딩된 후 재생을 마친 경우다. 소리 파일 경로가 다르거나 재생을 두 번 시작하거나 재생이 일찍 끊기면 검사에 실패한다.
- 기본 재생이 시작되지 않아 Web Audio로 전환할 때 같은 URL의 데이터를 다시 받아올 수 있다. 이때는 발음이 두 번 나왔는지 판단하려고 재생 시작과 끝을 추적한다. 네트워크 요청 횟수와 재생 횟수는 따로 본다.

한글에서 첫 그림 학습을 시작하면 ‘사과’ 한 단어만 자동으로 재생되어야 한다. 그림과 ‘전체 듣기’를 각각 눌러 같은 낱말을 확인한 뒤, ‘사’와 ‘과’를 따로 누른다. 마지막으로 ‘한 글자씩 듣기’를 한 번 눌러 두 음절이 순서대로 끝나는지 본다. 각 파일은 0.3초 이상이어야 한다. 첫 파일의 종료 이벤트부터 두 번째 재생 요청까지 앱이 300ms를 두므로, 시계의 정밀도를 감안해 검사 하한을 295ms로 잡았다. 이 값은 파일 안의 여백이나 스피커에서 들리는 무음의 길이를 뜻하지 않는다. 내장 음원은 ‘사과’, ‘사’, ‘과’, ‘바나나’, ‘포도’라는 이름만 기록하고 원문 데이터 주소는 남기지 않는다.

모든 언어를 연 뒤 한글로 돌아가 첫 낱말이 그대로인지 확인한다. 자동 읽기를 끄고 바나나와 포도를 들은 뒤, 세 문제에서 각각 이름을 직접 재생해 그림을 맞힌다. ‘그림자 찾기’에서는 첫 문제를 일부러 틀리고, 두 번째는 이름을 듣고, 세 번째는 색깔을 보고 고른다. 틀린 그림 하나만 다시 나와야 하고 정답 자리는 달라야 한다. 마지막까지 이름 듣기를 누른 한 번만 소리가 나고, 놀이를 닫았을 때 시작 전 기록과 같아야 `ANDROID_SHADOW_OK`가 남는다. 한글로 돌아온 뒤 확인한 재생은 총 여섯 번이다.

이번에는 Windows에서 JDK 21, Android SDK Platform 35, Build Tools 35.0.0과 Platform Tools를 사용했다. 자바 컴파일 대상은 11이다. 한글 경로에서 SDK가 실패하면 SDK를 가리키는 영문 경로를 사용한다. 전용 AVD는 E 드라이브에 두고, 명령을 실행할 때만 환경 변수를 지정한다. 빌드용 키와 APK는 추적하지 않는 `output/word-trip-qa/android`에만 생성한다.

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
# 이 전용 AVD의 홈 화면이 준비됐는지 확인한다.
foreach ($sample in 1..3) {
    $focus = & $adb -s $id shell dumpsys window displays | Select-String 'mCurrentFocus=' | Select-Object -First 1
    if (!$focus -or $focus.Line -notmatch '\s(com\.google\.android\.apps\.nexuslauncher|com\.android\.launcher3)/') {
        throw "Wait for the test device home screen"
    }
    if ($sample -lt 3) { Start-Sleep -Seconds 7 }
}
$report = & $adb -s $id shell am instrument -w kr.yeolmae.disposable.studyqa/.Checks
$exitCode = $LASTEXITCODE
$report
if ($exitCode -ne 0 -or $report -match 'failedStep=' -or
    -not ($report -match 'ANDROID_YOUNG_KO_OK') -or
    -not ($report -match 'ANDROID_SHADOW_OK') -or
    -not ($report -match 'ANDROID_SCENE_LISTEN_OK') -or
    -not ($report -match 'ANDROID_FOCUS_LINE_OK') -or
    -not ($report -match 'ANDROID_COUNTER_OK') -or
    -not ($report -match 'ANDROID_COUNTER_PAIR_OK') -or
    -not ($report -match 'ANDROID_COUNTER_HISTORY_OK') -or
    -not ($report -match 'ANDROID_RECITE_OK') -or
    -not ($report -match 'ANDROID_KAKAO_REDIRECT_OK') -or
    -not ($report -match 'ANDROID_GOOGLE_REDIRECT_OK') -or
    -not ($report -match 'ANDROID_WORD_ROUND_AND_IPA_OK') -or
    -not ($report -match 'ANDROID_WORD_LISTEN_OK') -or
    -not ($report -match 'ANDROID_WORD_PAIR_OK') -or
    -not ($report -match 'ANDROID_PICTURE_BONUS_OK') -or
    -not ($report -match 'ANDROID_RIDDLE_OK') -or
    -not ($report -match 'ANDROID_KANA_INTRO_OK') -or
    -not ($report -match 'ANDROID_N1_READINGS_OK') -or
    -not ($report -match 'ANDROID_EXACT_CORRECTION_OK') -or
    -not ($report -match 'ANDROID_PARTS_OK') -or
    -not ($report -match 'ANDROID_CONTRAST_OK') -or
    @($report -match 'via (media|buffer) ended').Count -ne 82 -or
    $report -notcontains 'INSTRUMENTATION_RESULT: result=ANDROID_STUDY_OK' -or
    $report -notcontains 'INSTRUMENTATION_CODE: -1') {
    throw "The test did not complete"
}
```

검사 창이 보이지 않는다는 메시지가 나오면 전용 에뮬레이터의 현재 창부터 확인한다. 예를 들어 시스템 UI가 응답하지 않는다는 대화 상자가 화면을 덮고 있으면 앱에 첫 터치가 도달하지 않는다. 첫 터치 이전에 멈춘 실행은 발음 검증 결과에서 제외한다. 기기가 정상인 것을 확인한 뒤 실패 구간부터 진단한다.

일본어 첫 수업에서 글자와 낱말 일곱 개, 소리 문제 두 개, 내 답과 정답을 비교하는 소리 네 개를 누른다. 처음에는 소리를 다 듣기 전까지 답을 고를 수 없고 글자도 보이지 않아야 한다. 일부러 다른 답을 고르고, 다시 풀 때는 순서가 바뀐 보기와 **글자로 보기**를 이용해 맞힌다. 첫 오답 두 개가 남으면 `ANDROID_KANA_INTRO_OK`를 기록한다. 첫 수업에서만 13회다.

일본어에서는 ‘듣고 풀기’에서 N5 첫 문장을 재생한다. 같은 파일을 ‘천천히’로 다시 듣고, 미디어 요소를 쓴 경우 재생 속도와 음높이 보존 설정을 확인한다. 대략적인 재생 길이는 파일 길이를 재생 배율로 나눈 값이다. 이어서 ‘내용 맞히기’에서 자동 재생을 끄고 두 번째 문장만 누른다. 세 문장을 다 듣지 않은 상태에서 확인 버튼이 잠기는지, 대본을 열고 제출하면 근거 문장을 따로 재생할 수 있는지도 본다.

일본어 이야기의 정답 근거를 눌러 그 문장만 다시 들을 수 있어야 한다. 이어 귤 카페에서 차 이름을 누른 뒤 주문 변경을 고른다. 자동 재생을 끈 상태에서 먼저 답을 누를 수 없고, 물만 달라는 주문에 우유를 고르면 두 잔에 다른 표시가 나와야 한다. 물만 따로 듣고 두 번째 주문을 대본으로 풀어 해설을 확인한다. 세 번째 주문은 듣고 맞힌다. 오답 재도전에서 주문과 두 음료를 그림 없이 듣고 맞혀도 처음 점수가 유지돼야 한다. 무작위인 음료 순서는 실제 재생된 파일로 확인한다. 글로 푼 주문을 다시 듣고 ‘기록’에서 같은 단계를 열어도 첫 점수는 같다. 이어 일본어 세 문장을 조각으로 완성하고 하나는 일부러 틀린다. 첫 문장의 `おちゃを`와 `おみずを`에서 `ちゃ`와 `みず`만 표시되고 `すみません、おみずをください。`가 문장부호와 함께 보이면 `ANDROID_EXACT_CORRECTION_OK`가 남는다. 오답에서 `おみずを`만 눌러 듣는다. 처음에는 내가 고른 표현의 소리 버튼이 보이지 않는다. **내가 고른 말의 뜻과 소리**를 열고 `おちゃを`를 들은 뒤 닫으면 `ANDROID_CONTRAST_OK`가 남는다. 맞힌 문장을 펼쳐 `これは`와 `あまいですか`를 따로 재생한다. 지정한 네 MP3가 각각 끝까지 재생되고 처음 점수가 같아야 `ANDROID_PARTS_OK`가 남는다. 그 문장에서 ‘가리고 말하기’를 눌러 천천히 듣고 예문만 확인한다. 마이크는 사용하지 않는다. 일본어 ‘듣고 뜻 찾기’에서는 미리 본 단어 다섯 개와 실제 재생 순서가 다른지 확인한다. 끝까지 재생된 소리의 파일에 해당하는 뜻을 누르고, 첫 답 5개가 모두 정답으로 남는지 확인한다. ‘다른 단어 듣기’에서 처음 다섯 단어가 다시 나오면 실패로 처리한다.

일본어 ‘그림 한 판’에서는 ‘蝶’의 낱말과 예문을 따로 듣는다. ‘本’ 보기에 딸린 스피커를 눌러도 제출되지 않아야 한다. 일부러 ‘本’을 고른 다음 내 답과 ‘傘’ 발음을 확인한다. 재도전에는 ‘本’이 남고 ‘蝶’은 다른 자리로 옮겨 간다. 세 낱말을 다 푼 뒤 ‘듣고 그림 찾기’에서 실제로 들은 세 파일의 그림을 탭한다. 세 낱말을 모두 맞혀도 원래 점수와 경험치는 그대로다. 이 과정에서 발음 파일 8개가 끝까지 재생되면 `ANDROID_PICTURE_BONUS_OK`가 남는다.

일본어의 마지막 활동으로 **수수께끼**를 열고 설명을 듣는다. 앞에서 자동 재생을 껐으므로 그림 찾기와 수수께끼 모두 버튼을 누르기 전에는 소리가 나지 않아야 한다. 설명을 보통 속도와 느린 속도로 듣고 일부러 틀린 그림을 탭한다. 밑줄이 보이면 정답과 고른 낱말을 각자 듣는다. 그 문제만 다시 열어 설명을 듣고 다른 자리에서 답을 찾아도 첫 기록은 0 / 1이다. 재생 다섯 번과 점수를 확인하면 `ANDROID_RIDDLE_OK`가 남는다.

두 번째 묶음의 첫 문제는 다른 낱말을 골라 틀린다. 내 답과 실제 들린 말을 각각 눌러 보고, ‘둘 다 천천히’에서 두 파일이 같은 순서로 이어지는지 확인한다. 둘 중 하나를 무작위로 읽는 ‘소리 맞히기’에서 실제로 재생된 파일과 일치하는 단어를 골라 본다. 다음 문제로 넘어갔을 때 직전 한 판의 듣기 기록이 그대로면 `ANDROID_WORD_PAIR_OK`가 남는다.

일본어 단어장에서는 단계 선택값을 N1으로 지정한다. 화면에 있는 히라가나 자판을 터치해 いきさつ를 입력하고 나서 정답 여부를 확인한다. 経緯의 ‘두 읽기 모두 정답’ 표시를 확인하고, けいい와 いきさつ 그리고 예문을 따로 눌러 세 녹음 모두 끝까지 재생되면 `ANDROID_N1_READINGS_OK`가 남는다.

일반 검사 전체에서 `via media ended`와 `via buffer ended`를 합친 개별 재생 완료 기록이 82행이어야 한다. 가나 첫 수업 13회와 문장 안의 표현 4회도 포함한다. 여러 음원을 한 번에 요청한 경우는 이 수에 더하지 않고 해당 단계의 결과를 본다. ‘사’와 ‘과’ 순서와 간격은 `ANDROID_YOUNG_KO_OK` 행에 따로 기록한다. 성공 시 마지막 결과는 `ANDROID_STUDY_OK`다. 좌표 터치, 가로 넘침, 음원 주소와 재생 종료, 가나 보통·느린 재생 길이, 단어 힌트와 발음 비교를 확인한다. 재생 종료는 기기의 스피커 출력이나 사람의 청취 만족도를 보장하지 않는다. 갤럭시 실물, 삼성 인터넷, Chrome 앱과 WebView의 차이는 별도 검토 대상이다.

## 첫 화면과 느린 연결

위 기본 검사와 같은 전용 에뮬레이터만 사용한다. 아래 두 실행 사이에 검사 APK의 임시 기록을 지운다. 실제 휴대폰과 다른 AVD에는 실행하지 않는다.

```powershell
foreach ($case in "launch", "stall") {
    if ($id -ne "emulator-5592" -or (& $adb -s $id shell getprop ro.kernel.qemu) -ne "1" -or
        (& $adb -s $id emu avd name | Select-Object -First 1) -ne "studyvoice35") {
        throw "Expected the dedicated test emulator"
    }
    if ((& $adb -s $id shell pm clear kr.yeolmae.disposable.studyqa) -ne "Success") { throw "Need fresh test state" }
    $report = & $adb -s $id shell am instrument -w -e network $case kr.yeolmae.disposable.studyqa/.Checks
    $code = $LASTEXITCODE
    $report
    $result = "INSTRUMENTATION_RESULT: result=ANDROID_" + $case.ToUpperInvariant() + "_OK"
    if ($code -ne 0 -or $report -match 'failedStep=' -or $report -notcontains $result -or
        $report -notcontains 'INSTRUMENTATION_CODE: -1') { throw "Check did not finish" }
}
```

- `launch`는 새 설치와 재방문을 나눈다. [WebView가 페이지를 그리기 시작할 때](https://developer.android.com/reference/android/webkit/WebViewClient#onPageCommitVisible(android.webkit.WebView,%20java.lang.String)) 관찰 코드를 넣는다. `ANDROID_LOAD`의 시각은 페이지 탐색을 시작한 뒤 지난 밀리초다. `attached`는 관찰 시작, `button`은 시작 버튼 가운데를 실제로 누를 수 있을 때, `tap`은 터치를 받아들였을 때, `lesson`은 첫 단어 화면의 다음 버튼이 눌릴 때다. `offline`은 설치할 파일을 다 저장했을 때다. 화면을 측정한 시점, 에뮬레이터의 부하와 검사 도구가 누르기까지 걸린 시간도 포함한다.
- `stall`은 일본어 귤 카페에서 물을 달라는 주문에 우유를 고른다. 水를 세 번 누른다. 한 요청만 16.5초 지연한 상태에서 실제 파일이 한 번 끝나야 한다. お茶는 요청 두 건을 모두 늦추고 그 사이에 다음 주문을 듣는다. 이전에 고른 이름이 섞이면 실패다. 소리와 화면만 확인한다. 사용자 음성은 녹음하지 않는다.

이 검사는 [WebResourceResponse](https://developer.android.com/reference/android/webkit/WebResourceResponse)의 바이트 스트림에서 실제 운영 파일 본문을 늦춘다. 첫 요청을 가로채는 함수 안에서 대기하면 다음 요청까지 늦어져 재생기와 검사 장치의 영향을 분리하기 어렵다. `ANDROID_WATER_HTTP`와 `ANDROID_TEA_HTTP`로 첫 요청부터 두 번째 요청까지의 시간도 확인한다. 기본 동작, 느린 연결, 새 설치와 재방문은 각각 다른 기록으로 남긴다.
