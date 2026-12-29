// Local campaign-only checks: no accounts, browser profiles, network or deployment.
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
import worker from '../server/worker.mjs';

const read = file => readFileSync(new URL('../'+file,import.meta.url),'utf8');
const elements = Object.fromEntries(['channel','destination','output','status','copy'].map(id=>[id,{}]));
elements.channel.value='youtube,social,profile';
elements.destination.value='flash-ja';
vm.runInNewContext(read('site/share/share.js'),{URL,document:{querySelector:id=>elements[id.slice(1)]},navigator:{}});
assert.equal(elements.output.value,'https://study.studioyeolmae.com/?lang=ja&utm_source=youtube&utm_medium=social&utm_campaign=flash-ja&utm_content=profile#flash');
elements.destination.value='basics-en'; elements.destination.onchange();
assert.equal(elements.output.value,'https://study.studioyeolmae.com/?lang=en&utm_source=youtube&utm_medium=social&utm_campaign=basics-en&utm_content=profile#basics');
for(const [tag,lang] of [['english','en'],['jlpt','ja']]){
  elements.destination.value=tag; elements.destination.onchange();
  assert.equal(elements.output.value,`https://study.studioyeolmae.com/?lang=${lang}&utm_source=youtube&utm_medium=social&utm_campaign=${tag}&utm_content=profile`);
}
elements.channel.value='qr,print,poster'; elements.destination.value='picture-ja'; elements.destination.onchange();
assert.equal(elements.output.value,'https://study.studioyeolmae.com/?lang=ja&utm_source=qr&utm_medium=print&utm_campaign=picture-ja&utm_content=poster#picturecards');
elements.destination.value='launch'; elements.destination.onchange();
assert.equal(elements.output.value,'https://study.studioyeolmae.com/?utm_source=qr&utm_medium=print&utm_campaign=launch&utm_content=poster');
for(const value of ['youtube,social,profile','flash-ja','basics-en','qr,print,poster']) assert.ok(read('site/share/index.html').includes(`value="${value}"`));

for(const campaign of ['flash-ja','basics-en']) {
  const sent=[]; let clean;
  const href=`https://study.studioyeolmae.com/?lang=ja&utm_source=youtube&utm_medium=social&utm_campaign=${campaign}&utm_content=profile#flash`;
  const context={URL,location:{protocol:'https:',href},navigator:{},history:{state:null,replaceState:(...args)=>clean=args[2]},fetch:(url,options)=>{sent.push({url,options});return Promise.resolve();}};
  vm.runInNewContext(read('site/campaign.js'),context);
  assert.equal(clean,'/?lang=ja#flash');
  assert.equal(sent.length,1);
  assert.deepEqual(JSON.parse(sent[0].options.body),{source:'youtube',medium:'social',campaign,content:'profile'});
  assert.equal(sent[0].options.credentials,'omit');
  context.navigator.globalPrivacyControl=true;
  vm.runInNewContext(read('site/campaign.js'),context);
  assert.equal(sent.length,1);
}
const stored=[];
const env={DB:{prepare:sql=>({bind:(...values)=>({run:async()=>{stored.push({sql,values});}})})}};
async function visit(tags,extra={}) {
  return worker.fetch(new Request('https://study.studioyeolmae.com/api/campaign-visit',{method:'POST',headers:{Origin:'https://study.studioyeolmae.com','Content-Type':'application/json',...extra},body:JSON.stringify(tags)}),env);
}
for(const campaign of ['flash-ja','basics-en']) {
  const tags={source:'youtube',medium:'social',campaign,content:'profile'};
  assert.equal((await visit(tags)).status,204);
  assert.deepEqual(stored.at(-1).values,['youtube','social',campaign,'profile']);
  assert.equal((await visit(tags,{'DNT':'1'})).status,204);
  assert.equal((await visit({...tags,source:'private-person'})).status,400);
}
assert.equal(stored.length,2);
assert.ok(stored.every(({sql})=>sql.includes('campaign_visits')&&!sql.includes('learners')));
console.log('CAMPAIGN_UNIT_OK new destinations, YouTube profile, query order, existing QR, privacy and worker allowlist');
