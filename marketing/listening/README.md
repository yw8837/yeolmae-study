# 일본어 주문 듣기와 발음 퀴즈

[물일까, 차일까? 18초 영상](order-ja.mp4) · [자막](order-ja.srt)

한 문장을 두 번 들려준 다음, 차와 물을 주문할 때 어떤 말이 바뀌는지 들려준다. 질문을 먼저 올리고 정답을 댓글에 쓰려면 홍보 키트의 ‘게시 문구’의 첫 두 항목을 쓴다. 영상에 나오는 음성은 서비스의 합성 음성이다.

‘일본어 → 듣고 풀기 → 귤 카페에서 주문 받기’에서 찍은 첫 주문과 다음 날의 메뉴판이다. 영상 중간에 ‘물’과 ‘차’를 비교할 때는 두 주문의 문장 틀을 맞췄다. 다음 날 그림 속 음료 위치가 달라진다. [게시용 카페 그림](order-cafe.png)은 링크 소개나 투표 사진으로 쓸 수 있다.

## 소리 맞히기

아래 두 편은 발음 퀴즈다. 영상 속 첫 단어가 두 번 나온 뒤 정답과 두 낱말의 다른 부분이 보인다. 마지막에는 각 단어를 글자와 함께 다시 들려준다. 소리를 먼저 듣고 고를 수 있도록 자막에도 처음부터 답을 적지 않았다.

## 일본어 편

[병원일까, 미용실일까? 영상](listen-ja.mp4) · [자막](listen-ja.srt)

> 일본에서 머리 자르러 가는데 병원을 알려 준다면?
> 한쪽은 병원, 한쪽은 미용실이에요.
> びょういん / びよういん
> 영상에서 먼저 들린 쪽은 어디였어요?

댓글에 정답을 공개할 때

> 먼저 들린 쪽은 병원이에요.
> 병원은 びょ를 한 박에, 미용실은 び와 よ를 따로 읽어요.
> 두 번째 소리까지 다시 들어 보면 작은 ょ가 들리나요?

[스레드에 넣을 주소](https://study.studioyeolmae.com/?lang=ja&utm_source=threads&utm_medium=social&utm_campaign=jlpt&utm_content=post) · [인스타그램 스토리 링크](https://study.studioyeolmae.com/?lang=ja&utm_source=instagram&utm_medium=social&utm_campaign=jlpt&utm_content=story)

## 영어 편

[fool일까, full일까? 영상](listen-en.mp4) · [자막](listen-en.srt)

> “배불러”라고 하려면 I’m full.
> 그런데 full이랑 fool, 글자를 가리고 들어도 구별되나요?
> 같은 단어가 두 번 나와요. 처음 들은 쪽을 골라 보세요.

댓글에 정답을 공개할 때

> 첫 단어는 full이에요. 입술을 살짝 둥글게 하고 힘을 빼 보세요.
> 영상 뒤쪽에서 fool과 full을 한 번씩 들려드려요.

[스레드에 넣을 주소](https://study.studioyeolmae.com/?lang=en&utm_source=threads&utm_medium=social&utm_campaign=english&utm_content=post) · [인스타그램 스토리 링크](https://study.studioyeolmae.com/?lang=en&utm_source=instagram&utm_medium=social&utm_campaign=english&utm_content=story)

## 게시 안내

글 끝에는 ‘열매스터디 첫 화면에서 **소리 맞히기**를 눌러 보세요. 한 판에 딱 세 쌍, 어제 헷갈린 소리는 오늘 먼저 들어요.’를 붙인다. 스레드와 인스타그램 주소는 각각 해당 언어의 첫 화면을 연다. 매일 영상과 같은 문제가 나오지는 않는다.

주문 영상은 18초, 발음 퀴즈는 각각 12초다. 세 편 모두 1080×1920에 초당 30프레임이다. 실제 퀴즈를 별도 브라우저에서 열었다. 날짜와 선택 순서를 고정해 같은 장면을 재현했다. 음성은 앱에 들어간 합성 음성 파일을 원래 속도로 썼다. 외부 계정에 게시하지 않았다.

브라우저 검사용 환경에 FFmpeg를 준비한 뒤 저장소 루트에서 주문 영상은 `python tools/promo/order.py`, 발음 퀴즈는 `python tools/promo/listen.py`로 다시 만든다.
