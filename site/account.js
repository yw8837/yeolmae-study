(() => {
  const escape=value=>String(value??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"})[c]);
  async function api(path,method="GET",data,viewTag){
    const controller=new AbortController();
    let timer;
    try {
      // The deadline includes both the response headers and its JSON body.
      return await Promise.race([
        (async()=>{
          const response=await fetch("/api/"+path,{method,signal:controller.signal,
            cache:"no-store",credentials:"same-origin",
            headers:{...(viewTag?{"X-Study-View":viewTag}:{}),...(data!==undefined?{"Content-Type":"application/json"}:{})},
            body:JSON.stringify(data)});
          if(!response.ok){const err=new Error();err.status=response.status;throw err;}
          return await response.json();
        })(),
        new Promise((_,reject)=>{
          timer=setTimeout(()=>{
            reject(new Error("timeout"));
            controller.abort();
          },12000);
        })
      ]);
    } catch(error) {
      // A missing acknowledgement does not tell us whether a write committed.
      if(method!=="GET" && (!error.status || error.status>=500)) error.uncertain=true;
      throw error;
    } finally {clearTimeout(timer);}
  }
  window.StudySession={
    async current() {
      const {user}=await api("account");
      if(user && !user.localKey) throw Error("account");
      return user?.localKey || "";
    }
  };
  const local=()=>window.studyCloudLocal;
  const providerName=user=>user.provider==="kakao"?"카카오":"Google";
  const initials=user=>user.localKey.slice(0,6).toUpperCase();
  const identity=user=>providerName(user)+" · "+initials(user);
  const labels={ko:"한글",en:"영어",ja:"일본어"};
  function description(p) {
    const lang=p.studyLang || "en";
    const count=Number.isSafeInteger(p.answered)?p.answered:0;
    const days=Array.isArray(p.days)?p.days.length:0;
    const cards=p.flashCards?.[lang];
    const level=cards?.last==="flash"?(cards.level??p.gradedVocab?.levels?.[lang]??0):p.gradedVocab?.levels?.[lang];
    const title=window.GradedVocab.labels[lang]?.[level];
    const run=cards?.[cards.level??p.gradedVocab?.levels?.[lang]??0];
    const parts=[labels[lang]||"학습",title];
    if(days) parts.push(days+"일 공부");
    if(count) parts.push(count+"문제");
    if(run?.queue?.length) parts.push("단어 카드 "+run.pos+"/"+run.queue.length+"장");
    if(cards?.saved?.length) parts.push("다시 볼 단어 "+cards.saved.length+"개");
    if(!days && !count && !run) parts.push("아직 공부한 기록이 없어요.");
    return parts.filter(Boolean).join(" · ");
  }
  function providerButtons(providers) {
    return ["google","kakao"].map(key=>{
      const name=key==="google"?"Google":"카카오";
      const mark=key==="google"?'<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92a5.08 5.08 0 0 1-2.2 3.34v2.77h3.58c2.1-1.94 3.26-4.8 3.26-8.12Z"/><path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.3-2.63l-3.58-2.77c-.98.66-2.23 1.05-3.72 1.05a6.59 6.59 0 0 1-6.18-4.56H2.13v2.85A11.01 11.01 0 0 0 12 23Z"/><path fill="#FBBC05" d="M5.82 14.09a6.56 6.56 0 0 1 0-4.18V7.06H2.13a11 11 0 0 0 0 9.88Z"/><path fill="#EA4335" d="M12 5.35c1.62 0 3.07.56 4.2 1.64l3.16-3.16A10.6 10.6 0 0 0 12 1a11 11 0 0 0-9.87 6.06l3.69 2.85A6.59 6.59 0 0 1 12 5.35Z"/></svg>':
        '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M12 2C5.9 2 1 5.9 1 10.6c0 3.1 2.1 5.8 5.2 7.3L5 21.8c-.1.5.2.6.6.4l4.8-3.1 1.6.1c6.1 0 11-3.9 11-8.6S18.1 2 12 2Z"/></svg>';
      return providers[key]?`<a class="button login-${key}" data-provider="${key}" href="/api/auth/${key}" target="_self">${mark}${name}로 로그인</a>`:
        `<button class="button secondary" disabled>${name} 로그인 준비 중</button>`;
    }).join("")+(!providers.kakao || !providers.google ? '<button class="button quiet" data-account="retry">로그인 방법 다시 확인</button>' : "");
  }
  function league(user) {
    return `<details class="practice-menu"><summary>주간 낱말 도전</summary><div class="account-league">
      <p>하루 한 문제, 정답을 맞히면 1점이에요. 매주 월요일에 새로 시작해요.</p>
      ${user.joined?`<p>참여 이름 · ${escape(user.nickname)}</p>
        <button class="button secondary" data-account="board">오늘의 문제와 순위 보기</button>
        <button class="button quiet" data-account="leave">순위표에서 빠지기</button>`:
        `<label>순위표에 표시할 이름<input name="league-name" maxlength="16" placeholder="2~16자" autocomplete="off"></label>
        <button class="button secondary" data-account="join">이 이름으로 참여</button>`}
      <div data-board></div></div></details>`;
  }
  function progressRow(title,detail,when="") {
    return `<div class="account-progress"><strong>${title}</strong><div>${escape(detail)}
      ${when?`<small>${escape(when)}</small>`:""}</div></div>`;
  }
  function transfer(user,remote,previewFailed,undo) {
    const hasCloud=!!user.revision;
    const stamp=user.updated?new Date(user.updated).toLocaleString("ko-KR",{dateStyle:"medium",timeStyle:"short"})+" 저장":"";
    const preferRestore=hasCloud && !local().hasProgress();
    const row=progressRow("계정",remote?description(remote):hasCloud?"저장한 기록을 확인해 주세요.":"아직 저장한 진도가 없어요.",stamp);
    const save=`<button class="button ${preferRestore?"secondary":"primary"}" data-account="save" ${preferRestore?"disabled":""}>이 기기 진도를 계정에 저장</button>`;
    const restore=hasCloud?`<button class="button ${preferRestore?"primary":"secondary"}" data-account="restore">계정 진도를 이 기기로 불러오기</button>`:"";
    return row+`<div class="account-actions">${previewFailed?
      '<button class="button primary" data-account="retry">진도 다시 확인</button>':
      (preferRestore?restore+save:save+restore)}
      ${undo?'<button class="button secondary" data-account="undo">불러오기 전 진도로 돌아가기</button>':""}</div>`;
  }
  class StudyAccount extends HTMLElement {
    connectedCallback(){
      if(location.protocol==="file:")return;
      this.onclick=e=>{
        const link=e.target.closest("a[data-provider]");
        if(!link) return this.act(e);
        if(e.ctrlKey || e.metaKey || e.shiftKey || e.altKey || e.defaultPrevented) return;
        // Use a top-level navigation in this tab. Preserve the native link,
        // including the ability to copy it or open it in another browser.
        if(this.opening && this.provider===link.dataset.provider && Date.now()-this.started<750) {e.preventDefault();return;}
        clearTimeout(this.opening);
        this.provider=link.dataset.provider;
        this.started=Date.now();
        const name=link.dataset.provider==="kakao"?"카카오":"Google";
        this.note(name+" 로그인 화면을 열고 있어요.");
        this.opening=setTimeout(()=>{
          this.opening=null;
          if(!link.isConnected) return;
          this.reconnect("로그인 화면이 열리지 않나요? 아래 주소를 복사해 Chrome이나 Safari에서 열어 주세요.");
        },4500);
      };
      const url=new URL(location.href);
      const code=url.searchParams.get("account");
      const notices={cancelled:"로그인을 마치지 않았어요. 이 기기의 학습 기록은 그대로예요.",
        expired:"로그인 시간이 지났거나 다른 창에서 로그인을 시작했어요. 이 창에서 다시 로그인해 주세요.",
        unavailable:"이 로그인 방법은 아직 사용할 수 없어요.",failed:"로그인 연결이 끊겼어요. 다시 시도해 주세요."};
      const message=Object.hasOwn(notices,code)?notices[code]:"";
      const returned=code==="returned";
      if(message || returned) {
        url.searchParams.delete("account");
        history.replaceState(history.state,"",url);
      }
      this.innerHTML='<p role="status">계정을 확인하고 있어요.</p>';
      // A guest can start OAuth while a slow account lookup is still pending.
      if(!returned && local().canSave() && !local().ownerKey() && navigator.onLine!==false) {
        this.slowLookup=setTimeout(()=>{
          if(!this.isConnected || navigator.onLine===false || local().ownerKey() || !local().canSave()) return;
          this.renderLogin([message,"계정 확인이 늦어지고 있어요. 바로 로그인할 수 있어요."].filter(Boolean).join(" "));
        },1500);
      }
      this.refresh(message,null,false,returned || code==="expired");
    }
    disconnectedCallback(){
      clearTimeout(this.slowLookup);
      clearTimeout(this.opening);
      this.opening=null;
    }
    showUncertain(){
      const message={
        logout:"로그아웃됐는지 확인하지 못했어요. 공용 기기라면 자리를 뜨기 전에 로그인 상태를 확인해 주세요.",
        save:"진도가 저장됐는지 확인하지 못했어요. 다시 저장하기 전에 계정 기록을 확인해 주세요.",
        erase:"계정이 삭제됐는지 확인하지 못했어요. 로그인 상태를 먼저 확인해 주세요."
      }[this.uncertain] || "요청이 처리됐는지 확인하지 못했어요. 계정 상태를 먼저 확인해 주세요.";
      const section=this.querySelector(".account-space");
      const status=section?.querySelector("[role=status]");
      if(!status) return;
      const previous=section.getBoundingClientRect();
      const logout=this.uncertain==="save" && section.querySelector('[data-account="logout"]');
      // Keep the live region mounted. A timeout must not repeat the write.
      for(const child of Array.from(section.children)) {
        if(child!==status && child.tagName!=="H2") child.remove();
      }
      const retry=document.createElement("button");
      retry.type="button";
      retry.className="button primary";
      retry.dataset.account="retry";
      retry.textContent=this.uncertain==="save"?"계정 기록 확인":"로그인 상태 확인";
      section.append(retry);
      if(logout) section.append(logout);
      status.textContent=message;
      // Removing the long settings menu can strand the reply under the sticky header.
      if(previous.bottom>0 && previous.top<innerHeight) section.scrollIntoView({block:"nearest"});
    }
    renderAccount(heading,status,details){
      // Leave the live region mounted when replacing controls after a request.
      let section=this.querySelector(".account-space");
      if(!section){
        this.innerHTML='<section class="account-space"><div role="status" aria-live="polite"></div></section>';
        section=this.querySelector(".account-space");
      }
      const note=section.querySelector("[role=status]");
      for(const child of Array.from(section.childNodes)) if(child!==note) child.remove();
      note.insertAdjacentHTML("beforebegin",heading);
      note.insertAdjacentHTML("afterend",details);
      note.textContent=status;
    }
    get sectionTitle(){
      return this.closest(".page-account")?"":"<h2>내 학습 계정</h2>";
    }
    renderLogin(status,providers={google:true,kakao:true},extra=""){
      // A guest may already be pressing a link when the account response arrives.
      // Keep both its DOM node and its position. All changing content goes below.
      const methods=["google","kakao"].filter(key=>providers[key]).join(" ");
      const actions=this.querySelector("[data-login-methods]");
      if(!actions || actions.dataset.loginMethods!==methods){
        this.renderAccount(`${this.sectionTitle}
          <div class="account-heading">${window.Harvest.fruit(true)}<div>
            <h2>다른 기기에서도 이어서 공부해요</h2>
            <p>처음 로그인하면 이 기기 진도가 이어져요. 다른 기기에서 보려면 로그인 후 진도를 저장하세요.</p>
          </div></div>
          <div class="account-actions" data-login-methods="${methods}">${providerButtons(providers)}</div>`,
          status,'<div data-login-extra></div>');
      } else if(!this.opening) this.note(status);
      this.querySelector("[data-login-extra]").innerHTML=
        '<a class="account-skip" href="./" data-go="lobby">로그인 없이 공부하기</a>'+extra;
      if(/KAKAOTALK|Instagram|Threads\/|FBAN\/|FBAV\/|; wv\)/i.test(navigator.userAgent)){
        this.reconnect([status,"앱 안에서 로그인이 안 되면 주소를 복사해 Chrome이나 Safari에서 열어 주세요."].filter(Boolean).join(" "));
      }
    }
    reconnect(text){
      this.note(text);
      const extra=this.querySelector("[data-login-extra]");
      if(!extra || extra.querySelector("[data-login-address]")) return;
      const button=document.createElement("button");
      button.type="button";
      button.className="button secondary";
      button.dataset.loginAddress="";
      button.textContent="로그인 주소 복사";
      button.onclick=async()=>{
        const address="https://study.studioyeolmae.com/#account";
        try {
          await navigator.clipboard.writeText(address);
          button.textContent="복사했어요 · 다른 브라우저에서 열기";
        } catch {
          const input=document.createElement("input");
          input.readOnly=true;
          input.setAttribute("aria-label","복사할 로그인 주소");
          input.value=address;
          button.replaceWith(input);
          input.select();
        }
      };
      extra.prepend(button);
    }
    async refresh(message="",undo=null,checking=false,returning=false){
      const ticket=this.ticket=(this.ticket||0)+1;
      const current=()=>this.isConnected && ticket===this.ticket;
      try {
        const {user,providers,access}=await api("account");
        if(!current()) return;
        clearTimeout(this.slowLookup);
        const key=user?.localKey || "";
        if(!local().canSave()) {
          if(local().ownerKey() && local().ownerKey()!==key) {
            local().leavePrivateRecord();
            return;
          }
          this.uncertain=null;
          this.user=user;
          this.innerHTML=`<section class="account-space">${this.sectionTitle}
            <p role="status">기기에 진도를 저장할 수 없어 계정과 기록을 주고받을 수 없어요.</p>
            ${user?'<button class="button quiet" data-account="logout">로그아웃</button>':""}</section>`;
          return;
        }
        const previousKey=this.user?.localKey;
        if((user && !key) || !await local().useAccount(key)) {
          if(current()) this.innerHTML='<p role="status">학습 기록을 바꿀 수 없어요. 기기 저장 공간을 확인해 주세요.</p><button class="button secondary" data-account="retry">다시 확인</button>';
          return;
        }
        if(!current()) return;
        this.user=user;
        this.undo=undo?.key===key?undo:null;
        const profile=local().snapshot().profiles[0];
        this.lang=profile.studyLang || "ko";
        let remote=null,previewFailed=false;
        if(user?.revision) {
          try {
            const data=await api("progress","GET",undefined,user.viewTag);
            remote=data.snapshot?.profiles?.[0];
            if(!remote || (data.revision!==undefined && data.revision!==user.revision)) previewFailed=true;
          } catch {previewFailed=true;}
        }
        if(!current()) return;
        if(this.uncertain) {
          // The account lookup has completed. If the preview failed, transfer()
          // only offers a read-only retry, while sign-out stays available.
          const action=this.uncertain;
          this.uncertain=null;
          if(action==="erase" && !user) message="로그아웃 상태예요. 계정 삭제 여부는 확인되지 않았고 이 기기에는 기록이 남아 있을 수 있어요.";
          else if(!user) message="다시 확인했어요. 현재 로그아웃 상태예요.";
          else if(previousKey!==key) message="다른 계정으로 로그인했어요. 이전 계정의 처리 결과는 확인할 수 없어요.";
          else if(action==="logout" || action==="erase") message="다시 확인했어요. 현재 로그인 상태예요.";
          else if(previewFailed) message="";
          else if(action==="save") message=remote?
            "계정 기록을 다시 확인했어요. 이 기기 진도와 비교해 주세요.":
            "계정 기록을 다시 확인했어요. 아직 저장된 진도가 없어요.";
          else message="계정 상태를 다시 확인했어요.";
        } else if(checking && !previewFailed) {
          message=user?"계정 상태를 다시 확인했어요.":"다시 확인했어요. 현재 로그아웃 상태예요.";
        }
        this.remote=remote;
        const status=[message,previewFailed?"계정 진도를 확인하지 못했어요. 저장하기 전에 다시 확인해 주세요.":""].filter(Boolean).join(" ");
        const checkingHere=checking && status && this.querySelector("[data-account=retry]")?.getBoundingClientRect();
        const device=progressRow("이 기기",description(profile));
        const privacy=`
          <details><summary>학습 기록과 공개 범위</summary>
          <p>단어 카드와 다시 볼 단어도 저장돼요. 말하기 녹음은 이 기기에서만 사용해요. 순위표에 참여하면 닉네임과 점수가 공개돼요.</p>
          <p>공용 기기에서는 별도의 브라우저 프로필을 사용하세요. 로그아웃하면 계정별 기기 기록은 다음 로그인까지 따로 보관돼요.</p>
          <a href="/privacy/">개인정보처리방침</a>
          ${user?'<button class="button quiet" data-account="erase">계정과 서버 기록 삭제</button>':""}</details>`;
        if(!user) {
          this.renderLogin(status,providers,device+privacy);
          if(returning) this.reconnect((status || "로그인이 유지되지 않았어요.")+" 쿠키를 허용하고 같은 브라우저에서 다시 로그인해 주세요. 앱 안에서 열었다면 주소를 복사해 Chrome이나 Safari에서 열어 주세요.");
        }
        else this.renderAccount(`${this.sectionTitle}
          <div class="account-heading">${window.Harvest.fruit(true)}<div>
          <h2>${providerName(user)} 계정으로 로그인했어요.</h2>
          <span class="account-code">계정 구분 번호 · ${initials(user)}${access?.plan==="free"?"　무료":""}</span>
          <p>저장 버튼을 누를 때만 계정에 복사돼요.</p></div></div>`,status,`
          <a class="button primary account-study" href="#home" data-go="home">${labels[this.lang] || "내"} 공부하러 가기</a>
          ${device}${transfer(user,remote,previewFailed,this.undo)}${league(user)}${privacy}
          <button class="button quiet" data-account="logout">로그아웃</button>`);
        if(checkingHere && checkingHere.top<innerHeight && checkingHere.bottom>0 && document.activeElement===document.body) {
          this.querySelector("[role=status]").scrollIntoView({block:"nearest"});
        }
      } catch {
        if(!current()) return;
        clearTimeout(this.slowLookup);
        if(this.uncertain) return this.showUncertain();
        // The account lookup can time out while the sign-in endpoints are healthy.
        // A failed lookup must not replace the current local or cloud profile.
        const retry='<button class="button quiet" data-account="retry">다시 확인</button>';
        const blocked=!local().canSave()?"기기에 진도를 저장할 수 없어요. 브라우저의 저장 권한과 여유 공간을 확인해 주세요.":
          navigator.onLine===false?"인터넷에 연결한 뒤 다시 확인해 주세요.":"";
        const status=[message,blocked || "계정 서버에 연결하지 못했어요. 로그인 화면은 바로 열 수 있어요."].filter(Boolean).join(" ");
        if(!blocked) this.renderLogin(status,undefined,retry);
        else this.renderAccount(this.sectionTitle,status,retry+
          '<a class="account-skip" href="./" data-go="lobby">공부하러 가기</a>');
      }
    }
    note(text){const p=this.querySelector('[role=status]');if(p)p.textContent=text;}
    async act(event){
      const button=event.target.closest("[data-account]");
      if(!button||this.busy)return;
      if(this.uncertain && button.dataset.account!=="retry" &&
         !(this.uncertain==="save" && button.dataset.account==="logout")) return;
      const hadFocus=document.activeElement===button;
      this.busy=true;button.disabled=true;
      try{
        const request=(path,method,data)=>api(path,method,data,this.user?.viewTag);
        const action=button.dataset.account;
        const key=this.user?.localKey;
        if(!local().canSave() && !["logout","retry"].includes(action)) return await this.refresh();
        const sessionLogout=action==="logout" && !local().canSave() && !local().ownerKey();
        if(action!=="retry" && (!key || (local().ownerKey()!==key && !sessionLogout)))
          return await this.refresh("계정이 바뀌었어요. 기록을 확인해 주세요.");
        if(action==="retry"){
          this.note("계정 상태를 확인하고 있어요.");
          await this.refresh("",null,true);
        }else if(action==="save"){
          const snapshot=local().snapshot();
          if(this.user.revision && (!local().hasProgress() || !this.remote)) return;
          if(this.user.revision && !confirm(identity(this.user)+" 계정의 진도를 바꿀까요? 확실하지 않으면 취소하세요(추천).\n\n기존 기록　"+description(this.remote)+"\n저장할 기록　"+description(snapshot.profiles[0]))) return;
          this.note("계정에 저장하고 있어요.");
          await request("progress","PUT",{revision:this.user.revision,snapshot});
          await this.refresh("진도를 계정에 저장했어요.");
        }else if(action==="restore" || action==="undo"){
          const previous=local().snapshot();
          const result=action==="restore"?await request("progress"):this.undo;
          if(!this.isConnected || local().ownerKey()!==key) return;
          if(!result?.snapshot || (result.revision!==undefined && result.revision!==this.user.revision))
            return await this.refresh("다른 기기에서 기록이 바뀌었어요. 최신 진도를 확인해 주세요.");
          if(local().snapshot().active!==previous.active) return await this.refresh("공부 중인 기록이 바뀌었어요. 다시 확인해 주세요.");
          const res=await local().restore(result.snapshot,key);
          if(local().ownerKey()!==key) return;
          const panel=document.querySelector("study-account");
          const success=action==="restore"?"계정의 진도를 불러왔어요.":"불러오기 전 진도로 돌아왔어요.";
          const text=res.ok?success:res.reason==="cancelled"?"불러오기를 취소했어요.":"이 기기로 기록을 불러오지 못했어요. 저장 공간과 기록을 확인해 주세요.";
          if(panel) await panel.refresh(text,res.ok && action==="restore"?{key,snapshot:previous}:!res.ok?this.undo:null);
        }else if(action==="logout" || action==="erase"){
          const erase=action==="erase";
          if(erase && !confirm("이 계정과 서버 진도, 이 브라우저의 해당 계정 기록을 삭제할까요? 복구할 수 없습니다."))return;
          this.note(erase?"계정을 삭제하고 있어요.":"로그아웃하고 있어요.");
          await request(erase?"account":"logout",erase?"DELETE":"POST",erase?undefined:{});
          this.uncertain=null;
          if(local().ownerKey()===key && !await local().useAccount("",erase)) {
            const message=erase?"계정은 삭제했지만 기기에 기록이 남아 있을 수 있어요.":"로그아웃했어요. 기기에 기록이 남아 있을 수 있어요.";
            if(local().ownerKey()===key) local().leavePrivateRecord(message);
            else this.note(message);
            return;
          }
          await this.refresh(erase?"계정과 기록을 삭제했어요.":"로그아웃했어요. 같은 계정으로 로그인하면 이 기기의 기록을 다시 열 수 있어요.");
        }else if(action==="join"||action==="leave"){
          const nickname=this.querySelector('[name=league-name]')?.value||"";
          await request("league","POST",{joined:action==="join",nickname});
          await this.refresh(action==="join"?"주간 도전에 참여했어요.":"순위표에서 빠졌어요.");
        }else if(action==="board"){
          const state=await request("league?lang="+encodeURIComponent(this.lang));this.round=state;
          const board=this.querySelector("[data-board]");
          board.innerHTML=(state.played?"<p>오늘의 도전을 마쳤어요.</p>":
            '<h3>'+escape(state.prompt)+'</h3><div class="account-actions">'+state.options.map((s,i)=>'<button class="button secondary" data-account="answer" data-pick="'+i+'">'+escape(s)+'</button>').join("")+'</div>')+
            '<h3>이번 주 순위</h3>'+(state.board.length?'<ol>'+state.board.map(r=>'<li>'+escape(r.nickname)+' · '+Number(r.points)+'점</li>').join("")+'</ol>':'<p>이번 주 첫 참가자를 기다리고 있어요.</p>');
        }else if(action==="answer"){
          const result=await request("challenge","POST",{lang:this.lang,day:this.round.day,answer:Number(button.dataset.pick)});
          await this.refresh(result.correct?"맞았어요. 주간 도전에 1점을 더했어요.":"오늘의 정답은 ‘"+result.solution+"’예요.");
        }
      }catch(error){
        if(error.uncertain) {
          if(this.isConnected) {
            this.uncertain=button.dataset.account;
            this.showUncertain();
          }
          return;
        }
        if(error.status===409 && button.dataset.account==="save") return await this.refresh("다른 기기에서 기록이 바뀌었거나 새로 저장됐어요. 두 진도를 확인해 주세요.");
        if(error.status===412 || error.status===401) {
          await this.refresh(error.status===412?"다른 창에서 로그인 정보가 바뀌어 작업을 멈췄어요. 계정을 확인해 주세요.":"로그인이 만료됐어요. 다시 로그인해 주세요.");
          return;
        }
        const errors={400:"입력을 확인해 주세요. 참여 이름은 글자와 숫자 등 2~16자로 적어 주세요.",409:"다른 기기에서 기록이 바뀌었거나 오늘의 도전을 마쳤어요. 다시 열어 확인해 주세요.",413:"기록이 커서 계정에 저장할 수 없어요. 파일로 백업해 주세요."};
        this.note(errors[error.status]||"연결하지 못했어요. 잠시 뒤 다시 시도해 주세요.");
      }finally{
        this.busy=false;
        button.disabled=false;
        // If the user moved to another control during the request, leave it alone.
        if(hadFocus && this.isConnected && document.activeElement===document.body) {
          const target=button.isConnected?button:this.querySelector('[data-account="retry"]')||this.querySelector('[role=status]');
          if(target) {
            if(target.matches('[role=status]')) target.tabIndex=-1;
            target.focus({preventScroll:true});
            target.scrollIntoView({block:"nearest"});
          }
        }
      }
    }
  }
  class StudyAccountLabel extends HTMLElement {
    async connectedCallback(){
      this.setAttribute("aria-busy","true");
      try {
        const {user}=await api("account");
        if(!this.isConnected) return;
        const key=user?.localKey || "";
        if((!user || key) && local().ownerKey()!==key && await local().useAccount(key)) {
          local().refresh();
          return;
        }
        this.textContent=user?"내 계정":"로그인";
        const link=document.querySelector(".desk-backup span");
        if(link) link.textContent=user?"내 진도 확인하고 계정에 저장":"로그인하고 진도 보관하기";
      } catch {
        if(this.isConnected) this.textContent="내 계정";
      } finally {
        this.removeAttribute("aria-busy");
      }
    }
  }
  customElements.define("study-account-label",StudyAccountLabel);
  customElements.define("study-account",StudyAccount);
})();
