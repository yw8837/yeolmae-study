// Exercise the real worker and SQL schema with an in-memory D1-compatible adapter.
// Only the external identity provider is mocked; no real accounts or network are used.
import assert from "node:assert/strict";
import {readFileSync,readdirSync} from "node:fs";
import {DatabaseSync} from "node:sqlite";
import worker from "../server/worker.mjs";
import {dailyQuestion} from "../server/challenges.mjs";

const origin="https://study.studioyeolmae.com";
const sqlite=new DatabaseSync(":memory:");
sqlite.exec("PRAGMA foreign_keys=ON");
for(const file of readdirSync(new URL("../migrations/",import.meta.url)).filter(file=>file.endsWith(".sql")).sort())
  sqlite.exec(readFileSync(new URL("../migrations/"+file,import.meta.url),"utf8"));
const sqlValue=value=>value instanceof ArrayBuffer?new Uint8Array(value):value;
class Statement {
  constructor(sql,values=[]){this.sql=sql;this.values=values.map(sqlValue);}
  bind(...values){return new Statement(this.sql,values);}
  async first(){return sqlite.prepare(this.sql).get(...this.values) || null;}
  async all(){return {results:sqlite.prepare(this.sql).all(...this.values)};}
  async run(){const result=sqlite.prepare(this.sql).run(...this.values);return {success:true,meta:{changes:Number(result.changes)}};}
}
const env={
  DB:{prepare:sql=>new Statement(sql),async batch(statements){
    sqlite.exec("BEGIN");
    try {const result=[];for(const statement of statements)result.push(await statement.run());sqlite.exec("COMMIT");return result;}
    catch(error){sqlite.exec("ROLLBACK");throw error;}
  }},
  GOOGLE_CLIENT_ID:"test-google-id",GOOGLE_CLIENT_SECRET:"test-google-secret",
  KAKAO_CLIENT_ID:"test-kakao-id",KAKAO_CLIENT_SECRET:"test-kakao-secret",
  ASSETS:{fetch:()=>new Response("asset")}
};
const viewTags=new Map();
async function request(path,{method="GET",cookie="",data,requestOrigin=origin,headers={}}={}) {
  const options={method,headers:{"X-Study-View":viewTags.get(cookie)||"",...headers}};
  if(cookie)options.headers.Cookie=cookie;
  if(method!=="GET" && requestOrigin!==null)options.headers.Origin=requestOrigin;
  if(data!==undefined){options.body=JSON.stringify(data);options.headers["Content-Type"]="application/json";}
  return worker.fetch(new Request(origin+path,options),env);
}
async function result(path,options,status=200) {
  const response=await request(path,options);
  assert.equal(response.status,status,`${options?.method||"GET"} ${path}: ${await response.clone().text()}`);
  assert.equal(response.headers.get("Cache-Control"),"no-store");
  const value=await response.json();
  if(path==="/api/account" && (options?.method||"GET")==="GET" && status===200)
    assert.deepEqual(value.access,{plan:"free",billingEnabled:false},"account access must always remain free with billing disabled");
  return value;
}
const cookies=response=>response.headers.getSetCookie();
const cookiePair=(response,name)=>{
  const value=cookies(response).find(value=>value.startsWith("__Host-"+name+"="));
  assert.ok(value,`missing ${name} cookie`);
  assert.match(value,/Path=\/; Secure; HttpOnly; SameSite=Lax;/);
  return value.split(";")[0];
};
const realFetch=globalThis.fetch;
const tags = {source:"qa",medium:"test",campaign:"qa",content:""};
for (let i=0; i<2; i++) assert.equal((await request("/api/campaign-visit",{method:"POST",data:tags})).status,204);
assert.equal((await request("/api/campaign-visit",{method:"POST",data:tags,headers:{"DNT":"1"}})).status,204);
assert.equal((await request("/api/campaign-visit",{method:"POST",data:{...tags,source:"private-name"}})).status,400);
assert.equal((await request("/api/campaign-visit",{method:"POST",data:tags,requestOrigin:"https://example.org"})).status,403);
assert.equal(sqlite.prepare("SELECT sum(visits) AS visits FROM campaign_visits").get().visits,2);
let subject="learner-a",providerCalls=[];
globalThis.fetch=async (url,options)=>{
  providerCalls.push({url:String(url),options});
  if(String(url).endsWith("/token"))return Response.json({access_token:"test-access-token"});
  assert.equal(options.headers.Authorization,"Bearer test-access-token");
  if(String(url).includes("googleapis.com"))return Response.json({sub:subject});
  if(String(url).includes("kakao.com"))return Response.json({id:subject});
  throw Error("Unexpected external request: "+url);
};
async function login(provider="google",identity="learner-a") {
  subject=identity;
  const start=await request("/api/auth/"+provider);
  assert.equal(start.status,303);
  const target=new URL(start.headers.get("Location"));
  assert.equal(target.searchParams.get("client_id"),env[provider.toUpperCase()+"_CLIENT_ID"]);
  assert.equal(target.searchParams.get("redirect_uri"),origin+"/api/auth/"+provider+"/callback");
  assert.equal(target.searchParams.get("prompt"),provider==="kakao"?"select_account":null);
  const flow=cookiePair(start,"flow"),state=target.searchParams.get("state");
  assert.ok(state.length>40);
  const callback=await request(`/api/auth/${provider}/callback?state=${encodeURIComponent(state)}&code=test-code`,{cookie:flow});
  assert.equal(callback.status,303);
  assert.equal(callback.headers.get("Location"),"/?account=returned#account");
  assert.ok(cookies(callback).some(cookie=>cookie.startsWith("__Host-flow=;")&&cookie.includes("Max-Age=0")));
  const token=providerCalls.at(-2);
  assert.equal(token.options.redirect,"manual");
  assert.equal(providerCalls.at(-1).options.redirect,"manual");
  assert.equal(token.options.method,"POST");
  assert.equal(token.options.body.get("client_secret"),env[provider.toUpperCase()+"_CLIENT_SECRET"]);
  const cookie=cookiePair(callback,"session");
  const account=await result("/api/account",{cookie});
  assert.equal(account.user.provider,provider);
  assert.equal(Object.hasOwn(account.user,"subject"),false,"external provider subjects must remain server-only");
  assert.match(account.user.localKey,/^[a-f0-9]{64}$/);
  assert.notEqual(account.user.localKey,String(account.user.id));
  assert.notEqual(account.user.localKey,identity);
  assert.match(account.user.viewTag,/^[a-f0-9]{64}$/);
  viewTags.set(cookie,account.user.viewTag);
  return {cookie,id:account.user.id,localKey:account.user.localKey};
}

// The browser suite traverses real redirects, cookies, the Worker and the
// in-memory database. Only the identity provider and the static site are local.
if(process.argv[2]==="--browser"){
  const tls=process.argv[4]==="--https";
  const protocol=tls?"https:":"http:";
  const {createServer}=await import(tls?"node:https":"node:http");
  // One-use loopback credentials come from the test process, never the app.
  const pem=tls?readFileSync(0):null;
  const base=new URL(process.argv[3]);
  assert.equal(base.hostname,"127.0.0.1");
  const server=createServer(tls?{key:pem,cert:pem}:{},async(req,res)=>{
    try {
      const chunks=[];
      for await(const part of req)chunks.push(part);
      const local=protocol+"//127.0.0.1:"+server.address().port;
      const path=new URL(req.url, local);
      assert.equal(path.origin,local);
      if(path.pathname==="/test-provider"){
        const provider=path.searchParams.get("provider");
        assert.ok(["google","kakao"].includes(provider));
        const url=local+"/api/auth/"+provider+"/callback?state="+encodeURIComponent(path.searchParams.get("state"));
        res.setHeader("Content-Type","text/html");
        // Keep the local provider usable by touch in a mobile WebKit view.
        res.end(`<!doctype html><meta name="viewport" content="width=device-width,initial-scale=1">
          <style>a{display:inline-block;padding:16px;margin:8px}</style>
          <a id="accept" href="${url}&amp;code=test-code">Continue</a><a id="cancel" href="${url}&amp;error=access_denied">Cancel</a>`);
        return;
      }
      const response=path.pathname.startsWith("/api/")
        ? await worker.fetch(new Request(path,{method:req.method,headers:req.headers,
            body:chunks.length?Buffer.concat(chunks):undefined}),env)
        : await realFetch(base.origin+path.pathname+path.search,{redirect:"manual"});
      for(const [name,value] of response.headers)
        if(!["set-cookie","content-encoding","content-length","transfer-encoding","connection"].includes(name))
          res.setHeader(name,value);
      // Only the local measurement run has a single disposable learner.
      if(process.argv[4]==="--measure" && req.method==="PUT" && path.pathname==="/api/progress" && response.ok){
        const rows=sqlite.prepare("SELECT length(progress) AS bytes FROM learners").all();
        assert.equal(rows.length,1);
        res.setHeader("x-test-request-bytes",chunks.reduce((n,chunk)=>n+chunk.length,0));
        res.setHeader("x-test-stored-bytes",rows[0].bytes);
      }
      res.setHeader("set-cookie",response.headers.getSetCookie());
      if(response.status===303 && /^\/api\/auth\/(google|kakao)$/.test(path.pathname)){
        const provider=path.pathname.split("/").pop();
        const target=new URL(response.headers.get("location"));
        assert.equal(target.hostname,provider==="google"?"accounts.google.com":"kauth.kakao.com");
        res.setHeader("location",protocol+"//localhost:"+server.address().port+"/test-provider?provider="+provider+
          "&state="+encodeURIComponent(target.searchParams.get("state")));
      }
      res.writeHead(response.status);
      res.end(Buffer.from(await response.arrayBuffer()));
    }catch {res.writeHead(500);res.end();}
  });
  server.listen(0,"127.0.0.1",()=>console.log(server.address().port));
} else try {
  assert.deepEqual((await result("/api/account")).user,null);
  assert.deepEqual((await result("/api/account")).providers,{google:true,kakao:true});
  await result("/api/progress",{},401);
  await result("/api/league",{},401);
  assert.equal((await worker.fetch(new Request("https://unrelated.example/api/account"),env)).status,404);
  assert.equal(await (await worker.fetch(new Request(origin+"/"),env)).text(),"asset");
  const before=providerCalls.length;
  const bad=await request("/api/auth/google/callback?state=wrong&code=bad");
  assert.equal(bad.status,303);
  assert.match(bad.headers.get("Location"),/account=expired/);
  assert.deepEqual(cookies(bad),[]);
  assert.equal(providerCalls.length,before,"invalid OAuth state must not exchange a code");
  const started=await request("/api/auth/google");
  const mismatch=await request("/api/auth/google/callback?state=wrong&code=bad",{cookie:cookiePair(started,"flow")});
  assert.match(mismatch.headers.get("Location"),/account=expired/);
  assert.deepEqual(cookies(mismatch),[],"mismatched callbacks must preserve the latest flow");
  assert.equal(providerCalls.length,before);

  for(const provider of ["google","kakao"]){
    const older=await request("/api/auth/"+provider),latest=await request("/api/auth/"+provider);
    const oldState=new URL(older.headers.get("Location")).searchParams.get("state");
    const latestState=new URL(latest.headers.get("Location")).searchParams.get("state");
    assert.notEqual(oldState,latestState);
    for(const suffix of ["&error=access_denied","&code=stale"]){
      const stale=await request(`/api/auth/${provider}/callback?state=${oldState}${suffix}`,{cookie:cookiePair(latest,"flow")});
      assert.equal(stale.headers.get("Location"),"/?account=expired#account");
      assert.deepEqual(cookies(stale),[],"older tabs must preserve the latest flow cookie");
      assert.equal(providerCalls.length,before);
    }
    const clock=Date.now;
    try {
      Date.now=()=>clock()+600001;
      const expired=await request(`/api/auth/${provider}/callback?state=${latestState}&error=access_denied`,{cookie:cookiePair(latest,"flow")});
      assert.equal(expired.headers.get("Location"),"/?account=expired#account");
      assert.equal(cookiePair(expired,"flow"),"__Host-flow=");
      assert.equal(providerCalls.length,before);
    } finally {Date.now=clock;}
    for(const suffix of ["&error=server_error","&error=temporarily_unavailable",""]){
      const failed=await request(`/api/auth/${provider}/callback?state=${latestState}${suffix}`,{cookie:cookiePair(latest,"flow")});
      assert.equal(failed.headers.get("Location"),"/?account=failed#account");
      assert.equal(cookiePair(failed,"flow"),"__Host-flow=");
      assert.equal(providerCalls.length,before);
    }
    const cancelledStart=await request("/api/auth/"+provider);
    const state=new URL(cancelledStart.headers.get("Location")).searchParams.get("state");
    for(const code of ["","&code=ignored"]){
      const cancelled=await request(`/api/auth/${provider}/callback?state=${state}&error=access_denied${code}`,{cookie:cookiePair(cancelledStart,"flow")});
      assert.equal(cancelled.headers.get("Location"),"/?account=cancelled#account");
      assert.equal(cookiePair(cancelled,"flow"),"__Host-flow=");
      assert.equal(providerCalls.length,before,"a cancelled flow must not exchange even a supplied code");
    }
    const key=provider.toUpperCase()+"_CLIENT_SECRET",secret=env[key];
    try {
      delete env[key];
      const unavailable=await request("/api/auth/"+provider);
      assert.equal(unavailable.status,303);
      assert.equal(unavailable.headers.get("Location"),"/?account=unavailable#account");
      const disabled=await request(`/api/auth/${provider}/callback?state=${state}&code=unused`,{cookie:cookiePair(cancelledStart,"flow")});
      assert.equal(disabled.headers.get("Location"),"/?account=unavailable#account");
      assert.equal(cookiePair(disabled,"flow"),"__Host-flow=");
      assert.equal(providerCalls.length,before);
    } finally {env[key]=secret;}
  }

  const a=await login(),b=await login("google","learner-b"),k=await login("kakao","learner-a");
  for(const provider of ["google","kakao"]){
    const older=await request("/api/auth/"+provider),latest=await request("/api/auth/"+provider);
    const oldState=new URL(older.headers.get("Location")).searchParams.get("state");
    const state=new URL(latest.headers.get("Location")).searchParams.get("state");
    const preserved=cookiePair(latest,"flow")+"; "+a.cookie;
    const stale=await request(`/api/auth/${provider}/callback?state=${oldState}&error=access_denied`,{cookie:preserved});
    assert.deepEqual(cookies(stale),[]);
    const completed=await request(`/api/auth/${provider}/callback?state=${state}&code=test-code`,{cookie:preserved});
    assert.equal(completed.headers.get("Location"),"/?account=returned#account","latest retry must still complete after an older cancellation");
    for(const suffix of ["&error=access_denied","&error=server_error"]){
      const failed=await request(`/api/auth/${provider}/callback?state=${state}${suffix}`,{cookie:preserved});
      assert.ok(cookies(failed).every(value=>!value.startsWith("__Host-session=")),"provider errors must preserve a valid session");
      assert.equal((await result("/api/account",{cookie:a.cookie})).user.id,a.id);
    }
  }
  assert.notEqual(a.id,b.id);
  assert.notEqual(a.localKey,b.localKey,"different learners must have different local profile keys");
  assert.notEqual(a.localKey,k.localKey,"provider namespaces must have different local profile keys");
  for(const [path,method] of [["progress","GET"],["progress","PUT"],["account","DELETE"],["logout","POST"],["league","POST"],["challenge","POST"]]){
    const stale=await result("/api/"+path,{cookie:b.cookie,method,headers:{"X-Study-View":viewTags.get(a.cookie)}},412);
    assert.equal(stale.error,"session_changed");
  }
  const flowStart=await request("/api/auth/kakao");
  const state=new URL(flowStart.headers.get("Location")).searchParams.get("state");
  const goodFetch=globalThis.fetch;
  globalThis.fetch=async()=>{throw new Error("simulated provider outage");};
  const failed=await request("/api/auth/kakao/callback?state="+state+"&code=sample",{cookie:cookiePair(flowStart,"flow")});
  globalThis.fetch=goodFetch;
  assert.equal(failed.headers.get("Location"),"/?account=failed#account");
  assert.ok(cookiePair(failed,"flow").endsWith("="));
  assert.notEqual(a.id,k.id,"provider namespaces must isolate identical external subjects");
  const aAgain=await login();
  assert.equal(aAgain.id,a.id,"repeat sign-in must retain the same learner");
  assert.notEqual(aAgain.cookie,a.cookie,"repeat sign-in must issue a fresh session");
  assert.equal(aAgain.localKey,a.localKey,"local profile keys must survive session rotation");
  const stored=sqlite.prepare("SELECT digest FROM sessions WHERE learner=?").get(a.id).digest;
  assert.equal(stored.length,64);
  assert.ok(!a.cookie.includes(stored),"session storage must hash the cookie token");
  for(const requestOrigin of ["https://attacker.example",null,"null"])
    assert.equal((await result("/api/progress",{method:"PUT",cookie:a.cookie,data:{},requestOrigin},403)).error,"origin");

  const snapshot={version:2,active:"local-a",profiles:[{id:"local-a",answered:3,cards:{},name:"Private learner"}]};
  assert.deepEqual(await result("/api/progress",{cookie:a.cookie}),{revision:0,snapshot:null});
  assert.deepEqual(await result("/api/progress",{method:"PUT",cookie:a.cookie,data:{revision:0,snapshot}}),{revision:1});
  assert.deepEqual(await result("/api/progress",{cookie:a.cookie}),{revision:1,snapshot});
  assert.deepEqual(await result("/api/progress",{cookie:b.cookie}),{revision:0,snapshot:null});
  assert.equal((await result("/api/progress",{method:"PUT",cookie:a.cookie,data:{revision:0,snapshot}},409)).error,"conflict");
  assert.equal((await result("/api/progress",{cookie:a.cookie})).revision,1);
  await result("/api/progress",{method:"PUT",cookie:a.cookie,data:{revision:1,snapshot:{version:2,profiles:[]}}},400);
  await result("/api/progress",{method:"PUT",cookie:a.cookie,data:null},400);
  const concurrent=await Promise.all(["first","second"].map(marker=>request("/api/progress",{method:"PUT",cookie:a.cookie,data:{revision:1,snapshot:{...snapshot,marker}}})));
  assert.deepEqual(concurrent.map(response=>response.status).sort(),[200,409]);
  const winner=await result("/api/progress",{cookie:a.cookie});
  assert.equal(winner.revision,2);
  assert.ok(["first","second"].includes(winner.snapshot.marker));
  assert.equal((await request("/api/progress",{method:"PUT",cookie:a.cookie})).status,415);
  assert.equal((await request("/api/progress",{method:"PUT",cookie:a.cookie,headers:{"content-type":"application/json","content-length":"9000000"}})).status,413);

  // Kakao uses the same save/restore contract, including a fresh browser session.
  const kakaoSnapshot={version:2,active:"local-k",profiles:[{id:"local-k",answered:8,cards:{hello:{attempts:2}},name:"Kakao learner"}]};
  assert.deepEqual(await result("/api/progress",{method:"PUT",cookie:k.cookie,data:{revision:0,snapshot:kakaoSnapshot}}),{revision:1});
  const kakaoAgain=await login("kakao","learner-a");
  assert.equal(kakaoAgain.id,k.id);
  assert.equal(kakaoAgain.localKey,k.localKey);
  assert.deepEqual(await result("/api/progress",{cookie:kakaoAgain.cookie}),{revision:1,snapshot:kakaoSnapshot});
  assert.equal((await result("/api/progress",{cookie:a.cookie})).revision,2);
  assert.deepEqual(await result("/api/progress",{cookie:b.cookie}),{revision:0,snapshot:null});

  // Provider failures must clear only the pending flow and preserve a signed-in learner.
  for(const provider of ["google","kakao"]){
    const originalFetch=globalThis.fetch;
    for(const failure of ["token-redirect","token-rejected","empty-token","profile-redirect","profile-rejected","invalid-subject"]){
      const started=await request("/api/auth/"+provider),state=new URL(started.headers.get("Location")).searchParams.get("state");
      let calls=0;
      globalThis.fetch=async url=>{
        calls++;
        if((calls===1 && failure==="token-redirect") || (calls===2 && failure==="profile-redirect"))
          return Response.redirect("https://example.invalid/",307);
        if(String(url).endsWith("/token"))return failure==="token-rejected"?new Response(null,{status:400}):Response.json({access_token:failure==="empty-token"?"":"test-access-token"});
        if(failure==="profile-rejected")return new Response(null,{status:401});
        return Response.json(provider==="google"?{sub:null}:{id:null});
      };
      let failed;
      try {failed=await request(`/api/auth/${provider}/callback?state=${state}&code=test`,{cookie:cookiePair(started,"flow")+"; "+k.cookie});}
      finally {globalThis.fetch=originalFetch;}
      assert.equal(failed.headers.get("Location"),"/?account=failed#account");
      assert.equal(cookiePair(failed,"flow"),"__Host-flow=");
      assert.equal(cookies(failed).some(value=>value.startsWith("__Host-session=")),false);
      assert.equal(calls,["token-redirect","token-rejected","empty-token"].includes(failure)?1:2);
      assert.equal((await result("/api/account",{cookie:k.cookie})).user.id,k.id);
      assert.deepEqual(await result("/api/progress",{cookie:k.cookie}),{revision:1,snapshot:kakaoSnapshot});
    }
  }

  const expired=await login("google","expired-learner");
  sqlite.prepare("UPDATE sessions SET expires=0 WHERE learner=?").run(expired.id);
  assert.equal((await result("/api/account",{cookie:expired.cookie})).user,null);
  await result("/api/progress",{cookie:expired.cookie},401);
  await result("/api/progress",{method:"PUT",cookie:expired.cookie,data:{revision:0,snapshot}},401);

  // SQLite can reuse a deleted INTEGER PRIMARY KEY. A new identity must never
  // inherit that former learner's browser profile key even when the id matches.
  const former=await login("google","deleted-identity");
  await result("/api/progress",{method:"PUT",cookie:former.cookie,data:{revision:0,snapshot}});
  await result("/api/account",{method:"DELETE",cookie:former.cookie});
  const replacement=await login("google","replacement-identity");
  assert.equal(replacement.id,former.id,"regression setup must actually reuse the deleted database id");
  assert.notEqual(replacement.localKey,former.localKey,"reused ids with different subjects must have distinct local profile keys");
  assert.deepEqual(await result("/api/progress",{cookie:replacement.cookie}),{revision:0,snapshot:null});

  let league=await result("/api/league?lang=en",{cookie:a.cookie});
  assert.deepEqual(league.board,[]);
  assert.equal(league.played,false);
  assert.ok(league.prompt && league.options.length===3);
  const day=league.day;
  await result("/api/challenge",{method:"POST",cookie:a.cookie,data:{day,lang:"en",answer:0}},403);
  await result("/api/league",{method:"POST",cookie:a.cookie,data:{joined:true,nickname:"<script>"}},400);
  await result("/api/league",{method:"POST",cookie:a.cookie,data:{joined:true,nickname:"  Learner A  "}});
  await result("/api/league",{method:"POST",cookie:a.cookie,data:null},400);
  await result("/api/challenge",{method:"POST",cookie:a.cookie,data:null},400);
  assert.equal((await result("/api/account",{cookie:a.cookie})).user.nickname,"Learner A");
  await result("/api/challenge",{method:"POST",cookie:a.cookie,data:{day:"2000-01-01",lang:"en",answer:0}},400);
  await result("/api/challenge",{method:"POST",cookie:a.cookie,data:{day,lang:"en",answer:true}},400);
  const q=dailyQuestion(day,"en");
  assert.deepEqual(league.options,q.options);
  const scored=await result("/api/challenge",{method:"POST",cookie:a.cookie,data:{day,lang:"en",answer:q.correct}});
  assert.equal(scored.correct,true);
  assert.equal(scored.solution,q.options[q.correct]);
  for(const lang of ["en","ja","ko"])
    await result("/api/challenge",{method:"POST",cookie:a.cookie,data:{day,lang,answer:0}},409);
  league=await result("/api/league?lang=ja",{cookie:b.cookie});
  assert.equal(league.played,false,"other learners must have independent daily attempts");
  assert.deepEqual(league.board,[{nickname:"Learner A",points:1,attempts:1}]);
  assert.ok(!JSON.stringify(league).includes("Private learner"));
  await result("/api/league",{method:"POST",cookie:b.cookie,data:{joined:true,nickname:"Learner B"}});
  await result("/api/challenge",{method:"POST",cookie:b.cookie,data:{day,lang:"ja",answer:(dailyQuestion(day,"ja").correct+1)%3}});
  const board=(await result("/api/league",{cookie:a.cookie})).board;
  assert.deepEqual(board.map(row=>[row.nickname,row.points]),[["Learner A",1],["Learner B",0]]);
  await result("/api/league",{method:"POST",cookie:a.cookie,data:{joined:false}});
  assert.ok(!(await result("/api/league",{cookie:b.cookie})).board.some(row=>row.nickname==="Learner A"));
  await result("/api/league",{method:"POST",cookie:a.cookie,data:{joined:true,nickname:"Learner A"}});
  await result("/api/challenge",{method:"POST",cookie:a.cookie,data:{day,lang:"ko",answer:0}},409);
  await result("/api/league?lang=xx",{cookie:a.cookie},400);

  // Every bank entry rotates the same correct answer without losing its options.
  for(let offset=0;offset<35;offset++)for(const lang of ["ko","en","ja"]){
    const date=new Date(Date.UTC(2026,11,1+offset)).toISOString().slice(0,10),question=dailyQuestion(date,lang);
    assert.equal(new Set(question.options).size,3);
    assert.ok(question.correct>=0&&question.correct<3&&question.prompt);
  }
  const signedOut=await request("/api/logout",{method:"POST",cookie:k.cookie});
  assert.equal(signedOut.status,200);
  assert.ok(cookies(signedOut).some(cookie=>cookie.startsWith("__Host-session=;")&&cookie.includes("Max-Age=0")));
  assert.equal((await result("/api/account",{cookie:k.cookie})).user,null);
  await result("/api/progress",{cookie:k.cookie},401);
  assert.ok((await result("/api/account",{cookie:b.cookie})).user,"sign-out must leave another learner signed in");

  // The account deletion route must remove progress, challenges and all sessions.
  await result("/api/account",{method:"DELETE",cookie:a.cookie,requestOrigin:"https://attacker.example"},403);
  const deleted=await request("/api/account",{method:"DELETE",cookie:a.cookie});
  assert.equal(deleted.status,200,await deleted.clone().text());
  assert.ok(cookies(deleted).some(cookie=>cookie.startsWith("__Host-session=;")&&cookie.includes("Max-Age=0")));
  assert.equal(sqlite.prepare("SELECT count(*) AS n FROM learners WHERE id=?").get(a.id).n,0);
  assert.equal(sqlite.prepare("SELECT count(*) AS n FROM sessions WHERE learner=?").get(a.id).n,0);
  assert.equal(sqlite.prepare("SELECT count(*) AS n FROM challenges WHERE learner=?").get(a.id).n,0);
  assert.equal((await result("/api/account",{cookie:a.cookie})).user,null);
  assert.ok((await result("/api/account",{cookie:b.cookie})).user);
  console.log("ACCOUNT_WORKER_OK Google/Kakao mock roundtrips, cancellation/failures, provider isolation, CSRF, compressed progress/conflicts/restore, session expiry, opt-in ranking, daily attempts, signout, account deletion");
} finally {
  globalThis.fetch=realFetch;
  sqlite.close();
}
