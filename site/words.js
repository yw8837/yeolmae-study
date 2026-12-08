/* Each line is an original word, its sense here, and a sentence with one gap. */
(() => {
  const units = [
    [
      "첫 단어",
      "집에서 만나는 말",
      `
book|책|I read a ___ before bed.
water|물|I drink ___ when I feel thirsty.
bread|빵|We buy fresh ___ at the bakery.
milk|우유|Please pour the ___ over my cereal.
apple|사과|I cut the red ___ in half.
rice|쌀밥|We eat ___ with soup.
egg|달걀|She cracks an ___ into the pan.
chair|의자|Pull up a ___ and sit with us.
table|탁자|Put your cup on the ___.
door|문|Please close the ___ when you leave.
window|창문|Open the ___ to let in some air.
key|열쇠|Use this ___ to open the door.
bag|가방|I keep my books in my ___.
bed|침대|I make my ___ every morning.
clock|시계|The ___ on the wall says nine.
shoe|신발 한 짝|My left ___ is wet.
hat|모자|Wear a ___ to keep the sun off your head.
hand|손|Raise your ___ if you know the answer.
eye|눈|Close one ___ and look through the camera.
nose|코|I smell the soup with my ___.
ear|귀|She held the phone to her ___.
tree|나무|A bird built a nest in the ___.
rain|비|Take an umbrella because we expect ___.
sun|태양|The ___ rises in the east.
cat|고양이|My ___ purrs when I stroke its fur.
dog|개|The ___ barks at the door.
fish|물고기|We saw a ___ swimming in the pond.
school|학교|The children go to ___ to learn.
friend|친구|I play with my ___ after school.
family|가족|My parents and sister are my ___.
`,
    ],
    [
      "기초",
      "하루 일과와 동작",
      `
wake|잠에서 깨다|I ___ up at seven every morning.
wash|씻다|Please ___ your hands before dinner.
brush|솔질하다|I ___ my teeth twice a day.
carry|들고 가다|Can you ___ this box upstairs?
choose|고르다|You may ___ one dessert from the menu.
cook|요리하다|We ___ dinner together on Sundays.
cut|자르다|Please ___ the paper with scissors.
draw|그리다|Can you ___ a picture of your house?
drink|마시다|Remember to ___ some water after your run.
drive|운전하다|Can you ___ the car to the station?
find|찾아내다|I cannot ___ my keys anywhere.
finish|끝내다|Please ___ your homework before dinner.
forget|잊다|Do not ___ to bring your ticket.
give|주다|Please ___ the note to your teacher.
hear|듣다|Can you ___ the bell from here?
help|돕다|Could you ___ me lift this bag?
keep|보관하다|I ___ my passport in this drawer.
learn|배우다|We ___ a new song in class each week.
leave|떠나다|We ___ home at eight to catch the bus.
meet|만나다|Let's ___ outside the library at noon.
open|열다|Turn the handle to ___ the gate.
read|읽다|I like to ___ stories aloud.
send|보내다|Please ___ me a message when you arrive.
share|나누다|Let's ___ the last slice of cake.
sleep|자다|Babies often ___ during the day.
speak|말하다|Can you ___ a little more slowly?
start|시작하다|We ___ the game when the whistle blows.
wait|기다리다|Please ___ here until your name is called.
walk|걷다|We ___ to school instead of taking the bus.
write|쓰다|Please ___ your name at the top of the page.
`,
    ],
    [
      "초중급",
      "여행과 약속",
      `
appointment|예약된 약속|I have a dental ___ at three.
available|이용할 수 있는|Is a window seat still ___?
borrow|빌리다|May I ___ your umbrella until tomorrow?
cancel|취소하다|We had to ___ the trip because of the storm.
change|거스름돈|Here is your ___ and your receipt.
crowded|붐비는|The bus was so ___ that we had to stand.
delay|지연|Snow caused a two-hour ___ at the airport.
departure|출발|The screen shows the ___ time of our train.
direction|방향|Which ___ should I walk to reach the port?
entrance|입구|We met at the main ___ to the museum.
fare|승차 요금|The bus ___ includes one transfer.
guest|손님|Each hotel ___ receives a room key.
journey|여정|The train ___ through the hills took four hours.
local|현지의|Ask a ___ guide about the neighborhood.
luggage|수하물|Passengers collected their ___ after the flight.
map|지도|The ___ shows every street in town.
nearby|가까운 곳에|The bus stop is ___, just around the corner.
platform|승강장|Our train leaves from ___ six.
receipt|영수증|Keep the ___ in case you return the shoes.
refund|환불금|The store gave me a full ___ for the broken lamp.
rent|돈을 내고 빌리다|We plan to ___ a car for two days.
reserve|예약하다|I'd like to ___ a table for four.
route|경로|This bus ___ passes the library.
schedule|시간표|Check the train ___ before you leave.
suitcase|여행 가방|My clothes fit in one small ___.
transfer|갈아타다|We need to ___ to the green line at City Hall.
return|돌려주다|Please ___ the library books by Friday.
include|포함하다|Does the ticket price ___ lunch?
request|요청하다|Passengers may ___ a vegetarian meal.
confirm|확인하다|Please ___ your arrival time by email.
`,
    ],
    [
      "중급",
      "일과 학업",
      `
accurate|정확한|Check the totals to make sure the figures are ___.
adjust|조정하다|You can ___ the chair height with this lever.
annual|매년 열리는|The ___ festival takes place every October.
apply|지원하다|You can ___ for the job through our website.
approve|승인하다|The manager must ___ each expense claim.
arrange|준비하다|Could you ___ a meeting with the supplier?
assign|배정하다|The coach will ___ a partner to each player.
assume|가정하다|For this calculation, ___ that the speed stays constant.
attend|참석하다|All new staff must ___ the safety session.
aware|알고 있는|Were you ___ of the change in opening hours?
balance|잔액|My bank ___ fell after I paid the rent.
budget|예산|The repair costs more than our entire ___.
compare|비교하다|Let's ___ the prices at both stores.
conduct|수행하다|The researchers will ___ a survey next week.
deadline|마감 시한|All entries must arrive before the ___.
deliver|배달하다|Can you ___ the parcel to my office?
estimate|추정하다|Can you ___ how many tiles we need?
evidence|근거|The claim needs more ___ to support it.
expand|확장하다|They plan to ___ the shop into the room next door.
improve|개선하다|Regular practice can ___ your handwriting.
issue|쟁점|The main ___ is who will pay for repairs.
maintain|유지하다|The thermostat helps ___ a steady temperature.
notice|공지문|A ___ on the door lists the new opening hours.
option|선택지|Taking the ferry is another ___.
policy|방침|The school's attendance ___ allows two absences.
progress|진척|We check our ___ at the end of each week.
reduce|줄이다|Turning off unused lights can ___ costs.
require|요구하다|These machines ___ regular maintenance.
respond|응답하다|Please ___ to the invitation by Friday.
submit|제출하다|You must ___ the form before noon.
`,
    ],
    [
      "고급",
      "논리와 자료 해석",
      `
allocate|할당하다|The board will ___ half the funds to repairs.
anticipate|예상하다|The operators did not ___ such a sudden rise in demand.
apparent|겉으로 보이는|The ___ improvement vanished when the data were corrected.
attribute|원인을 돌리다|Some residents ___ the noise to the new bridge.
bias|편향|Recruiting only volunteers may introduce selection ___.
coherent|일관성 있는|The editor linked the fragments into a ___ narrative.
compensate|보완하다|Extra insulation can ___ for the thin outer wall.
conceal|감추다|The average may ___ differences between groups.
constraint|제약|Time was the main ___ on the field survey.
contradict|모순되다|The two witness accounts ___ each other on the date.
correlate|상관관계를 보이다|Higher scores often ___ with more hours of practice.
credible|신빙성 있는|The committee sought a ___ explanation for the discrepancy.
derive|도출하다|We can ___ an estimate from the measurements.
detect|감지하다|The sensor can ___ a slight change in pressure.
distort|왜곡하다|An uneven lens may ___ the shape of an object.
emerge|드러나다|A clearer pattern began to ___ from the interviews.
exclude|제외하다|The survey rules ___ anyone under eighteen.
fluctuate|오르내리다|Vegetable prices tend to ___ with the seasons.
infer|추론하다|We can ___ the season from the clothing in the photograph.
interpret|해석하다|Two readers may ___ the same line differently.
justify|정당화하다|One unusual result cannot ___ a change in policy.
mechanism|작동 원리|The report explains the ___ by which the filter traps salt.
offset|상쇄하다|Lower fuel use could ___ the higher purchase price.
persist|지속되다|The smell may ___ for several days after painting.
predict|예측하다|The model uses rainfall to ___ crop yields.
retain|유지하다|Some materials ___ heat long after sunset.
revise|수정하다|We need to ___ the estimate in light of new measurements.
sample|표본|The researchers selected a random ___ of fifty households.
sustain|지탱하다|The shallow soil cannot ___ such a large tree.
verify|검증하다|A second team will ___ the measurements independently.
`,
    ],
    [
      "최상급",
      "반론과 한정 표현",
      `
ambiguous|둘 이상으로 해석되는|The wording is ___ because either date could be the deadline.
anomaly|이례적인 값|One unusually large reading stood out as an ___.
arbitrary|자의적인|The cutoff seems ___ because no rationale is given for choosing it.
attenuate|약화시키다|Several layers of fabric can ___ the sound.
caveat|단서 조항|The offer came with one ___ concerning delivery times.
circumstantial|정황에 근거한|The case rests on ___ evidence rather than a direct observation.
concede|인정하다|Even the critics ___ that the repair was effective.
confound|혼동을 일으키다|Age differences could ___ the comparison between the groups.
contingent|조건에 달린|Approval is ___ on an independent inspection.
converge|수렴하다|The two estimates ___ as the sample size increases.
corroborate|다른 증거로 뒷받침하다|The dated receipts ___ the witness's account.
defensible|근거를 들어 옹호할 수 있는|Given the limited evidence, a range is more ___ than a single figure.
delimit|경계를 정하다|The agreement uses the old riverbed to ___ the survey area.
discrete|개별적으로 나뉜|The dial has six ___ settings with no positions in between.
disparity|격차|The pooled average conceals a large ___ between districts.
elicit|이끌어 내다|A neutral question may ___ a more detailed reply.
empirical|관찰이나 실험에 근거한|The theory still lacks ___ support from field measurements.
equivocal|단정하기 어려운|The test result was ___ and the team repeated the procedure.
extrapolate|범위 밖까지 추정하다|It is risky to ___ a short trend a century into the future.
feasible|실행 가능한|We need to decide whether the proposal is technically ___.
implicit|암묵적인|The calculation relies on an ___ assumption about demand.
inherent|본래 내재한|Some uncertainty is ___ in every measurement.
negligible|무시할 만한|The change was ___ compared with the instrument's margin of error.
plausible|그럴듯한|The author offers a ___ explanation but supplies no direct evidence.
preclude|가능성을 막다|The narrow doorway would ___ the use of a wide trolley.
reconcile|조화시키다|Can we ___ these two apparently conflicting accounts?
replicate|재현하다|The second lab tried to ___ the original experiment.
subtle|미묘한|The editor noticed a ___ shift in the speaker's attitude.
tentative|잠정적인|The estimate remains ___ until the final count is available.
undermine|약화하다|Missing receipts ___ confidence in the total reported.
`,
    ],
  ];
  const levels = units.map(([name, title, text]) => {
    const entries = text
      .trim()
      .split(/\r?\n/)
      .map((s) => s.split("|"));
    const recognition = [],
      recall = [];
    entries.forEach(([word, meaning, gap], i) => {
      const sentence = gap.replace("___", word);
      const explain = word + " (" + meaning + "). " + sentence;
      const base = "word-" + word;
      recognition.push({
        id: base + "-meaning",
        prompt: "문장에서 " + word + "의 뜻은?",
        context: sentence,
        pronunciation: sentence,
        options: [0, 3, 8, 17].map(
          (delta) => entries[(i + delta) % entries.length][1],
        ),
        explain,
      });
      recall.push({
        id: base + "-recall",
        kind: "type",
        prompt: "빈칸에 들어갈 영단어를 써 보세요.",
        context: gap + "\n뜻: " + meaning,
        model: word,
        pronunciation: sentence,
        explain,
      });
    });
    // Teach five in context, then retrieve them without seeing the answer.
    const items = [];
    for (let i = 0; i < entries.length; i += 5)
      items.push(...recognition.slice(i, i + 5), ...recall.slice(i, i + 5));
    return { name, title, items };
  });
  window.MALSSI_COURSES.push({
    id: "vocab",
    name: "영어 어휘 문제",
    lang: "en-US",
    description: "생활 단어부터 논증 어휘까지, 뜻과 철자를 함께 익혀요.",
    levels,
  });
})();
