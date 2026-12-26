import {dailyQuestion} from "./challenges.mjs";

const HOST="study.studioyeolmae.com";
const profileURL={
 google:"https://openidconnect.googleapis.com/v1/userinfo",
 kakao:"https://kapi.kakao.com/v2/user/me"
};
const tokenURL={google:"https://oauth2.googleapis.com/token",kakao:"https://kauth.kakao.com/oauth/token"};
const authorizeURL={google:"https://accounts.google.com/o/oauth2/v2/auth",kakao:"https://kauth.kakao.com/oauth/authorize"};
const weekMs=7*86400000;
const accountAccess=Object.freeze({plan:"free",billingEnabled:false});
const cookie=(name,value,seconds)=>"__Host-"+name+"="+value+"; Path=/; Secure; HttpOnly; SameSite=Lax; Max-Age="+seconds;
const nonce=()=>crypto.randomUUID()+crypto.randomUUID();
const json=(data,status=200)=>Response.json(data,{status,headers:{"Cache-Control":"no-store","X-Content-Type-Options":"nosniff"}});
const today=(t=Date.now())=>new Date(t+9*3600000).toISOString().slice(0,10);
function fail(status,code){throw Object.assign(new Error(code),{status});}
function redirect(location,cookies=[]) {
 const headers=new Headers({Location:location,"Cache-Control":"no-store","Referrer-Policy":"no-referrer"});
 for(const c of cookies)headers.append("Set-Cookie",c);
 return new Response(null,{status:303,headers});
}
function cookieValue(req,name){return (req.headers.get("Cookie")||"").split(";").map(v=>v.trim()).find(v=>v.startsWith("__Host-"+name+"="))?.split("=")[1] || "";}
async function digest(text){
 const bytes=await crypto.subtle.digest("SHA-256",new TextEncoder().encode(text));
 return Array.from(new Uint8Array(bytes),b=>b.toString(16).padStart(2,"0")).join("");
}
function config(env,p){
 return {id:env[p.toUpperCase()+"_CLIENT_ID"],secret:env[p.toUpperCase()+"_CLIENT_SECRET"]};
}
async function body(req,limit=12000){
 if(!req.headers.get("content-type")?.startsWith("application/json"))fail(415,"json_required");
 if(Number(req.headers.get("content-length"))>limit)fail(413,"too_large");
 const reader=req.body?.getReader();
 if(!reader)fail(400,"invalid");
 let n=0, text="",decoder=new TextDecoder();
 while(true){
   const {value,done}=await reader.read(); if(done)break;
   n+=value.length; if(n>limit){await reader.cancel();fail(413,"too_large");}
   text+=decoder.decode(value,{stream:true});
 }
 try{const value=JSON.parse(text+decoder.decode());if(!value||typeof value!=="object"||Array.isArray(value))fail(400,"invalid");return value;}catch{fail(400,"invalid");}
}
async function oauth(req,env,url,provider,callback){
 const cfg=config(env,provider);
 const state=url.searchParams.get("state"),matches=!!state&&cookieValue(req,"flow")===provider+"."+state;
 if(!cfg.id||!cfg.secret) return redirect("/?account=unavailable#account",callback&&matches?[cookie("flow","",0)]:[]);
 const redirectURI="https://"+HOST+"/api/auth/"+provider+"/callback";
 if(!callback){
   const state=Date.now()+"."+nonce(),u=new URL(authorizeURL[provider]);
   const params={client_id:cfg.id,redirect_uri:redirectURI,response_type:"code",state};
   if(provider==="google")params.scope="openid";
   if(provider==="kakao")params.prompt="select_account";
   u.search=new URLSearchParams(params);
   return redirect(u.href,[cookie("flow",provider+"."+state,600)]);
 }
 // An older tab must never erase the current browser flow.
 if(!matches)return redirect("/?account=expired#account");
 const issued=Number(state.split(".")[0]),age=Date.now()-issued;
 if(!Number.isFinite(issued)||age<0||age>=600000)
   return redirect("/?account=expired#account",[cookie("flow","",0)]);
 if(url.searchParams.has("error")||!url.searchParams.get("code")){
   const outcome=url.searchParams.get("error")==="access_denied"?"cancelled":"failed";
   return redirect("/?account="+outcome+"#account",[cookie("flow","",0)]);
 }
 // Native workerd at our compatibility date rejects redirect "error".
 // Never forward credentials: manual returns 3xx and both !ok checks reject it.
 const token=await fetch(tokenURL[provider],{method:"POST",redirect:"manual",signal:AbortSignal.timeout(10000),body:new URLSearchParams({grant_type:"authorization_code",
   client_id:cfg.id,client_secret:cfg.secret,redirect_uri:redirectURI,code:url.searchParams.get("code")})});
 if(!token.ok)return redirect("/?account=failed#account",[cookie("flow","",0)]);
 const access=(await token.json()).access_token;
 if(typeof access!=="string"||!access.trim())fail(502,"provider_failed");
 const identity=await fetch(profileURL[provider],{redirect:"manual",signal:AbortSignal.timeout(10000),headers:{Authorization:"Bearer "+access}});
 if(!identity.ok)fail(502,"provider_failed");
 const person=await identity.json();
 const sub=provider==="google"?person.sub:person.id;
 if(!sub || !["number","string"].includes(typeof sub))fail(502,"provider_failed");
 const DB=env.DB;
 const learner=await DB.prepare("INSERT INTO learners(provider,subject) VALUES(?,?) ON CONFLICT(provider,subject) DO UPDATE SET subject=excluded.subject RETURNING id").bind(provider,String(sub)).first();
 const sid=nonce(),now=Date.now();
 await DB.batch([DB.prepare("DELETE FROM sessions WHERE expires<=?").bind(now),
   DB.prepare("INSERT INTO sessions VALUES(?,?,?)").bind(await digest(sid),learner.id,now+4*weekMs)]);
 // The marker only asks the UI to check for a missing session. It cannot authenticate.
 return redirect("/?account=returned#account",[cookie("flow","",0),cookie("session",sid,28*86400)]);
}
async function handle(req,env){
 const u=new URL(req.url),p=u.pathname;
 if(!p.startsWith("/api/"))return env.ASSETS.fetch(req);
 if(u.hostname!==HOST && !["localhost","127.0.0.1"].includes(u.hostname))return json({error:"canonical_host"},404);
 if(req.method!=="GET"&&req.headers.get("Origin")!==u.origin)fail(403,"origin");
 if(p==="/api/campaign-visit" && req.method==="POST"){
   if(req.headers.get("DNT")==="1" || req.headers.get("Sec-GPC")==="1")return new Response(null,{status:204});
   const {source,medium,campaign,content=""}=await body(req,512);
   if(!["threads","instagram","kakao","naver","google","discord","github","newsletter","youtube","qr","qa"].includes(source)
     || !["social","messenger","referral","organic","email","print","cpc","test"].includes(medium)
     || !["launch","hangul","english","jlpt","picture-ko","picture-en","picture-ja","flash-ja","basics-en","qa"].includes(campaign)
     || !["","profile","post","story","poster","message"].includes(content))fail(400,"unknown_campaign_tag");
   await env.DB.prepare(`INSERT INTO campaign_visits(day,source,medium,campaign,content,visits)
     VALUES(date('now','+9 hours'),?,?,?,?,1)
     ON CONFLICT(day,source,medium,campaign,content) DO UPDATE SET visits=visits+1`).bind(source,medium,campaign,content).run();
   return new Response(null,{status:204,headers:{"Cache-Control":"no-store"}});
 }
 const auth=/^\/api\/auth\/(google|kakao)(\/callback)?$/.exec(p);
 if(auth && req.method==="GET"){
   try {return await oauth(req,env,u,auth[1],!!auth[2]);}
   catch {
     const state=u.searchParams.get("state"),matches=!!auth[2]&&!!state&&cookieValue(req,"flow")===auth[1]+"."+state;
     return redirect("/?account=failed#account",matches?[cookie("flow","",0)]:[]);
   }
 }
 const DB=env.DB,sid=cookieValue(req,"session"),hash=sid?await digest(sid):"";
 const user=sid?await DB.prepare("SELECT l.id,l.subject,l.revision,l.nickname,l.joined,l.updated,l.provider FROM sessions s JOIN learners l ON l.id=s.learner WHERE digest=? AND expires>?").bind(hash,Date.now()).first():null;
 if(p==="/api/account"&&req.method==="GET"){
   const providers=Object.fromEntries(["google","kakao"].map(k=>[k,!!(config(env,k).id&&config(env,k).secret)]));
   return json({providers,access:accountAccess,user:user?{nickname:user.nickname,joined:!!user.joined,revision:user.revision,updated:user.updated,provider:user.provider,id:user.id,localKey:await digest("yeolmae:local-profile:v1:"+JSON.stringify([user.provider,user.id,user.subject])),viewTag:await digest("view:"+hash)}:null});
 }
 if(!user)fail(401,"sign_in");
 // A tab opened before another sign-in must never act on the new session.
 // The cookie and D1 identify the learner. The UI tag is only a precondition.
 if(req.headers.get("X-Study-View")!==await digest("view:"+hash))fail(412,"session_changed");
 if(p==="/api/account"&&req.method==="DELETE"){
   await DB.batch(["DELETE FROM challenges WHERE learner=?","DELETE FROM sessions WHERE learner=?","DELETE FROM learners WHERE id=?"].map(sql=>DB.prepare(sql).bind(user.id)));
   const r=json({ok:true});r.headers.append("Set-Cookie",cookie("session","",0));return r;
 }
 if(p==="/api/logout"&&req.method==="POST"){
   await DB.prepare("DELETE FROM sessions WHERE digest=?").bind(hash).run();
   const r=json({ok:true});r.headers.append("Set-Cookie",cookie("session","",0));return r;
 }
 if(p==="/api/progress"&&req.method==="GET"){
   const row=await DB.prepare("SELECT progress,revision FROM learners WHERE id=?").bind(user.id).first();
   if(!row.progress)return json({revision:0,snapshot:null});
   const snapshot=await new Response(new Blob([new Uint8Array(row.progress)]).stream().pipeThrough(new DecompressionStream("gzip"))).json();
   return json({revision:row.revision,snapshot});
 }
 if(p==="/api/progress"&&req.method==="PUT"){
   const {revision,snapshot}=await body(req,8*1024*1024);
   const profile=snapshot?.profiles?.[0];
   if(!Number.isSafeInteger(revision)||revision<0||snapshot?.version!==2||!Array.isArray(snapshot.profiles)||snapshot.profiles.length!==1||!profile||typeof profile.id!=="string"||snapshot.active!==profile.id||!Number.isSafeInteger(profile.answered)||profile.answered<0||!profile.id||!profile.cards||typeof profile.cards!=="object"||Array.isArray(profile.cards))fail(400,"invalid");
   const compressed=await new Response(new Blob([JSON.stringify(snapshot)]).stream().pipeThrough(new CompressionStream("gzip"))).arrayBuffer();
   if(compressed.byteLength>1900000)fail(413,"too_large");
   const r=await DB.prepare("UPDATE learners SET progress=?,revision=revision+1,updated=? WHERE id=? AND revision=?").bind(compressed,Date.now(),user.id,revision).run();
   if(!r.meta.changes)fail(409,"conflict");
   return json({revision:revision+1});
 }
 if(p==="/api/league"&&req.method==="POST"){
   const {joined,nickname}=await body(req);
   if(typeof joined!=="boolean"||joined&&(typeof nickname!=="string"||!/^[-가-힣a-zA-Z0-9ぁ-んァ-ン一-龥_ ]{2,16}$/u.test(nickname.trim())))fail(400,"nickname");
   await DB.prepare("UPDATE learners SET nickname=?,joined=? WHERE id=?").bind(joined?nickname.trim():"",Number(joined),user.id).run();
   return json({ok:true});
 }
 if(p==="/api/challenge"&&req.method==="POST"){
   if(!user.joined)fail(403,"join_first");
   const {day,lang,answer}=await body(req);
   if(day!==today()||!["ko","en","ja"].includes(lang)||![0,1,2].includes(answer))fail(400,"invalid");
   const q=dailyQuestion(day,lang);
   const r=await DB.prepare("INSERT INTO challenges VALUES(?,?,?) ON CONFLICT(learner,day) DO NOTHING").bind(user.id,day,Number(answer===q.correct)).run();
   if(!r.meta.changes)fail(409,"already_played");
   return json({correct:answer===q.correct,solution:q.options[q.correct]});
 }
 if(p==="/api/league"&&req.method==="GET"){
   const lang=u.searchParams.get("lang")||"ko";if(!["ko","en","ja"].includes(lang))fail(400,"invalid");
   const day=today(), q=dailyQuestion(day,lang);
   const monday=new Date(day+"T00:00:00Z");monday.setUTCDate(monday.getUTCDate()-(monday.getUTCDay()+6)%7);
   const board=await DB.prepare("SELECT l.nickname, sum(c.correct) AS points,count(*) AS attempts FROM challenges c JOIN learners l ON l.id=c.learner WHERE joined=1 AND c.day>=? AND c.day<=? GROUP BY l.id ORDER BY points DESC,attempts DESC,l.id LIMIT 30").bind(monday.toISOString().slice(0,10),day).all();
   const played=await DB.prepare("SELECT correct FROM challenges WHERE learner=? AND day=?").bind(user.id,day).first();
   return json({day,board:board.results,played:!!played,prompt:q.prompt,options:q.options});
 }
 return json({error:"not_found"},404);
}
export default {async fetch(req,env){try{return await handle(req,env);}catch(e){return json({error:e.status?e.message:"server_error"},e.status||500);}}};
