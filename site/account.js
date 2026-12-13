(() => {
  const escape=value=>String(value??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"})[c]);
  async function api(path,method="GET",data,viewTag){
    const response=await fetch("/api/"+path,{method,cache:"no-store",credentials:"same-origin",
      headers:{...(viewTag?{"X-Study-View":viewTag}:{}),...(data!==undefined?{"Content-Type":"application/json"}:{})},
      body:JSON.stringify(data)});
    if(!response.ok){const err=new Error();err.status=response.status;throw err;}
    return response.json();
  }
  class StudyAccount extends HTMLElement {
    connectedCallback(){
      if(location.protocol==="file:")return;
      this.lang=document.documentElement.dataset.studyLang||"ko";
      this.onclick=e=>this.act(e);
      const url = new URL(location.href);
      const code = url.searchParams.get("account");
      const message = {cancelled:"로그인을 마치지 않았어요. 이 기기의 학습 기록은 그대로예요.",
        unavailable:"이 로그인 방법은 아직 사용할 수 없어요.",failed:"로그인 연결이 끊겼어요. 다시 시도해 주세요."}[code];
      if (message) {
        url.searchParams.delete("account");
        history.replaceState(history.state,"",url);
      }
      this.refresh(message);
    }
    async refresh(message=""){
      const sectionTitle = this.closest(".page-account") ? "" : "<h2>내 학습 계정</h2>";
      try{
        const {user,providers}=await api("account");
        if(!this.isConnected)return;
        this.user=user;
        let content="";
        if(!user){
          content='<p>로그인하면 개인 진도를 계정에 저장하고 다른 기기에서 열 수 있어요.</p><div class="account-actions">'+
            Object.entries({google:"Google",kakao:"카카오"}).map(([key,name])=>providers[key]?
              '<a class="button secondary" href="/api/auth/'+key+'">'+name+'로 로그인</a>':
              '<button type="button" class="button secondary" disabled aria-disabled="true">'+name+' 로그인 준비 중</button>').join("")+'</div>';
        }else{
          const time=user.updated?new Date(user.updated).toLocaleString("ko-KR"):"아직 저장한 기록이 없어요.";
          content='<p>'+escape(user.provider==="kakao"?"카카오":"Google")+' 계정으로 로그인했어요.</p><p>계정에 마지막으로 저장한 기록 · '+escape(time)+'</p>'+
            '<div class="account-actions"><button class="button primary" data-account="save">이 기기의 진도 저장</button>'+
            (user.revision?'<button class="button secondary" data-account="restore">계정의 진도 불러오기</button>':'')+
            '<button class="button quiet" data-account="logout">로그아웃</button></div>'+
            '<details class="practice-menu"><summary>주간 낱말 도전</summary><div class="account-league"><p>한국 시간으로 하루 한 문제, 정답당 1점이에요. 매주 월요일부터 점수를 모아요.</p>'+
            (user.joined?'<p>참여 이름 · '+escape(user.nickname)+'</p><button class="button secondary" data-account="board">오늘의 문제와 순위 보기</button> <button class="button quiet" data-account="leave">순위표에서 빠지기</button>':
            '<label>순위표에 표시할 이름<input name="league-name" maxlength="16" placeholder="2~16자" autocomplete="off"></label><button class="button secondary" data-account="join">이 이름으로 참여</button>')+'<div data-board></div></div></details>';
        }
        this.innerHTML='<section class="settings-backup">'+sectionTitle+content+
          '<p class="device-note">여럿이 쓰는 기기에서는 개인 브라우저 프로필을 사용하세요. 로그아웃해도 이 기기의 학습 기록은 남아요.</p>'+
          '<p role="status" aria-live="polite">'+escape(message)+'</p><details><summary>학습 기록과 공개 범위</summary><p>로그인 제공자의 계정 식별자로 내 기록을 구분합니다. 저장을 누르면 현재 개인 진도가 계정에 복사됩니다. 순위표에 참여하면 닉네임과 도전 점수가 보입니다. 참여를 해제하면 순위표에서 사라집니다. 녹음은 기기 안에서만 재생됩니다. <a href="/privacy/">개인정보처리방침</a></p>'+
          (user?'<button class="button quiet" data-account="erase">계정과 서버 기록 삭제</button>':'')+'</details></section>';
      }catch{
        if(!this.isConnected)return;
        this.innerHTML='<section class="settings-backup">'+sectionTitle+'<p role="status" aria-live="polite">계정 서버에 연결하지 못했어요. 이 기기에서는 계속 공부할 수 있어요.</p><div class="account-actions"><button type="button" class="button secondary" disabled>Google 로그인 연결 대기</button><button type="button" class="button secondary" disabled>카카오 로그인 연결 대기</button><button type="button" class="button quiet" data-account="retry">연결 다시 확인</button></div></section>';
      }
    }
    note(text){const p=this.querySelector('[role=status]');if(p)p.textContent=text;}
    async act(event){
      const button=event.target.closest("[data-account]");
      if(!button||this.busy)return;
      this.busy=true;button.disabled=true;
      try{
        const request=(path,method,data)=>api(path,method,data,this.user?.viewTag);
        const action=button.dataset.account;
        if(action==="retry"){
          await this.refresh();
        }else if(action==="save"){
          if(this.user.revision && !confirm("계정에 저장한 진도를 현재 기기의 진도로 바꿀까요?"))return;
          const snapshot=window.studyCloudLocal.snapshot();
          await request("progress","PUT",{revision:this.user.revision,snapshot});
          await this.refresh("진도를 계정에 저장했어요.");
        }else if(action==="restore"){
          const {snapshot}=await request("progress");
          if(!snapshot)return;
          const res=await window.studyCloudLocal.restore(snapshot);
          const panel=document.querySelector("study-account");
          if(panel)await panel.refresh(res.ok?"계정의 진도를 불러왔어요.":res.reason==="cancelled"?"불러오기를 취소했어요.":"이 기기로 기록을 불러오지 못했어요.");
        }else if(action==="logout"){
          await request("logout","POST",{});await this.refresh("로그아웃했어요. 이 브라우저의 학습 기록은 기기에 남아요.");
        }else if(action==="erase"){
          if(!confirm("계정과 서버에 저장한 학습 기록, 도전 점수를 삭제할까요? 복구할 수 없습니다."))return;
          await request("account","DELETE",{});await this.refresh("서버의 계정과 기록을 삭제했어요.");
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
        if(error.status===412 || error.status===401) {
          await this.refresh(error.status===412?"다른 창에서 로그인 정보가 바뀌어 작업을 멈췄어요. 계정을 확인해 주세요.":"로그인이 만료됐어요. 다시 로그인해 주세요.");
          return;
        }
        const errors={400:"입력을 확인해 주세요. 참여 이름은 글자와 숫자 등 2~16자로 적어 주세요.",409:"다른 기기에서 기록이 바뀌었거나 오늘의 도전을 마쳤어요. 다시 열어 확인해 주세요.",413:"기록이 커서 계정에 저장할 수 없어요. 파일로 백업해 주세요."};
        this.note(errors[error.status]||"연결하지 못했어요. 잠시 뒤 다시 시도해 주세요.");
      }finally{this.busy=false;button.disabled=false;}
    }
  }
  class StudyAccountLabel extends HTMLElement {
    async connectedCallback(){
      try {
        const {user} = await api("account");
        if(this.isConnected) this.textContent = user ? "내 계정" : "로그인";
      } catch {
        if(this.isConnected) this.textContent = "내 계정";
      }
    }
  }
  customElements.define("study-account-label",StudyAccountLabel);
  customElements.define("study-account",StudyAccount);
})();
