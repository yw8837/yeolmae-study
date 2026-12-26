// Run from repository root with workerd test tests/login-runtime.capnp.
// Only storage and the external providers are stubs. Native fetch runs in workerd.
import worker from "./worker.mjs";
const root="https://study.studioyeolmae.com/api/auth/";
export default {async test(){
  const failures=[];
  for(const provider of ["google","kakao"]){
    let saved=false;
    const DB={
      prepare:()=>({bind:()=>({first:async()=>({id:1})})}),
      async batch(){saved=true;}
    };
    const env={DB,GOOGLE_CLIENT_ID:"g",GOOGLE_CLIENT_SECRET:"fake",KAKAO_CLIENT_ID:"k",KAKAO_CLIENT_SECRET:"fake"};
    const start=await worker.fetch(new Request(root+provider),env);
    const state=new URL(start.headers.get("Location")).searchParams.get("state");
    const cookie=start.headers.get("Set-Cookie").split(";")[0];
    const res=await worker.fetch(new Request(root+provider+"/callback?code=test&state="+state,{headers:{cookie}}),env);
    if(!saved || res.status!==303 || res.headers.get("Location")!=="/?account=returned#account" ||
        !res.headers.getAll("Set-Cookie").some(c=>c.startsWith("__Host-session="))) failures.push(provider);
    else console.log("WORKERD_LOGIN_OK",provider);
  }
  if(failures.length)throw Error("Callback failed: "+failures.join(", "));
}};
