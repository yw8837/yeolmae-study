"""Build the original seven-tier English vocabulary supplement.

This is an editorial learning sequence, not an official CEFR or test list.
Every Korean gloss and example below was newly written for this project.
Run: python tools/build_graded_en.py
"""
from __future__ import annotations

import argparse
import json
import re
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
LEVEL_NAMES = [
    "시작 · A1 기초", "기초 · A1–A2", "일상 · A2", "일상 확장 · B1",
    "실무·TOEIC · B1–B2", "학술 준비 · B2", "심화·TOEFL · C1",
]

# One taught sense per entry. Phrases are included where they are more useful
# than an isolated component word. The tiers deliberately mix parts of speech.
VOCABULARY = [
"""
I|나, 나는
you|너, 당신
he|그, 그는
she|그녀, 그녀는
we|우리, 우리는
they|그들, 그들은
it|그것, 그것은
my|나의
your|너의, 당신의
his|그의
her|그녀의
our|우리의
their|그들의
this|이것; 이
that|저것; 저
these|이것들; 이 ~들
those|저것들; 저 ~들
who|누구
what|무엇
where|어디
when|언제
why|왜
how|어떻게
yes|네, 그렇다
no|아니요
not|~이 아닌
and|그리고; ~와
or|또는
but|하지만
because|~이기 때문에
in|~의 안에
on|~의 위에
under|~의 아래에
with|~와 함께
from|~에서; ~로부터
to|~로; ~에게
at|~에, ~에서
for|~을 위해
of|~의
a|하나의; 어떤
the|그; 특정한 것을 가리키는 말
one|하나; 1
two|둘; 2
three|셋; 3
four|넷; 4
five|다섯; 5
six|여섯; 6
seven|일곱; 7
eight|여덟; 8
nine|아홉; 9
ten|열; 10
zero|영; 0
first|첫 번째의
last|마지막의
name|이름
person|사람
people|사람들
man|성인 남자
woman|성인 여자
boy|남자아이
girl|여자아이
child|아이
baby|아기
family|가족
mother|어머니
father|아버지
parent|부모 중 한 사람
brother|남자 형제
sister|여자 형제
friend|친구
teacher|교사, 선생님
student|학생
school|학교
class|수업; 학급
book|책
pen|펜
pencil|연필
paper|종이
bag|가방
desk|책상
chair|의자
table|탁자, 식탁
door|문
window|창문
room|방
house|집; 단독 주택
home|집, 사는 곳
bed|침대
box|상자
key|열쇠
phone|전화기
computer|컴퓨터
car|자동차
bus|버스
train|기차, 열차
bike|자전거
road|도로, 길
street|거리
park|공원
shop|가게
food|음식
water|물
milk|우유
bread|빵
rice|쌀; 밥
egg|달걀
apple|사과
banana|바나나
orange|오렌지
meat|고기
fish|생선; 물고기
cup|컵, 잔
plate|접시
spoon|숟가락
hand|손
head|머리
face|얼굴
eye|눈
ear|귀
nose|코
mouth|입
hair|머리카락
leg|다리
foot|발
body|몸
dog|개
cat|고양이
bird|새
tree|나무
flower|꽃
sun|태양, 해
moon|달
sky|하늘
rain|비
snow|눈
day|하루; 낮
night|밤
morning|아침
today|오늘
tomorrow|내일
yesterday|어제
now|지금
here|여기에
there|거기에
big|큰
small|작은
long|긴
short|짧은; 키가 작은
new|새로운
old|오래된; 나이가 많은
good|좋은
bad|나쁜
hot|뜨거운; 더운
cold|차가운; 추운
happy|행복한, 기쁜
sad|슬픈
red|빨간색; 빨간
blue|파란색; 파란
green|초록색; 초록의
yellow|노란색; 노란
black|검은색; 검은
white|흰색; 흰
be|~이다; ~에 있다
have|가지고 있다
do|하다
go|가다
come|오다
get|얻다; 받다
make|만들다
see|보다; 보이다
look|보다, 바라보다
listen|귀 기울여 듣다
hear|들리다, 듣다
say|말하다
speak|말하다; 언어를 구사하다
read|읽다
write|쓰다
eat|먹다
drink|마시다
sleep|자다
sit|앉다
stand|서다
walk|걷다
run|달리다
play|놀다; 운동·게임을 하다
like|좋아하다
want|원하다
need|필요하다
know|알다
help|돕다
open|열다
close|닫다
give|주다
take|가져가다; 데려가다
put|놓다
buy|사다
live|살다
love|사랑하다
can|~할 수 있다
must|반드시 ~해야 한다
please|부디, 제발
thanks|고마워요
hello|안녕하세요
goodbye|안녕히 가세요; 잘 가요
sorry|미안한
very|매우
too|또한; 너무
again|다시
well|잘
""",
"""
eleven|열하나; 11
twelve|열둘; 12
thirteen|열셋; 13
fourteen|열넷; 14
fifteen|열다섯; 15
sixteen|열여섯; 16
seventeen|열일곱; 17
eighteen|열여덟; 18
nineteen|열아홉; 19
twenty|스물; 20
thirty|서른; 30
forty|마흔; 40
fifty|쉰; 50
hundred|백; 100
thousand|천; 1,000
second|두 번째의; 초
third|세 번째의
next|다음의
Monday|월요일
Tuesday|화요일
Wednesday|수요일
Thursday|목요일
Friday|금요일
Saturday|토요일
Sunday|일요일
week|일주일, 주
weekend|주말
month|달, 개월
year|해, 년
January|1월
February|2월
March|3월
April|4월
May|5월
June|6월
July|7월
August|8월
September|9월
October|10월
November|11월
December|12월
spring|봄
summer|여름
autumn|가을
winter|겨울
afternoon|오후
evening|저녁
hour|시간; 한 시간
minute|분
time|시간; 때
early|이른; 일찍
late|늦은; 늦게
always|항상
usually|보통, 대개
often|자주
sometimes|때때로
never|한 번도 ~않다
before|~전에
after|~후에
soon|곧
then|그때; 그러고 나서
breakfast|아침 식사
lunch|점심 식사
dinner|저녁 식사
meal|식사
fruit|과일
vegetable|채소
potato|감자
tomato|토마토
carrot|당근
onion|양파
chicken|닭; 닭고기
beef|쇠고기
pork|돼지고기
soup|수프, 국
salad|샐러드
sandwich|샌드위치
cheese|치즈
butter|버터
sugar|설탕
salt|소금
tea|차
coffee|커피
juice|주스
bottle|병
glass|유리; 유리잔
bowl|그릇, 사발
fork|포크
knife|칼
kitchen|부엌
bathroom|욕실, 화장실
bedroom|침실
living room|거실
floor|바닥; 층
wall|벽
roof|지붕
garden|정원
apartment|아파트, 공동주택의 한 세대
building|건물
address|주소
city|도시
town|소도시, 읍
village|마을
country|나라; 시골
station|역
airport|공항
hospital|병원
bank|은행
library|도서관
restaurant|식당
hotel|호텔
supermarket|슈퍼마켓
market|시장
office|사무실
job|직업; 일자리
work|일하다; 일
money|돈
price|가격
ticket|표, 입장권
map|지도
number|수, 숫자; 번호
picture|그림, 사진
photo|사진
music|음악
song|노래
movie|영화
game|게임; 경기
sport|스포츠, 운동 경기
ball|공
shirt|셔츠
T-shirt|티셔츠
pants|바지
skirt|치마
dress|원피스
coat|외투
jacket|재킷
shoes|신발
socks|양말
hat|모자
umbrella|우산
watch|손목시계; 지켜보다
warm|따뜻한
cool|시원한; 서늘한
clean|깨끗한; 청소하다
dirty|더러운
easy|쉬운
difficult|어려운
fast|빠른; 빠르게
slow|느린
young|어린, 젊은
beautiful|아름다운
nice|좋은; 친절한
kind|친절한
tired|피곤한
hungry|배고픈
thirsty|목마른
busy|바쁜
free|한가한; 무료의
right|옳은; 오른쪽의
wrong|틀린
left|왼쪽; 왼쪽의
near|가까이에
far|멀리; 먼
inside|안에; 안쪽
outside|밖에; 바깥쪽
between|둘 사이에
behind|~뒤에
in front of|~앞에
up|위로
down|아래로
start|시작하다
finish|끝내다
stop|멈추다
wait|기다리다
meet|만나다
learn|배우다
study|공부하다
teach|가르치다
ask|묻다; 요청하다
answer|대답하다; 답
understand|이해하다
remember|기억하다
forget|잊다
think|생각하다
try|해 보다; 노력하다
use|사용하다
find|찾다; 발견하다
lose|잃어버리다
bring|가져오다
leave|떠나다; 남겨 두다
arrive|도착하다
return|돌아오다; 돌려주다
call|전화하다; 부르다
send|보내다
wash|씻다
cook|요리하다
drive|운전하다
ride|타다
swim|수영하다
dance|춤추다
sing|노래하다
draw|그리다
wear|입고 있다; 착용하다
change|바꾸다; 변화
pay|지불하다
sell|팔다
visit|방문하다
travel|여행하다
enjoy|즐기다
hope|바라다; 희망
feel|느끼다
become|~이 되다
stay|머무르다
turn|돌다; 돌리다
move|움직이다; 이사하다
""",
"""
neighbor|이웃
relative|친척
cousin|사촌
uncle|삼촌; 외삼촌; 고모부 등
aunt|이모; 고모; 숙모 등
grandparent|조부모 중 한 사람
grandson|손자
granddaughter|손녀
husband|남편
wife|아내
son|아들
daughter|딸
adult|성인
teenager|십 대 청소년
guest|손님
visitor|방문객
customer|고객, 손님
police officer|경찰관
doctor|의사
nurse|간호사
dentist|치과 의사
driver|운전기사, 운전자
farmer|농부
engineer|기술자, 엔지니어
artist|예술가; 화가
writer|작가
actor|배우
pilot|조종사
waiter|식당의 남성 종업원
waitress|식당의 여성 종업원
server|식당의 종업원
shop assistant|매장 직원
manager|관리자, 점장
receptionist|접수 담당자
cashier|계산원
cash|현금
coin|동전
bill|청구서; 지폐
receipt|영수증
discount|할인
size|크기, 치수
color|색
shape|모양
weight|무게
height|높이; 키
length|길이
pair|한 쌍, 한 켤레
piece|조각; 한 개
part|부분
half|절반
quarter|4분의 1
both|둘 다
each|각각의
every|모든; 매
another|또 하나의; 다른
other|다른
enough|충분한; 충분히
less|더 적은; 덜
more|더 많은; 더
most|가장 많은; 대부분의
few|적은 수의
little|적은 양의; 작은
several|몇몇의
almost|거의
already|이미
still|아직도; 여전히
yet|아직; 벌써
just|방금; 단지
perhaps|아마도
probably|아마, 십중팔구
really|정말로
quite|꽤
together|함께
alone|혼자
away|떨어져; 떠나서
back|뒤로; 돌아와서
straight|곧장; 곧은
across|~을 가로질러
through|~을 통과하여
around|~주위에; 대략
along|~을 따라
until|~까지 계속
since|~이후로
during|~동안
without|~없이
against|~에 반대하여; ~에 맞서
above|~보다 위에
below|~보다 아래에
opposite|맞은편의
corner|모퉁이
bridge|다리, 교량
traffic|교통; 차량 통행
crosswalk|횡단보도
traffic light|교통 신호등
sidewalk|보도, 인도
entrance|입구
exit|출구
stairs|계단
elevator|엘리베이터
platform|승강장
subway|지하철
ferry|연락선, 여객선
flight|항공편; 비행
passport|여권
luggage|여행 가방, 수하물
suitcase|여행용 가방
backpack|배낭
journey|여정, 여행
trip|여행; 외출
vacation|휴가
holiday|공휴일; 휴일
beach|해변
mountain|산
river|강
lake|호수
forest|숲
island|섬
sea|바다
ocean|대양, 큰 바다
weather|날씨
wind|바람
cloud|구름
storm|폭풍
fog|안개
temperature|온도; 기온
degree|온도·각도의 도
sunny|화창한
cloudy|흐린
windy|바람이 많이 부는
wet|젖은
dry|마른; 건조한
heavy|무거운
light|가벼운; 빛
soft|부드러운
hard|단단한; 힘든
full|가득 찬; 배부른
empty|빈
wide|넓은
narrow|좁은
thick|두꺼운
thin|얇은; 가느다란
deep|깊은
safe|안전한
dangerous|위험한
careful|조심하는
healthy|건강한
sick|아픈
pain|통증
headache|두통
stomachache|복통
fever|열, 발열
cough|기침; 기침하다
medicine|약
appointment|진료·면담 등의 예약
exercise|운동; 운동하다
rest|휴식; 쉬다
habit|습관
hobby|취미
interest|관심, 흥미
favorite|가장 좋아하는
prefer|더 좋아하다
choose|고르다
decide|결정하다
plan|계획; 계획하다
prepare|준비하다
practice|연습; 연습하다
improve|개선하다; 나아지다
explain|설명하다
describe|묘사하다
invite|초대하다
agree|동의하다
disagree|동의하지 않다
promise|약속하다; 약속
borrow|빌리다
lend|빌려주다
rent|빌려 쓰다; 임대료
repair|수리하다
break|깨뜨리다; 고장 나다
fix|고치다
carry|나르다; 지니고 다니다
hold|잡고 있다
pick up|집어 들다; 데리러 가다
look for|찾다
turn on|켜다
turn off|끄다
get up|일어나다
wake up|잠에서 깨다
put on|입다; 착용하다
take off|벗다; 이륙하다
look after|돌보다
take care of|돌보다; 처리하다
get off|내리다
get on|타다
come back|돌아오다
go out|외출하다
give back|돌려주다
throw away|버리다
look like|~처럼 보이다; ~을 닮다
""",
"""
advice|조언
suggestion|제안
opinion|의견
reason|이유
result|결과
purpose|목적
choice|선택
decision|결정
experience|경험
opportunity|기회
challenge|도전; 어려운 과제
achievement|성취, 업적
effort|노력
progress|진전, 발전
mistake|실수
failure|실패
success|성공
confidence|자신감; 신뢰
patience|인내심
respect|존중; 존중하다
trust|신뢰; 믿다
honesty|정직함
responsibility|책임
relationship|관계
friendship|우정
community|지역 사회; 공동체
society|사회
culture|문화
tradition|전통
custom|관습
celebration|축하 행사
ceremony|의식, 기념식
generation|세대
childhood|어린 시절
memory|기억
emotion|감정
mood|기분; 분위기
attitude|태도
behavior|행동, 행실
personality|성격
character|성격; 등장인물
quality|품질; 특성
skill|기술, 능력
ability|능력
knowledge|지식
education|교육
subject|과목; 주제
lesson|수업; 교훈
course|강좌, 과정
exam|시험
grade|성적; 학년
degree course|학위 과정
qualification|자격; 자격증
training|훈련, 교육
instruction|지시; 사용 설명
direction|방향; 안내
rule|규칙
law|법
permission|허락
freedom|자유
right away|즉시
in advance|미리
on time|정시에
in time|늦지 않게
by accident|우연히; 실수로
on purpose|일부러
at least|적어도
at most|많아야
instead of|~대신에
even though|~임에도 불구하고
although|비록 ~이지만
however|그러나
therefore|그러므로
unless|~하지 않는 한
whether|~인지 아닌지
while|~하는 동안; 반면에
as soon as|~하자마자
as well as|~뿐만 아니라
according to|~에 따르면
due to|~때문에
depend on|~에 달려 있다; 의지하다
belong to|~에 속하다; ~의 것이다
deal with|다루다; 처리하다
find out|알아내다
give up|포기하다
keep up with|~을 따라가다
run out of|~을 다 써 버리다
take part in|~에 참여하다
look forward to|~을 기대하다
get along with|~와 잘 지내다
put off|미루다
set up|설치하다; 마련하다
figure out|이해하다; 해결 방법을 알아내다
bring up|화제를 꺼내다; 기르다
calm down|진정하다
carry on|계속하다
work out|운동하다; 잘 풀리다
check in|숙박·탑승 수속을 하다
check out|퇴실 수속을 하다
fill in|빈칸을 채우다
application|신청; 지원서
form|양식
service|서비스
facility|시설
equipment|장비
device|기기, 장치
screen|화면
button|버튼
password|비밀번호
account|계정; 계좌
message|메시지
attachment|첨부 파일
connection|연결
signal|신호
battery|배터리
charger|충전기
download|내려받다
upload|올리다, 업로드하다
search|검색하다; 수색
save|저장하다; 절약하다
delete|삭제하다
share|공유하다
record|기록하다
recycle|재활용하다
waste|낭비하다; 폐기물
pollution|오염
environment|환경
energy|에너지
electricity|전기
fuel|연료
resource|자원
transport|운송; 교통수단
population|인구
housing|주거; 주택 공급
neighborhood|동네, 지역
public|공공의; 대중
private|개인의; 사적인
local|지역의
foreign|외국의
international|국제적인
available|이용 가능한; 시간이 되는
convenient|편리한
comfortable|편안한
affordable|가격이 감당할 만한
expensive|비싼
cheap|값싼
valuable|가치 있는
useful|유용한
necessary|필요한
possible|가능한
impossible|불가능한
likely|그럴 가능성이 큰
unlikely|그럴 가능성이 낮은
similar|비슷한
different|다른
common|흔한; 공통의
normal|보통의, 정상적인
special|특별한
ordinary|평범한
simple|간단한
complicated|복잡한
serious|심각한; 진지한
patient|참을성 있는; 환자
polite|예의 바른
rude|무례한
friendly|다정한
shy|수줍어하는
lonely|외로운
proud|자랑스러워하는
worried|걱정하는
disappointed|실망한
surprised|놀란
excited|신이 난
relaxed|느긋한, 편안한
curious|호기심 많은
creative|창의적인
active|활동적인
independent|독립적인
responsible|책임감 있는; 책임이 있는
avoid|피하다
allow|허락하다
accept|받아들이다
refuse|거절하다
offer|제안하다; 제공하다
suggest|제안하다
recommend|추천하다
encourage|격려하다
support|지원하다; 지지
include|포함하다
contain|담고 있다; 포함하다
provide|제공하다
require|필요로 하다; 요구하다
involve|수반하다; 관련시키다
expect|예상하다; 기대하다
realize|깨닫다
notice|알아차리다; 공지
recognize|알아보다; 인정하다
consider|고려하다
compare|비교하다
discuss|논의하다
argue|논쟁하다; 주장하다
complain|불평하다
apologize|사과하다
forgive|용서하다
celebrate|축하하다
organize|정리하다; 조직하다
continue|계속하다
develop|발전하다; 개발하다
increase|증가하다; 늘리다
reduce|줄이다
protect|보호하다
prevent|예방하다; 막다
replace|대체하다; 교체하다
remove|제거하다
solve|해결하다
manage|관리하다; 해내다
""",
"""
agenda|회의 안건
minutes|회의록
meeting room|회의실
conference|학술·업무 회의
seminar|세미나
workshop|실습 중심의 강습회
presentation|발표
proposal|제안서; 제안
quotation|견적서; 견적
estimate|추산; 견적
invoice|대금 청구서
purchase order|구매 주문서
payment|대금 지급; 결제
balance|잔액; 잔고
deposit|보증금; 예금
refund|환불; 환불하다
reimbursement|경비 상환
expense|비용, 경비
budget|예산
revenue|매출액, 수익
profit|이익
loss|손실
fee|수수료; 요금
charge|요금; 청구하다
interest rate|이자율
exchange rate|환율
currency|통화, 화폐
tax|세금
deduction|공제
salary|봉급, 급여
wage|임금, 시급
payroll|급여 지급 명부; 급여 총액
bonus|상여금
benefit|혜택; 복리 후생
insurance|보험
retirement|은퇴; 퇴직
pension|연금
leave of absence|휴직
sick leave|병가
annual leave|연차 휴가
overtime|초과 근무
shift|교대 근무 시간
schedule|일정; 일정을 잡다
deadline|마감일, 기한
extension|기한 연장
delay|지연; 지연시키다
postpone|연기하다
reschedule|일정을 변경하다
confirm|확인하다; 확정하다
confirmation|확인; 확정 통지
reservation|예약
itinerary|여행 일정표
accommodation|숙박 시설
boarding pass|탑승권
departure|출발
arrival|도착
terminal|공항·버스의 터미널
customs|세관; 통관 절차
baggage claim|수하물 찾는 곳
shuttle|정기 왕복 운행 차량
commute|통근하다; 통근
parking permit|주차 허가증
access card|출입 카드
identification|신원 확인; 신분증
security|보안; 경비
maintenance|유지 보수
renovation|보수 공사; 개조
inspection|점검, 검사
installation|설치
operation|운영; 작동
manual|설명서
warranty|품질 보증
defect|결함
malfunction|오작동; 고장
replacement|교체품; 교체
inventory|재고; 재고 목록
stock|재고 물품
warehouse|창고
shipment|배송 물품; 선적
delivery|배송; 납품
dispatch|발송하다; 파견하다
tracking number|배송 조회 번호
supplier|공급업체
vendor|판매업체
manufacturer|제조업체
retailer|소매업체
wholesaler|도매업체
distributor|유통업체
merchandise|상품
product line|제품군
sample|견본, 샘플
packaging|포장; 포장재
quantity|수량
bulk order|대량 주문
out of stock|재고가 없는
in stock|재고가 있는
back order|재고 부족으로 밀린 주문
procurement|물품·서비스의 조달
contract|계약; 계약서
agreement|합의; 계약
clause|계약의 조항
terms and conditions|계약·거래 조건
renewal|갱신
termination|종료; 계약 해지
signature|서명
authorization|권한 부여; 승인
approval|승인
compliance|법규·규정 준수
regulation|규정; 규제
policy|방침; 정책
procedure|절차
guideline|지침
requirement|요건, 필요 조건
confidential|기밀의
mandatory|의무적인
optional|선택 사항인
eligible|자격이 있는
qualified|자격을 갖춘
applicant|지원자
candidate|후보자; 지원자
recruitment|채용
vacancy|공석
position|직위; 일자리
resume|이력서
cover letter|입사 지원 소개서
reference|추천인; 참고 자료
interview|면접; 인터뷰
orientation|신입 안내 교육
probation|수습 기간
promotion|승진; 판촉
transfer|전근; 옮기다
resignation|사직
supervisor|상사, 감독자
colleague|동료
employee|직원, 고용인
employer|고용주
department|부서
headquarters|본사
branch|지점; 지사
subsidiary|자회사
organization|조직; 기관
executive|임원
board of directors|이사회
stakeholder|이해관계자
client|고객; 의뢰인
consumer|소비자
target market|목표 시장
market share|시장 점유율
competitor|경쟁사; 경쟁자
campaign|홍보·판매 활동
advertisement|광고
brochure|안내 책자
catalog|상품 목록, 카탈로그
subscription|정기 구독
membership|회원 자격
loyalty|충성도
feedback|의견, 피드백
inquiry|문의
complaint|불만; 항의
satisfaction|만족
negotiation|협상
partnership|협력 관계
collaboration|공동 작업, 협업
commitment|약속; 전념
priority|우선순위
objective|목표
strategy|전략
performance|실적; 수행 능력
productivity|생산성
efficiency|효율성
capacity|수용량; 생산 능력
output|생산량; 출력
forecast|예측; 전망
quarterly|분기별의
annual|매년의; 연간의
monthly|매달의; 월간의
temporary|임시의
permanent|영구적인; 정규의
flexible|유연한
reliable|믿을 만한
competitive|경쟁력 있는
cost-effective|비용 대비 효과적인
profitable|수익성 있는
prompt|신속한; 지체 없는
overdue|기한이 지난
outstanding|미지급된; 뛰어난
valid|유효한
expire|만료되다
submit|제출하다
attach|첨부하다
enclose|동봉하다
forward|전달하다
notify|알리다, 통지하다
acknowledge|받았음을 알리다; 인정하다
approve|승인하다
authorize|권한을 부여하다; 승인하다
negotiate|협상하다
allocate|배정하다
coordinate|조율하다
delegate|업무·권한을 위임하다
implement|시행하다
monitor|관찰·점검하다
evaluate|평가하다
revise|수정하다
retain|유지하다; 보유하다
reimburse|경비를 상환하다
recruit|채용하다
appoint|임명하다
attend|참석하다
participate|참여하다
conduct|실시하다; 수행하다
facilitate|용이하게 하다; 진행을 돕다
resolve|해결하다
compensate|보상하다
comply with|~을 준수하다
be responsible for|~을 책임지다
on behalf of|~을 대신하여
with regard to|~에 관하여
as of|~부로; ~현재
subject to|~을 조건으로 하는; ~의 적용을 받는
""",
"""
analysis|분석
approach|접근법
argument|논증; 주장
assumption|가정
concept|개념
context|맥락
definition|정의
evidence|증거, 근거
factor|요인
framework|분석의 틀
hypothesis|가설
implication|함의; 예상되는 영향
interpretation|해석
method|방법
methodology|연구 방법론
principle|원칙; 원리
process|과정
research|연구
theory|이론
variable|변수
data|자료, 데이터
dataset|자료 집합
observation|관찰; 관측 결과
experiment|실험
survey|설문 조사
questionnaire|설문지
respondent|설문 응답자
participant|참여자
sample size|표본 크기
population sample|모집단에서 뽑은 표본
control group|대조군
treatment group|처치 집단; 실험군
measurement|측정
indicator|지표
criterion|판단 기준
standard|표준; 기준
scale|척도; 규모
range|범위
distribution|분포
frequency|빈도
proportion|비율
ratio|두 양 사이의 비
percentage|백분율
average|평균
median|중앙값
trend|추세
pattern|유형; 규칙성
variation|변동; 차이
correlation|상관관계
causation|인과관계
association|연관성
relationship between|~사이의 관계
probability|확률; 가능성
uncertainty|불확실성
error|오류; 오차
accuracy|정확성
precision|정밀도; 정확한 표현
reliability|신뢰성; 측정의 일관성
validity|타당성
bias|편향
limitation|한계
constraint|제약
scope|범위
outcome|결과
finding|연구 결과; 발견
conclusion|결론
summary|요약
abstract|논문 초록
introduction|서론; 소개
literature review|선행 연구 검토
citation|인용; 인용 표시
source|출처; 원천
bibliography|참고 문헌 목록
appendix|부록
peer review|동료 전문가 심사
publication|출판; 간행물
journal|학술지
thesis|학위 논문; 중심 주장
dissertation|박사 학위 논문 등 학위 논문
discipline|학문 분야
fieldwork|현장 조사
laboratory|실험실
archive|기록 보관소; 기록 자료
document|문서; 기록하다
historical|역사에 관한
contemporary|동시대의; 현대의
chronological|시간순의
primary|주된; 일차적인
secondary|이차적인; 부차적인
qualitative|질적인; 정성적인
quantitative|양적인; 정량적인
empirical|경험·관찰에 근거한
theoretical|이론적인
experimental|실험의
statistical|통계적인
systematic|체계적인
consistent|일관된
relevant|관련 있는
significant|중요한; 통계적으로 유의한
substantial|상당한
specific|구체적인; 특정한
general|일반적인
explicit|명시적인
implicit|암시된; 내포된
underlying|근저에 있는
complex|복잡한
diverse|다양한
distinct|뚜렷이 다른
equivalent|동등한
approximate|대략적인
random|무작위의
representative|대표성이 있는
observable|관찰 가능한
measurable|측정 가능한
feasible|실행 가능한
applicable|적용 가능한
credible|신뢰할 만한
controversial|논란이 많은
ethical|윤리적인
neutral|중립적인
objective assessment|객관적 평가
subjective|주관적인
critical|비판적인; 매우 중요한
logical|논리적인
coherent|앞뒤가 맞는, 일관성 있는
comprehensive|포괄적인
analyze|분석하다
assess|평가하다
identify|식별하다; 밝혀내다
define|정의하다
derive|이끌어 내다; 유래하다
demonstrate|입증하다; 보여 주다
illustrate|예를 들어 설명하다
indicate|가리키다; 나타내다
imply|암시하다; 수반하다
infer|추론하다
interpret|해석하다
establish|확립하다; 입증하다
investigate|조사하다
examine|자세히 살펴보다
explore|탐구하다
observe|관찰하다
measure|측정하다
calculate|계산하다
classify|분류하다
categorize|범주로 나누다
distinguish|구별하다
differentiate|차이를 구분하다
contrast|대조하다
summarize|요약하다
synthesize|종합하다
formulate|체계적으로 정립하다
propose|제안하다
predict|예측하다
verify|검증하다
validate|타당성을 확인하다
replicate|연구·실험을 반복 재현하다
reproduce|재현하다
cite|인용하다
refer to|~을 가리키다; 언급하다
account for|~을 설명하다; 비율을 차지하다
attribute to|~의 원인으로 돌리다
contribute to|~에 기여하다
result in|~을 초래하다
result from|~에서 비롯되다
consist of|~로 이루어지다
correspond to|~에 해당하다; 부합하다
in contrast|대조적으로
in addition|게다가
for instance|예를 들면
in particular|특히
in terms of|~의 측면에서
to some extent|어느 정도는
on the other hand|다른 한편으로는
as a result|그 결과
nevertheless|그럼에도 불구하고
furthermore|더 나아가
moreover|게다가
whereas|반면에
consequently|그 결과로
subsequently|그 뒤에
ultimately|궁극적으로
initially|처음에는
previously|이전에
respectively|각각
approximately|대략
primarily|주로
relatively|상대적으로
potentially|잠재적으로; 가능성 있게
merely|단지
largely|대체로; 주로
notably|특히; 두드러지게
""",
"""
abstraction|추상화; 추상 개념
ambiguity|모호성; 중의성
analogy|유추; 비유
anomaly|일반적인 양상에서 벗어난 현상
arbitrary|자의적인; 임의의
articulate|생각을 명확히 표현하다
assertion|단언; 주장
autonomy|자율성
benchmark|비교·평가의 기준
causal inference|인과 추론
causal mechanism|인과 기제
cohort|동일한 특성을 공유하는 집단
confounding|교란, 제3의 요인에 의한 혼동
contingent|조건·상황에 달린
counterfactual|실제로 일어나지 않은 상황의 가정
counterargument|반론
counterexample|반례
deductive|연역적인
inductive|귀납적인
epistemic|지식·앎에 관한
falsifiable|반증 가능한
generalizability|일반화 가능성
heterogeneity|이질성, 구성 요소의 다양함
homogeneous|동질적인
identification strategy|인과 효과 등을 식별하는 연구 전략
inherent|본래 갖추어진
intrinsic|내재적인
extrinsic|외재적인
latent|잠재된; 겉으로 드러나지 않은
longitudinal|여러 시점에 걸친; 종단적인
cross-sectional|한 시점의 여러 대상을 비교하는
mediator|매개 요인; 중재자
moderator|조절 요인; 토론 진행자
multivariate|여러 변수를 다루는
null hypothesis|귀무가설
operationalize|개념을 측정 가능한 형태로 정의하다
paradigm|사고·연구의 지배적 틀
parameter|모형의 모수; 설정값
plausibility|그럴듯함; 타당할 가능성
premise|논의의 전제
proposition|명제
proxy|직접 측정 대신 쓰는 대리 지표
robustness|조건 변화에도 결과가 유지되는 성질
spurious|겉으로만 그럴듯한; 허위의
statistical power|통계적 검정력
threshold|문턱값; 기준점
triangulation|여러 자료·방법을 통한 교차 검토
variance|분산
standard deviation|표준편차
confidence interval|신뢰구간
effect size|효과 크기
selection bias|선택 편향
survivorship bias|생존자 편향
regression|회귀 분석; 퇴행
randomization|무작위 배정
replicability|반복 연구에서 결과가 재현되는 성질
reproducibility|같은 자료·절차로 결과를 재현할 수 있음
preregister|연구 계획을 사전에 등록하다
sensitivity analysis|가정 변화에 대한 민감도 분석
systematic review|체계적 문헌 고찰
meta-analysis|여러 연구 결과를 종합하는 메타 분석
consensus|합의; 의견의 일치
divergence|분화; 차이가 벌어짐
convergence|수렴; 서로 가까워짐
discrepancy|서로 맞지 않는 차이
inconsistency|일관성 없음; 불일치
contradiction|모순
paradox|역설
nuance|미묘한 의미·감정의 차이
qualification|주장을 제한하는 조건·단서
caveat|주의할 조건; 유보 사항
concession|논증에서 상대 주장의 일부를 인정함
rebuttal|반박
refutation|논증을 통한 반증·반박
substantiation|근거를 통한 뒷받침
corroboration|독립된 자료에 의한 확인
scrutiny|정밀한 검토
rigor|엄밀성
transparency|투명성
accountability|설명·책임을 질 의무
legitimacy|정당성
equity|형평성
equality|평등; 동등함
disparity|격차
marginalization|주변화, 사회적 배제
stratification|계층화
hierarchy|위계 구조
institution|제도; 기관
governance|의사 결정·통치 체계
jurisdiction|관할권
sovereignty|주권
legislation|입법; 법률
enforcement|법·규칙의 집행
incentive|유인; 장려책
externality|외부 효과
trade-off|하나를 얻을 때 다른 것을 잃는 관계
opportunity cost|기회비용
scarcity|희소성
allocation|배분
redistribution|재분배
aggregate|전체를 합한, 총계의
marginal|추가 한 단위의; 주변적인
elasticity|탄력성
product differentiation|제품 차별화
asymmetric information|정보 비대칭
collective action|집단행동
public good|공공재
common resource|공동 이용 자원
sustainability|지속 가능성
resilience|충격에서 회복하는 능력
vulnerability|취약성
adaptation|환경에 대한 적응
mitigation|피해·위험의 완화
biodiversity|생물 다양성
ecosystem|생태계
habitat|서식지
ecological niche|생태적 지위
succession|이어짐; 생태계의 천이
conservation|보전
degradation|악화; 훼손
depletion|고갈
emission|배출; 배출물
sequestration|탄소 등의 격리·저장
renewable|재생 가능한
finite|한정된
irreversible|되돌릴 수 없는
cumulative|누적되는
exponential|기하급수적인
abrupt|갑작스러운
gradual|점진적인
transient|일시적인
persistent|지속적인; 집요한
pervasive|널리 퍼져 있는
ubiquitous|어디에나 있는
unprecedented|전례 없는
disproportionate|비례에 맞지 않게 큰·작은
negligible|무시할 만큼 작은
salient|두드러진, 눈에 띄는
tentative|잠정적인
provisional|임시의; 잠정적인
definitive|결정적인; 최종적인
equivocal|모호한; 단정하기 어려운
unequivocal|명백한
plausible|그럴듯한
tenable|논리적으로 방어 가능한
untenable|유지·방어하기 어려운
contentious|논쟁을 일으키는
normative|무엇이 바람직한지 판단하는; 규범적인
descriptive|있는 그대로 기술하는
prescriptive|어떻게 해야 하는지 규정하는
reductionist|복잡한 것을 지나치게 단순화하는
holistic|전체를 종합적으로 보는
interdisciplinary|여러 학문 분야를 아우르는
empirically|관찰·실험 자료에 근거하여
arguably|논거를 들어 주장하자면
ostensibly|겉으로 보기에는
purportedly|주장에 따르면
inadvertently|의도치 않게
intrinsically|본질적으로
invariably|변함없이, 언제나
conversely|반대로
nonetheless|그럼에도 불구하고
thereby|그렇게 함으로써
whereby|그것에 의해; 그 방법으로
albeit|비록 ~이기는 하지만
notwithstanding|~에도 불구하고
elucidate|명확하게 설명하다
explicate|자세히 해설하다
disentangle|뒤얽힌 요소를 구분해 풀다
delineate|윤곽·경계를 명확히 설명하다
contextualize|관련 맥락 안에서 설명하다
conceptualize|개념화하다
problematize|당연시된 것을 문제로 검토하다
reconcile|상충하는 내용을 조화시키다
rebut|반박하다
refute|근거를 들어 틀렸음을 보이다
undermine|약화시키다
reinforce|강화하다
substantiate|근거로 뒷받침하다
corroborate|다른 증거로 뒷받침하다
invalidate|무효로 하다; 타당하지 않게 하다
extrapolate|관측 범위를 넘어 추정하다
interpolate|알려진 값 사이를 추정하다
disaggregate|합쳐진 자료를 세분하다
disseminate|정보·지식을 널리 퍼뜨리다
assimilate|흡수하다; 동화하다
accommodate|수용하다; 맞추어 조정하다
entail|필연적으로 수반하다
preclude|불가능하게 하다; 배제하다
constrain|제약하다
attenuate|약화시키다
amplify|증폭시키다
exacerbate|악화시키다
alleviate|완화하다
offset|상쇄하다
outweigh|중요성·영향이 더 크다
supersede|대체하여 자리를 차지하다
constitute|구성하다; ~에 해당하다
encompass|포괄하다
pertain to|~에 관련되다
hinge on|~에 달려 있다
stem from|~에서 비롯되다
give rise to|~을 일으키다
in light of|~을 고려하여
insofar as|~하는 한에서
in the absence of|~이 없는 상황에서
other things being equal|다른 조건이 같다면
""",
]

# Contexts are deliberately authored, rather than copied from dictionaries.
# Key = exact headword; value = (English sentence, natural Korean rendering).
EXAMPLES = {
    "I": ("I live near the park.", "나는 공원 근처에 산다."),
    "these": ("These are my keys.", "이것들은 내 열쇠다."),
    "where": ("Where is your bag?", "네 가방은 어디에 있니?"),
    "under": ("The cat is under the chair.", "고양이가 의자 아래에 있다."),
    "because": ("I am happy because you are here.", "네가 여기 있어서 기쁘다."),
    "three": ("We have three apples.", "우리에게는 사과 세 개가 있다."),
    "family": ("My family eats dinner here.", "우리 가족은 여기서 저녁을 먹는다."),
    "teacher": ("The teacher opens the book.", "선생님이 책을 펼친다."),
    "window": ("Please close the window.", "창문을 닫아 주세요."),
    "water": ("I need a cup of water.", "물 한 잔이 필요하다."),
    "hand": ("Put the pen in your hand.", "펜을 손에 쥐세요."),
    "rain": ("The rain is cold.", "비가 차갑다."),
    "tomorrow": ("We go to school tomorrow.", "우리는 내일 학교에 간다."),
    "short": ("This pencil is short.", "이 연필은 짧다."),
    "new": ("My new bag is blue.", "내 새 가방은 파란색이다."),
    "have": ("Do you have a pen?", "펜이 있나요?"),
    "see": ("I can see a bird in the tree.", "나무에 있는 새가 보인다."),
    "listen": ("Listen to the teacher.", "선생님 말씀을 잘 들으세요."),
    "hear": ("I can hear the train.", "기차 소리가 들린다."),
    "read": ("We read a book at night.", "우리는 밤에 책을 읽는다."),
    "drink": ("I drink milk with breakfast.", "나는 아침을 먹을 때 우유를 마신다."),
    "sleep": ("The cat likes to sleep on my bed.", "고양이는 내 침대에서 자는 것을 좋아한다."),
    "like": ("I like rice and fish.", "나는 밥과 생선을 좋아한다."),
    "need": ("We need a big box.", "우리는 큰 상자가 필요하다."),
    "give": ("Please give this book to her.", "이 책을 그녀에게 주세요."),
    "take": ("Take your bag with you.", "가방을 가지고 가세요."),
    "put": ("Put the cup on the table.", "컵을 탁자 위에 놓으세요."),
    "can": ("I can swim.", "나는 수영할 수 있다."),
    "must": ("You must wash your hands.", "손을 반드시 씻어야 한다."),
    "again": ("Please say your name again.", "이름을 다시 말해 주세요."),
    "Monday": ("Our class starts on Monday.", "우리 수업은 월요일에 시작한다."),
    "January": ("My birthday is in January.", "내 생일은 1월이다."),
    "autumn": ("The park is beautiful in autumn.", "공원은 가을에 아름답다."),
    "minute": ("Please wait for one minute.", "1분만 기다려 주세요."),
    "usually": ("I usually walk to school.", "나는 보통 걸어서 학교에 간다."),
    "never": ("He never drinks coffee at night.", "그는 밤에는 커피를 전혀 마시지 않는다."),
    "before": ("Wash your hands before lunch.", "점심을 먹기 전에 손을 씻으세요."),
    "breakfast": ("We have eggs and bread for breakfast.", "우리는 아침으로 달걀과 빵을 먹는다."),
    "knife": ("Use this knife to cut the tomato.", "이 칼로 토마토를 자르세요."),
    "kitchen": ("My father is cooking in the kitchen.", "아버지는 부엌에서 요리하고 계신다."),
    "floor": ("The library is on the second floor.", "도서관은 2층에 있다."),
    "address": ("Write your address on this paper.", "이 종이에 주소를 쓰세요."),
    "station": ("The bus stops near the station.", "버스는 역 근처에 선다."),
    "price": ("What is the price of this jacket?", "이 재킷의 가격은 얼마인가요?"),
    "ticket": ("I bought a train ticket for Friday.", "금요일 기차표를 샀다."),
    "socks": ("My socks are wet from the rain.", "내 양말이 비에 젖었다."),
    "tired": ("She is tired after work.", "그녀는 일을 마치고 나서 피곤하다."),
    "between": ("The bank is between the hotel and the library.", "은행은 호텔과 도서관 사이에 있다."),
    "in front of": ("Meet me in front of the school.", "학교 앞에서 만나자."),
    "learn": ("I want to learn a new song.", "나는 새로운 노래를 배우고 싶다."),
    "forget": ("Do not forget your umbrella.", "우산을 잊지 마세요."),
    "find": ("I cannot find my phone.", "내 전화기를 찾을 수 없다."),
    "bring": ("Bring your book to class tomorrow.", "내일 수업에 책을 가져오세요."),
    "leave": ("We leave home at eight.", "우리는 8시에 집을 나선다."),
    "return": ("Please return this pen after class.", "수업이 끝나면 이 펜을 돌려주세요."),
    "wear": ("Wear a coat in winter.", "겨울에는 외투를 입으세요."),
    "pay": ("Can I pay with my phone?", "휴대전화로 결제할 수 있나요?"),
    "stay": ("We will stay at this hotel.", "우리는 이 호텔에 묵을 것이다."),
    "turn": ("Turn left at the bank.", "은행에서 왼쪽으로 도세요."),
    "move": ("We will move to a new apartment.", "우리는 새 아파트로 이사할 것이다."),
    "neighbor": ("Our neighbor watered the plants during our trip.", "이웃이 우리가 여행하는 동안 화분에 물을 주었다."),
    "cashier": ("The cashier gave me the wrong change.", "계산원이 거스름돈을 잘못 주었다."),
    "receipt": ("Keep the receipt if you want to return the shoes.", "신발을 반품하려면 영수증을 보관하세요."),
    "discount": ("Students get a discount on museum tickets.", "학생은 박물관 입장권을 할인받는다."),
    "enough": ("We have enough rice for four people.", "네 명이 먹기에 충분한 밥이 있다."),
    "already": ("I have already sent the message.", "나는 이미 메시지를 보냈다."),
    "yet": ("The bus has not arrived yet.", "버스가 아직 도착하지 않았다."),
    "alone": ("She traveled alone for the first time.", "그녀는 처음으로 혼자 여행했다."),
    "until": ("The shop is open until nine.", "그 가게는 9시까지 문을 연다."),
    "since": ("We have lived here since March.", "우리는 3월부터 여기서 살고 있다."),
    "through": ("Walk through the park to reach the station.", "공원을 통과해 걸으면 역에 갈 수 있다."),
    "crosswalk": ("Use the crosswalk to cross this busy road.", "차가 많은 이 길은 횡단보도로 건너세요."),
    "platform": ("Your train leaves from platform three.", "타실 열차는 3번 승강장에서 출발합니다."),
    "luggage": ("Please put your luggage under the seat.", "수하물을 좌석 아래에 넣어 주세요."),
    "temperature": ("The temperature fell below zero last night.", "어젯밤 기온이 영하로 내려갔다."),
    "light": ("This suitcase is light enough to carry upstairs.", "이 여행 가방은 위층까지 들고 갈 수 있을 만큼 가볍다."),
    "full": ("The bus was full, so we waited for the next one.", "버스가 만원이어서 다음 버스를 기다렸다."),
    "fever": ("My daughter has a fever and needs to rest.", "딸이 열이 나서 쉬어야 한다."),
    "appointment": ("I have a dental appointment on Tuesday.", "화요일에 치과 진료 예약이 있다."),
    "prefer": ("I prefer tea to coffee in the evening.", "저녁에는 커피보다 차를 더 좋아한다."),
    "borrow": ("May I borrow your charger until tomorrow?", "충전기를 내일까지 빌려도 될까요?"),
    "lend": ("Could you lend me your umbrella?", "우산을 빌려줄 수 있나요?"),
    "rent": ("We want to rent two bikes for the afternoon.", "우리는 오후 동안 쓸 자전거 두 대를 빌리고 싶다."),
    "pick up": ("I will pick up my sister at the station.", "역에서 여동생을 데리고 올 것이다."),
    "look for": ("We will look for a quiet restaurant.", "우리는 조용한 식당을 찾아볼 것이다."),
    "take off": ("Please take off your shoes at the door.", "문 앞에서 신발을 벗어 주세요."),
    "look after": ("Can you look after my cat this weekend?", "이번 주말에 내 고양이를 돌봐 줄 수 있니?"),
    "get off": ("Get off the bus at the next stop.", "다음 정류장에서 버스에서 내리세요."),
    "throw away": ("Do not throw away the box; we can use it again.", "그 상자는 다시 쓸 수 있으니 버리지 마세요."),
    "look like": ("These clouds look like birds.", "이 구름들은 새처럼 보인다."),
    "advice": ("Her advice helped me choose a suitable course.", "그녀의 조언 덕분에 알맞은 강좌를 골랐다."),
    "opportunity": ("The exchange program gave me an opportunity to live abroad.", "교환 프로그램은 내게 외국에서 살 기회를 주었다."),
    "effort": ("Learning to cook well takes time and effort.", "요리를 잘하려면 시간과 노력이 필요하다."),
    "confidence": ("Speaking with a partner helped build my confidence.", "짝과 말하기를 하면서 자신감이 생겼다."),
    "community": ("The community opened a shared garden beside the library.", "지역 주민들이 도서관 옆에 공동 정원을 만들었다."),
    "permission": ("You need permission to take photos inside the museum.", "박물관 안에서 사진을 찍으려면 허락이 필요하다."),
    "on time": ("The train left on time despite the snow.", "눈이 왔지만 열차는 정시에 출발했다."),
    "in time": ("We arrived in time to catch the last bus.", "우리는 늦지 않게 도착해 막차를 탈 수 있었다."),
    "even though": ("She joined the walk even though it was raining.", "비가 오고 있었지만 그녀는 걷기 모임에 참여했다."),
    "unless": ("We will eat outside unless the weather changes.", "날씨가 달라지지 않으면 밖에서 식사할 것이다."),
    "depend on": ("The travel time will depend on the traffic.", "이동 시간은 교통 상황에 달려 있다."),
    "find out": ("I called the station to find out when the last train leaves.", "막차가 언제 출발하는지 알아보려고 역에 전화했다."),
    "run out of": ("We will run out of milk before breakfast.", "아침을 먹기 전에 우유가 다 떨어질 것 같다."),
    "look forward to": ("I look forward to meeting your family.", "당신의 가족을 만나기를 기대합니다."),
    "put off": ("We put off the picnic because of the storm.", "폭풍 때문에 소풍을 미뤘다."),
    "figure out": ("It took me ten minutes to figure out how the machine works.", "기계 사용법을 알아내는 데 10분이 걸렸다."),
    "work out": ("We work out at the gym twice a week.", "우리는 일주일에 두 번 체육관에서 운동한다."),
    "check in": ("You can check in at the hotel after three.", "호텔 체크인은 3시 이후에 할 수 있다."),
    "application": ("Please send your application before Friday.", "금요일 전까지 지원서를 보내 주세요."),
    "attachment": ("The map is included as an attachment to the email.", "지도는 이메일에 첨부 파일로 들어 있다."),
    "save": ("Save your work before you close the program.", "프로그램을 닫기 전에 작업 내용을 저장하세요."),
    "available": ("A larger room is available on the same floor.", "같은 층에 이용할 수 있는 더 큰 방이 있다."),
    "affordable": ("We are looking for affordable housing near the station.", "우리는 역 근처에서 감당할 만한 가격의 집을 찾고 있다."),
    "likely": ("The roads are likely to be busy this evening.", "오늘 저녁에는 도로가 혼잡할 가능성이 크다."),
    "patient": ("The teacher was patient with students who needed more time.", "선생님은 시간이 더 필요한 학생들을 참을성 있게 기다려 주었다."),
    "avoid": ("Leave early to avoid the busiest traffic.", "가장 혼잡한 교통을 피하려면 일찍 출발하세요."),
    "suggest": ("I suggest taking the train instead of driving.", "운전하는 대신 기차를 타는 것이 좋겠어요."),
    "include": ("The ticket price will include a guidebook.", "입장료에는 안내 책자가 포함될 것이다."),
    "require": ("Does this course require a basic knowledge of English?", "이 강좌를 들으려면 기초 영어 지식이 필요한가요?"),
    "prevent": ("A strong password can help prevent unwanted access.", "강력한 비밀번호는 원치 않는 접근을 막는 데 도움이 된다."),
    "agenda": ("Please add the delivery delay to tomorrow's agenda.", "배송 지연 문제를 내일 회의 안건에 추가해 주세요."),
    "minutes": ("The minutes record the decisions made at the meeting.", "회의록에는 회의에서 내린 결정이 기록되어 있다."),
    "quotation": ("The supplier sent a quotation for two hundred chairs.", "공급업체가 의자 200개에 대한 견적서를 보냈다."),
    "invoice": ("The invoice is due thirty days after delivery.", "청구 대금은 납품 후 30일 이내에 지급해야 한다."),
    "reimbursement": ("Keep your receipts to request travel reimbursement.", "출장비 상환을 신청하려면 영수증을 보관하세요."),
    "budget": ("The renovation must stay within the approved budget.", "보수 공사는 승인된 예산 범위 안에서 진행해야 한다."),
    "revenue": ("Revenue rose, but higher shipping costs reduced profit.", "매출은 늘었지만 배송비 상승으로 이익은 줄었다."),
    "deposit": ("A deposit is required to reserve the conference room.", "회의실을 예약하려면 보증금을 내야 한다."),
    "overtime": ("Staff need approval before working overtime.", "직원은 초과 근무를 하기 전에 승인을 받아야 한다."),
    "deadline": ("The deadline for submitting the proposal is noon on Friday.", "제안서 제출 마감은 금요일 정오다."),
    "itinerary": ("The revised itinerary includes a visit to the factory.", "수정된 출장 일정에는 공장 방문이 포함되어 있다."),
    "customs": ("The shipment is waiting for clearance at customs.", "화물이 세관에서 통관을 기다리고 있다."),
    "maintenance": ("The elevator will be closed for maintenance on Saturday.", "엘리베이터는 토요일에 유지 보수로 운행하지 않는다."),
    "warranty": ("The warranty covers repairs for one year after purchase.", "품질 보증은 구매 후 1년 동안 수리 비용을 보장한다."),
    "inventory": ("We check inventory before placing another order.", "우리는 추가 주문을 하기 전에 재고를 확인한다."),
    "out of stock": ("The smaller model is out of stock until next week.", "작은 모델은 다음 주까지 재고가 없다."),
    "clause": ("This clause allows either party to end the contract.", "이 조항에 따라 어느 쪽 당사자든 계약을 종료할 수 있다."),
    "eligible": ("Employees become eligible for this benefit after six months.", "직원은 6개월이 지나면 이 혜택을 받을 자격이 생긴다."),
    "resume": ("Please attach your resume to the application email.", "지원 이메일에 이력서를 첨부해 주세요."),
    "reference": ("The applicant listed a former supervisor as a reference.", "지원자는 전 직장 상사를 추천인으로 기재했다."),
    "promotion": ("She received a promotion after leading the project.", "그녀는 프로젝트를 이끈 뒤 승진했다."),
    "branch": ("Our new branch opens near the airport next month.", "새 지점은 다음 달에 공항 근처에서 문을 연다."),
    "feedback": ("Customer feedback led us to simplify the order form.", "고객 의견을 반영해 주문 양식을 간소화했다."),
    "forecast": ("The sales forecast has been revised for the next quarter.", "다음 분기 매출 전망이 수정되었다."),
    "outstanding": ("Please settle the outstanding balance by the end of the month.", "이달 말까지 미지급 잔액을 결제해 주세요."),
    "expire": ("Your parking permit will expire at the end of December.", "주차 허가증은 12월 말에 만료될 것이다."),
    "acknowledge": ("Please acknowledge receipt of the updated agreement.", "수정된 계약서를 받았음을 알려 주세요."),
    "allocate": ("We need to allocate more staff to the busiest service desk.", "가장 바쁜 안내 데스크에 직원을 더 배치해야 한다."),
    "comply with": ("All suppliers must comply with the safety requirements.", "모든 공급업체는 안전 요건을 준수해야 한다."),
    "subject to": ("The offer is subject to final budget approval.", "이 제안은 예산의 최종 승인을 조건으로 한다."),
    "assumption": ("The estimate rests on the assumption that demand will remain stable.", "이 추산은 수요가 안정적으로 유지된다는 가정에 기초한다."),
    "evidence": ("The report presents evidence from three independent studies.", "보고서는 독립적인 연구 세 편에서 얻은 근거를 제시한다."),
    "hypothesis": ("The experiment tests the hypothesis that light affects seed growth.", "이 실험은 빛이 씨앗의 성장에 영향을 준다는 가설을 검증한다."),
    "variable": ("Water temperature was the only variable changed in the experiment.", "실험에서 바꾼 변수는 수온뿐이었다."),
    "respondent": ("Each respondent answered the same ten questions.", "응답자는 모두 같은 질문 열 개에 답했다."),
    "control group": ("The control group used the standard teaching materials.", "대조군은 기존의 수업 자료를 사용했다."),
    "median": ("The median income was lower than the average income.", "소득의 중앙값은 평균 소득보다 낮았다."),
    "correlation": ("A correlation between two measures does not establish causation.", "두 측정값 사이의 상관관계가 인과관계를 입증하지는 않는다."),
    "precision": ("Repeated readings were close together, indicating high precision.", "반복 측정값이 서로 가까워 정밀도가 높음을 보여 주었다."),
    "reliability": ("The researchers checked the reliability of the questionnaire.", "연구진은 설문 도구의 신뢰도를 확인했다."),
    "validity": ("The authors questioned the validity of using exam scores to measure creativity.", "저자들은 시험 점수로 창의성을 측정하는 것이 타당한지 의문을 제기했다."),
    "bias": ("Recruiting only volunteers may introduce bias into the sample.", "자원자만 모집하면 표본에 편향이 생길 수 있다."),
    "limitation": ("The small sample size is an important limitation of this study.", "표본 크기가 작다는 점은 이 연구의 중요한 한계다."),
    "abstract": ("Read the abstract before deciding whether the paper is relevant.", "논문이 관련 있는지 판단하기 전에 초록을 읽으세요."),
    "peer review": ("The article was revised after peer review.", "그 논문은 동료 전문가 심사 후 수정되었다."),
    "primary": ("Letters written during the war are primary historical sources.", "전쟁 당시에 쓴 편지는 일차 사료에 해당한다."),
    "qualitative": ("The study used qualitative interviews to explore family experiences.", "이 연구는 가족의 경험을 살펴보기 위해 정성적 면담을 사용했다."),
    "empirical": ("The theory needs support from empirical research.", "이 이론은 경험적 연구의 뒷받침이 필요하다."),
    "significant": ("The difference was statistically significant but small in practical terms.", "그 차이는 통계적으로 유의했지만 실제적인 크기는 작았다."),
    "representative": ("The sample was not representative of the whole city.", "그 표본은 도시 전체를 대표하지 못했다."),
    "subjective": ("The ratings reflect each reader's subjective judgment.", "평점은 각 독자의 주관적 판단을 반영한다."),
    "coherent": ("Each paragraph should contribute to a coherent argument.", "각 문단은 일관된 논증을 구성하는 데 기여해야 한다."),
    "infer": ("We cannot infer a person's motive from this observation alone.", "이 관찰만으로 개인의 동기를 추론할 수는 없다."),
    "distinguish": ("The analysis helps distinguish temporary changes from long-term trends.", "이 분석은 일시적인 변화와 장기 추세를 구별하는 데 도움이 된다."),
    "replicate": ("A second team tried to replicate the experiment with a larger sample.", "다른 연구팀이 더 큰 표본으로 실험을 반복 재현하려 했다."),
    "account for": ("The model does not account for seasonal changes in demand.", "이 모형은 계절에 따른 수요 변화를 설명하지 못한다."),
    "attribute to": ("The increase is difficult to attribute to training alone.", "그 증가의 원인을 훈련 하나로만 돌리기는 어렵다."),
    "whereas": ("The first group improved, whereas the second group showed little change.", "첫 번째 집단은 나아진 반면 두 번째 집단은 변화가 거의 없었다."),
    "respectively": ("The two samples contained forty and sixty participants, respectively.", "두 표본의 참여자는 각각 40명과 60명이었다."),
    "merely": ("The chart shows an association; it does not merely repeat the raw counts.", "그 도표는 단순히 원래의 빈도만 반복해서 보여 주는 것이 아니라 연관성을 보여 준다."),
    "ambiguity": ("The ambiguity of the question made the responses difficult to compare.", "질문이 모호해서 응답을 비교하기 어려웠다."),
    "anomaly": ("The unusually high reading was treated as an anomaly pending further checks.", "유난히 높은 측정값은 추가 점검을 기다리는 동안 이례적인 값으로 취급되었다."),
    "confounding": ("Differences in prior education may cause confounding in this comparison.", "이 비교에서는 이전 교육 수준의 차이로 교란이 생길 수 있다."),
    "counterfactual": ("The counterfactual asks what would have happened without the policy.", "그 반사실적 가정은 정책이 없었다면 무슨 일이 일어났을지를 묻는다."),
    "falsifiable": ("A useful scientific hypothesis should make a falsifiable prediction.", "유용한 과학적 가설은 반증 가능한 예측을 제시해야 한다."),
    "generalizability": ("The use of one school limits the generalizability of the findings.", "학교 한 곳만 조사했기 때문에 연구 결과의 일반화 가능성이 제한된다."),
    "longitudinal": ("The longitudinal study followed the same families for ten years.", "그 종단 연구는 같은 가족들을 10년 동안 추적했다."),
    "operationalize": ("The researchers operationalize participation as the number of meetings attended.", "연구진은 참여도를 참석한 회의 횟수로 측정하도록 정의한다."),
    "proxy": ("Electricity use served as a proxy for industrial activity.", "전력 사용량은 산업 활동의 대리 지표로 쓰였다."),
    "confidence interval": ("The wide confidence interval indicates substantial uncertainty in the estimate.", "넓은 신뢰구간은 추정값의 불확실성이 상당함을 보여 준다."),
    "selection bias": ("Excluding people without internet access can create selection bias.", "인터넷 접속이 불가능한 사람을 제외하면 선택 편향이 생길 수 있다."),
    "replicability": ("Independent follow-up studies provide evidence about replicability.", "독립적인 후속 연구는 결과의 반복 재현 가능성을 판단할 근거를 제공한다."),
    "reproducibility": ("Sharing the code and data makes reproducibility easier to assess.", "코드와 자료를 공개하면 같은 결과를 재현할 수 있는지 평가하기 쉬워진다."),
    "sensitivity analysis": ("The sensitivity analysis checked whether the conclusion changed under different assumptions.", "민감도 분석으로 가정을 바꿨을 때 결론이 달라지는지 확인했다."),
    "caveat": ("The recommendation comes with a caveat: the evidence covers only short-term outcomes.", "이 권고에는 근거가 단기 결과에만 한정된다는 유보 사항이 있다."),
    "concession": ("The author makes a concession before defending the main claim.", "저자는 핵심 주장을 옹호하기 전에 상대 주장의 일부를 인정한다."),
    "corroboration": ("The witness account requires corroboration from independent records.", "목격자의 진술은 독립적인 기록으로 확인할 필요가 있다."),
    "equity": ("The policy addresses equity by providing extra support where needs are greater.", "그 정책은 필요가 더 큰 곳에 추가 지원을 제공해 형평성을 추구한다."),
    "externality": ("Air pollution is a negative externality of some manufacturing processes.", "대기 오염은 일부 제조 공정에서 발생하는 부정적 외부 효과다."),
    "trade-off": ("There is a trade-off between collecting more detail and protecting privacy.", "더 자세한 정보를 수집하는 것과 개인정보를 보호하는 것 사이에는 상충 관계가 있다."),
    "public good": ("A public good is difficult to withhold from nonpayers and can be shared without being used up.", "공공재는 대가를 내지 않은 사람을 배제하기 어렵고 함께 이용해도 소진되지 않는다."),
    "resilience": ("The city improved flood resilience by restoring wetlands.", "그 도시는 습지를 복원해 홍수에 대한 회복력을 높였다."),
    "sequestration": ("The study estimates carbon sequestration in restored coastal wetlands.", "그 연구는 복원된 해안 습지에 저장되는 탄소의 양을 추산한다."),
    "succession": ("Ecological succession changed the abandoned field into young woodland.", "생태 천이가 진행되면서 버려진 들판이 어린 숲으로 바뀌었다."),
    "tentative": ("The authors describe the conclusion as tentative because the sample is small.", "저자들은 표본이 작기 때문에 결론이 잠정적이라고 설명한다."),
    "normative": ("A claim about what governments ought to do is normative.", "정부가 무엇을 해야 하는지에 관한 주장은 규범적이다."),
    "ostensibly": ("The rule was ostensibly neutral, but its effects differed across groups.", "그 규칙은 겉으로는 중립적이었지만 집단별로 미치는 영향은 달랐다."),
    "refute": ("One clear counterexample can refute a universal claim.", "명확한 반례 하나가 보편적인 주장을 반증할 수 있다."),
    "extrapolate": ("It is risky to extrapolate a short-term trend far into the future.", "단기 추세를 먼 미래까지 연장해 추정하는 것은 위험하다."),
    "outweigh": ("The authors ask whether the public benefits outweigh the financial costs.", "저자들은 공공의 이익이 재정적 비용보다 큰지 묻는다."),
    "insofar as": ("The argument is persuasive insofar as its central assumption holds.", "그 논증은 핵심 가정이 성립하는 한에서 설득력이 있다."),
    "other things being equal": ("Other things being equal, a larger sample reduces sampling uncertainty.", "다른 조건이 같다면 표본이 클수록 표집에 따른 불확실성이 줄어든다."),
}


def validate_cloze(term: str, example: str) -> str:
    """Keep each example usable by the English review in graded-practice.js."""
    # Possessives, contractions and compounds are not standalone answers.
    pattern = rf"(?<![\w'’-]){re.escape(term)}(?![\w'’-])"
    masked, count = re.subn(pattern, "＿＿", example, flags=re.I)
    if count != 1:
        raise ValueError(f"Expected one standalone {term!r}, found {count} in {example!r}")
    # Avoid giving away 'shirt' in 'T-shirt' or 'agree' in 'disagree'.
    # A shorter answer like 'he' naturally occurs inside 'the'.
    if len(term) >= 3 and term.casefold() in masked.casefold():
        raise ValueError(f"Answer {term!r} still visible in {masked!r}")
    return masked


def build() -> list[list[list[str]]]:
    tiers: list[list[list[str]]] = []
    seen: dict[str, int] = {}
    examples = EXAMPLES.copy()
    # Reuse only original local content with the same taught sense. These three
    # local entries teach a different sense or part of speech and are excluded.
    incompatible_core_senses = {"connection", "save", "counterfactual"}
    for line in (ROOT / "site" / "core-en.js").read_text(encoding="utf-8").splitlines():
        if line.count("|") != 5 or line.strip().startswith("const "):
            continue
        term, _meaning, gap, _probe, translation, _probe_translation = line.split("|")
        if term not in incompatible_core_senses and "___" in gap:
            examples.setdefault(term, (gap.replace("___", term), translation))
    context_path = ROOT / "tools" / "graded_en_contexts.tsv"
    authored = set()
    for num, line in enumerate(context_path.read_text(encoding="utf-8").splitlines(), start=1):
        if not line.strip() or line.startswith("#"):
            continue
        term, example, translation = line.split("|")
        if term in examples:
            raise ValueError(f"{context_path.name}:{num} duplicates the source for {term!r}")
        authored.add(term)
        examples[term] = (example, translation)
    for level, block in enumerate(VOCABULARY):
        rows = []
        for line in block.strip().splitlines():
            term, meaning = line.split("|", 1)
            term, meaning = term.strip(), meaning.strip()
            key = term.casefold()
            if key in seen:
                # A deliberate sense split is allowed only when annotated here.
                if term != "qualification":
                    raise ValueError(f"Duplicate {term!r} in levels {seen[key]} and {level}")
                # Keep the basic noun and distinguish the advanced rhetorical sense.
                term = "qualification of a claim"
                key = term.casefold()
            seen[key] = level
            row = [term, meaning, ""]
            if term in examples:
                row.extend(examples[term])
            rows.append(row)
        tiers.append(rows)
    unused = authored.difference(r[0] for group in tiers for r in group)
    if unused:
        raise ValueError(f"Unmatched English context: {sorted(unused)}")
    prompts: dict[tuple[str, str], str] = {}
    assert len(tiers) == 7
    assert sum(map(len, tiers)) >= 1400
    assert all(len(rows) >= 190 for rows in tiers)
    assert all(len(r) in (3, 5) and r[0] and r[1] and r[2] == "" for rows in tiers for r in rows)
    assert all(re.fullmatch(r"[A-Za-z][A-Za-z ,'-]*", r[0]) for rows in tiers for r in rows)
    for level, rows in enumerate(tiers):
        missing = [r[0] for r in rows if len(r) != 5]
        assert not missing, (level, missing)
        for row in rows:
            assert "___" not in row[3], row[0]
            assert row[3].strip() and row[4].strip(), row[0]
            assert re.search(r"[가-힣]", row[4]), row[0]
            masked = validate_cloze(row[0], row[3])
            # Distinct full sentences can still yield the same blank. A learner
            # should not need to guess which card "Where is my ___?" came from.
            for kind, text in (("example", row[3]), ("translation", row[4]), ("cloze", masked)):
                key = (kind, re.sub(r"[\W_]+", "", text.casefold()))
                if key in prompts:
                    raise ValueError(f"Repeated {kind} for {row[0]!r} and {prompts[key]!r}: {text}")
                prompts[key] = row[0]
    return tiers


def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--check", action="store_true", help="Verify both files without writing them.")
    args = parser.parse_args()

    def emit(path: Path, text: str) -> None:
        if args.check:
            if not path.exists() or path.read_text(encoding="utf-8") != text:
                raise SystemExit(f"Stale {path.name}. Run python tools/build_graded_en.py")
        else:
            path.write_text(text, encoding="utf-8", newline="\n")

    tiers = build()
    header = "/* Original editorial EN vocabulary. Generated by tools/build_graded_en.py.\n" \
        "   Teaching tiers are approximate; not an official CEFR, TOEIC or TOEFL list.\n" \
        "   Provenance: docs/vocab-en.md and vocab-licenses/ORIGINAL-GRADED-EN.txt. */\n"
    output = header + "window.StudyVocabEN = " + json.dumps(tiers, ensure_ascii=False, indent=2) + ";\n"
    target = ROOT / "site" / "graded-en.js"
    emit(target, output)
    audit = {
        "dataset": "StudyVocabEN", "provenance": "Original project-authored editorial compilation",
        "official_exam_list": False, "externally_validated_cefr": False,
        "total": sum(map(len, tiers)),
        "levels": [{"index": i, "name": LEVEL_NAMES[i], "entries": len(rows),
                    "context_examples": sum(len(r) == 5 for r in rows)} for i, rows in enumerate(tiers)],
        "unique_headwords_casefolded": len({r[0].casefold() for rows in tiers for r in rows}),
        "entries_with_context": sum(len(r) == 5 for rows in tiers for r in rows),
        "distinct_context_pairs": len({(r[3], r[4]) for rows in tiers for r in rows}),
        "distinct_cloze_prompts": len({validate_cloze(r[0], r[3]) for rows in tiers for r in rows}),
        "local_original_sources": ["tools/build_graded_en.py", "tools/graded_en_contexts.tsv", "site/core-en.js"],
        "example_policy": "Original English sentence with original Korean translation for every entry",
    }
    emit(ROOT / "site" / "vocab-licenses" / "GRADED-EN-AUDIT.json",
         json.dumps(audit, ensure_ascii=False, indent=2) + "\n")
    if args.check:
        print("GRADED_EN_SOURCE_OK", audit["total"], "contexts, prompts and translations")
        return
    # ASCII-escaped stdout also works in Windows subprocesses using cp949.
    # The distributed JavaScript and audit file remain readable UTF-8.
    print(json.dumps(audit, ensure_ascii=True, indent=2))


if __name__ == "__main__":
    main()
