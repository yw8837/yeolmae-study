# 일본어 급수별 학습 어휘의 출처와 범위

`site/graded-ja.js`는 `window.StudyVocabJA`에 다섯 배열을 공개한다. 인덱스 0~4는
차례로 N5, N4, N3, N2, N1에 대응하는 **편집상 학습 난도**다. 각 행은
`[일본어 표제어, 한국어 학습 뜻, 가나 읽기]`이고, 예문이 있으면
`[일본어 표제어, 한국어 학습 뜻, 가나 읽기, 일본어 예문, 한국어 예문 해석]`이다.

급수 배정의 신뢰도를 읽기 검증과 혼동하면 안 된다. 표제어와 읽기는 아래 고정
JMdict 자료와 대조했다. 한국어 뜻은 직접 작성하거나 기존에 검토한 대응표에서
선택했다. 급수는 사용 상황, 추상성, 독해·문어 사용과 기본 학습 순서를 고려해
직접 배정한 근사값이다. 외부의 무허가 JLPT 편집 단어 목록을 복사하지 않았다.
현재 JLPT의 공식 공개 어휘 목록이나 기출 어휘 전체에 대한 일치율을 뜻하지 않으며,
급수 경계에는 이견이 있을 수 있다. 특정 시험 합격이나 출제 포함을 보장하지 않는다.
공식 급수 설명은 <https://www.jlpt.jp/e/about/levelsummary.html>에서 확인할 수 있다.

2026-12-14 생성·검증 결과는 다음과 같다.

| 편집상 급수 | 한국어 뜻·읽기 수록 | 한일 예문 수록 |
| --- | ---: | ---: |
| N5 | 653 | 467 |
| N4 | 620 | 256 |
| N3 | 682 | 101 |
| N2 | 850 | 133 |
| N1 | 644 | 219 |
| 합계 | 3,449 | 1,176 |

예문 미수록 2,273개는 뜻과 읽기를 학습하는 항목이다. 예문을 전체 어휘에
제공한다고 표시해서는 안 된다. 한국어 뜻 출처는 프로젝트 원작 2,747개,
한국어 위키낱말사전 689개, 기존에 검토한 OMW/WordNet 13개다.

## 출처와 변경 사항

2026년 12월 14일에 [趣旨](https://kotobank.jp/word/趣旨-528497)와 [趣向](https://kotobank.jp/word/趣向-528407)의 쓰임을 デジタル大辞泉과 대조했다. 모금의 취지와 초대장의 색다른 구성을 구분하도록 풀이를 고쳤다. N1 첫 열 단어 중 예문이 없던 아홉 단어에 예문과 해석을 더했다. 위 표와 별개로 한자어 확장 11개 항목의 학습 뜻·예문은 `tools/data/graded-ref-ja-usage.tsv`에 있다.

1. **직접 작성한 학습 콘텐츠**: `tools/data/graded-ja-original.txt`의 한국어 뜻과
   초기 난도 분류, `graded-ja-reading-review.json`의 다독음 선택,
   `graded-ja-level-review.json`의 재배정, `graded-ja-extra-examples.txt`의
   개별 문맥 예문 및 해석. 일반적인 사전적 의미를 한국어 학습 단서로 직접
   작성했다. `graded-ja-examples.json` 및 원작 표제어 일부는 프로젝트의
   `site/words.js`, `site/word-deck.js`, `site/core-ja.js`에서 추출한 기존 원작이다.
   해당 예문도 본 어휘 데이터와 함께 CC BY-SA 4.0으로 제공한다.
2. **읽기: JMdict / EDRDG**. Electronic Dictionary Research and Development Group의
   JMdict를 scriptin/jmdict-simplified 고정 릴리스
   `3.6.2+20261208010459`에서 이용했다. JMdict 데이터는 CC BY-SA 4.0이며
   상업적 재배포와 개작을 허용한다. 저작자 표시와 동일조건변경허락을 유지해야 한다.
   <https://www.edrdg.org/edrdg/licence.html>
   <https://github.com/scriptin/jmdict-simplified/releases/tag/3.6.2%2B20261208010459>
3. **보충 한국어 뜻**: `tools/data/graded-ja-supplement-levels.txt`의 표제어는
   이미 프로젝트에 포함되어 있던 검토된 고정 대응표
   `site/vocab-licenses/JMDICT-KOREAN-GLOSSES.json`에서 정확히 일치하는 표제어만
   선택했다. 한국어 위키낱말사전 기여자(CC BY-SA 4.0), Kaikki/Wiktextract 추출,
   기존 검토된 OMW/WordNet 부분집합이 출처다. 독립적으로 새 대량 번역이나
   일본 한자의 한국 한자음 추정을 실행하지 않았다. 출처별 개수, 원문 링크,
   JMdict 식별자, 뜻 출처 식별자가 `GRADED-JA-PROVENANCE.json`에 있다.
   상세 원문과 기존 의미 검토 기록은 `JMDICT-KOREAN-GLOSSES.json`을 참조한다.
   <https://ko.wiktionary.org/>
   <https://kaikki.org/dictionary/rawdata.html>
4. OMW/WordNet에서 온 소수의 보충 뜻은 기존 `CC-BY-SA-3.0.txt`,
   `OMW-WIKTIONARY-LICENSE.txt`, `JAPANESE-WORDNET-LICENSE.txt`,
   `PRINCETON-WORDNET-LICENSE.txt` 고지를 함께 유지한다. 원자료의 저작권은
   각 권리자에게 있다. BY-SA 3.0 부분을 포함하는 이 개작 데이터는 후속 버전인
   CC BY-SA 4.0으로 제공하며 원자료의 저작자 표시를 보존한다.

자료 제공자, EDRDG, Wikimedia, Kaikki, OMW의 제품 보증이나 시험 공식 인증을
의미하지 않는다. 코드 전체나 다른 프로젝트 파일의 라이선스를 변경하지 않는다.
이 어휘 데이터, 그에 대한 원작 한국어 학습 단서·예문 및 편집은 CC BY-SA 4.0이다.
<https://creativecommons.org/licenses/by-sa/4.0/>
<https://creativecommons.org/licenses/by-sa/4.0/legalcode>

## 재생성과 검증

```text
python tools/build_graded_ja.py
node --check site/graded-ja.js
```

생성기는 다운로드한 코드를 실행하지 않는다. Python 표준 라이브러리로 고정
JMdict 압축 데이터만 읽고 SHA-256을 검사한다. 압축을 디스크에 다시 풀지 않고
tar 내부 JSON을 메모리에서 읽는다. 캐시는 현재 체크아웃의 `.cache` 아래에만
만들며 C 드라이브의 임시 폴더를 사용하지 않는다. JMdict 압축 파일은 약 수십 MB,
검토용 JSON은 약 126 MiB로 1 GB 이상의 임시 산출물은 만들지 않았다.

검사 내용은 다음과 같다.

- 원작 표제어 중복 금지, 보충 표제어와 원작 간 중복 금지.
- JMdict에서 표제어에 허용되는 읽기만 선택. 우선 읽기가 유일하지 않으면 자동으로
  결정하지 않고 검토를 요구한다. 다독음은 명시적인 학습 의미에 맞게 고른다.
  `十分に`와 `一段と` 두 부사 표현은 고정 사전의 `十分/じゅうぶん`,
  `一段/いちだん`에 `に`, `と`가 붙는 구성으로 별도 검증·기록한다.
- 원문 대응표 체크섬 고정, 보충 뜻의 정확한 표제어·읽기 및 출처 보존.
- 다섯 급수 배열, 각 행 3개 또는 5개 필드, 한국어 뜻과 예문 해석의 한글 존재 확인.
- 자연 예문에는 실제 활용형·높임말이 포함된다. 따라서 모든 예문에 사전형 표제어가
  문자 그대로 나타나야 한다고 제한하지 않는다.
- 매 재생성 시 급수별 수량, 예문 수량, 출처별 개수와 결과 파일 SHA-256을 기록한다.

검증의 한계도 명확하다. 위 검사는 개별 항목 전체의 독립적인 언어 전문가 감수나
실제 수험자 대상 난도 측정을 대신하지 않는다. 동형이의어는 한국어 단서가 안내하는
대표 학습 의미로 제한한다. 예문이 없는 항목에 일반 틀 문장이나 자동 번역을
억지로 채우지 않는다. 정확한 최종 수량은 생성 시 기록되는
`site/vocab-licenses/GRADED-JA-PROVENANCE.json`의 `bands`, `total`, `examples`가
기준이며, 예문 수량은 전체 어휘 수량과 구분해야 한다.

`遵守/順守`, `気紛れ/気まぐれ`, `自ずと/おのずと`처럼 같은 낱말의 표기
차이는 대표 표제어 하나만 수록했다. `早い/速い`, `降りる/下りる`,
`保証/保障` 등은 시간과 속도, 교통수단과 하강, 보증과 권리 보장처럼 한국어
학습 의미와 쓰임이 구별되므로 유지했다. JMdict의 같은 항목 식별자를 공유한다는
이유만으로 이처럼 의미가 다른 한자 용법을 합치지는 않았다.
