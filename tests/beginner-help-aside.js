// Start an isolated local server on port 8901, then run this file with aside repl --file.
const base='http://127.0.0.1:8901/';
const assert=(condition,message)=>{if(!condition)throw new Error(message);};
await openTab(base+'?lang=en#home');
console.log((await snapshot(page,{interactive:true})).tree);
// Reset only this local QA origin's learning fixture, never a deployed site.
await page.evaluate(()=>{localStorage.removeItem('malssi-garden-v2');sessionStorage.removeItem('malssi-active-profile');});
await page.setViewportSize({width:320,height:740});
const checked=[];
for(const [language,courseId] of [['en','english'],['ko','korean'],['ja','japanese']]){
  await page.goto(base+'?lang='+language+'#home');
  await page.waitForLoadState('networkidle');
  console.log((await snapshot(page,{interactive:true})).diff);
  await page.locator('[data-action="start"]').click();
  console.log((await snapshot(page,{interactive:true})).diff);
  for(let position=0;position<3;position++){
    await page.waitForFunction(()=>document.querySelector('[data-answer]'));
    const info=await page.evaluate(()=>{
      const db=JSON.parse(localStorage.getItem('malssi-garden-v2')),p=db.profiles.find(p=>p.id===db.active)||db.profiles[0],r=p.run;
      const q=window.MALSSI_COURSES.flatMap(c=>c.levels.flatMap(l=>l.items)).find(q=>q.id===r.queue[r.position]);
      return {run:r,question:q,answered:p.answered};
    });
    assert(info.run.queue.length===3 && info.run.practice.shortRound,'Three-question practice route');
    assert(await page.locator('.question-meta').innerText().then(t=>t.includes((position+1)+' / 3')),'Visible short-round position');
    const shouldIntroduce=language==='en'||position===0;
    assert(await page.locator('.lesson-example').count()===(shouldIntroduce?1:0),'Introduce first concept without repetition');
    if(info.question.id==='english-2')assert(await page.locator('.lesson-example').innerText().then(t=>t.includes('I am happy.')),'The English concept has an independent complete example');
    await page.locator('.question-help summary').click();
    console.log((await snapshot(page,{interactive:true})).diff);
    assert(await page.locator('.question-help').innerText().then(t=>t.includes(info.question.lessonHelp.hint)),'Problem-specific requested help');
    const afterHelp=await page.evaluate(()=>JSON.parse(localStorage.getItem('malssi-garden-v2')).profiles[0].answered);
    assert(afterHelp===info.answered,'Opening help does not count as an answer');
    assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),'320px layout has no overflow');
    const correctIndex=info.run.options.indexOf(info.question.options[0]);
    const index=position===0 ? (correctIndex+1)%4 : info.question.id==='english-2'?info.run.options.indexOf('are'):correctIndex;
    await page.locator('[data-answer]').nth(index).click();
    await page.waitForFunction(()=>document.querySelector('.answer-feedback'));
    console.log((await snapshot(page,{interactive:true})).diff);
    const expectedNote=info.question.lessonHelp.choiceNotes[info.run.options[index]];
    if(index!==correctIndex){
      assert(await page.locator('.choice-explanation').innerText()===expectedNote,'Feedback explains the selected wrong option');
      assert(await page.locator('.feedback-example').count()===1,'Wrong answer revisits the independent example');
    }
    if(info.question.id==='english-2')assert(await page.locator('.answer-feedback').innerText().then(t=>t.includes('You are kind.')),'are receives its own explanation');
    if(position===2)assert(await page.locator('[data-action="next"]').innerText().then(t=>t.includes('한 판 마치기')),'Final action ends the round');
    await page.locator('[data-action="next"]').click();
    console.log((await snapshot(page,{interactive:true})).diff);
  }
  assert(await page.getByRole('heading',{name:'한 판 마쳤어요'}).isVisible(),'Result after exactly three answers');
  checked.push({language,courseId,questions:3});
}
console.log(JSON.stringify({result:'BEGINNER_HELP_BROWSER_OK',checked},null,2));
await closeTab(page);
