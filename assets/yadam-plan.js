/* [2026-12-24 야담 협업 ③] 야담 협업 대본 — 기획(이야기 설계서) → 장 구성. 창 모양은 협업 대본(.pl-*)을 같이 쓴다.
   서버 script-plan 의 야담 갈래(대본_기획 v1.2). 장 본문 쓰기(④)는 다음 단계라 지금은 관리자에게만 보인다. 저장은 이 브라우저(localStorage). */
function rwYadamPlan(env){
  var $=env.$,cfg=env.cfg,aiCtx=env.aiCtx,tell=env.tell,toast=env.toast,brief=env.brief;
  var URL_='https://bald-buffalo.pikapod.net/webhook/script-plan',KEY='rw_yadam_plan';
  var S=null,busy=false,err='',openCh=-1,dirty=false;
  function blank(){return {step:1,plan:null,ch:null,ok:false,H:[],issues:[],points:[],checked:'',left:null,asked:'',min:0,topic:'',mood:'',stale:false}}
  function who(){var a=aiCtx();if(!a)return '';try{return JSON.parse(atob(a.token().split('.')[1].replace(/-/g,'+').replace(/_/g,'/'))).email||''}catch(e){return ''}}
  function load(){S=null;try{var o=JSON.parse(localStorage.getItem(KEY)||'null');if(o&&o.who===who()&&Date.now()-o.t<30*864e5)S=o.S}catch(e){}if(!S)S=blank()}
  function save(){try{localStorage.setItem(KEY,JSON.stringify({who:who(),t:Date.now(),S:S}))}catch(e){}}
  function admin(){try{return !!(window.parent&&window.parent!==window&&window.parent.__rwIsAdmin&&window.parent.__rwIsAdmin())}catch(e){return false}}
  function e(t){return String(t==null?'':t).replace(/[&<>"']/g,function(c){return{'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]})}
  function ic(d){return '<svg viewBox="0 0 24 24" aria-hidden="true">'+d+'</svg>'}
  var I={제목:'<path d="M5 6h14M12 6v13"/>',소재:'<path d="M5 4h11l3 3v13H5zM8 11h8M8 15h6"/>',인물:'<circle cx="12" cy="8" r="3.5"/><path d="M5 20c1-4 4-6 7-6s6 2 7 6"/>',배경:'<path d="M3 19l6-9 4 5 3-4 5 8z"/>',단서:'<circle cx="10" cy="10" r="5"/><path d="M14 14l6 6"/>',갈등:'<path d="M13 3L5 13.5h6L10 21l8-10.5h-6z"/>',반전:'<path d="M4 9h13l-3.5-3.5M20 15H7l3.5 3.5"/>',밝히는장:'<path d="M6 21V4h11l-2 4 2 4H6"/>',결말:'<path d="M5 12l4 4L19 6"/>',첫훅:'<path d="M4 12s3-6 8-6 8 6 8 6-3 6-8 6-8-6-8-6z"/><circle cx="12" cy="12" r="2.5"/>',말투:'<path d="M4 5h16v11H9l-5 4z"/>'};
  var F=[['제목','제목','#f2c14e'],['첫훅','첫 장면','#ff7a59'],['배경','배경','#74b6ff'],['단서','단서 소품','#4fd1c5'],['갈등','갈등','#ff7a59'],['반전','반전','#b48cff'],['결말','결말','#5fd38d'],['말투','말투','#74b6ff']];
  function box(){
    var o=$('ypOv');if(o)return o;
    o=document.createElement('div');o.className='pl-ov yp-ov';o.id='ypOv';o.hidden=true;o.setAttribute('role','dialog');o.setAttribute('aria-modal','true');o.setAttribute('aria-label','야담 협업 대본 쓰기');
    o.innerHTML='<div class="pl-box"><div class="pl-head"><b>야담 협업 대본 쓰기</b><div class="yp-steps" id="ypSteps"></div><button type="button" class="pl-x" id="ypX" aria-label="닫기">×</button></div>'+
      '<div class="pl-tabs" role="tablist"><button type="button" role="tab" data-t="chat" aria-selected="false">대화</button><button type="button" role="tab" data-t="plan" aria-selected="true">설계서 · 장 구성</button></div>'+
      '<div class="pl-ws" id="ypWs" data-t="plan"><div class="pl-chat"><div class="pl-pt">AI와 대화</div><div class="pl-msgs" id="ypMsgs" aria-live="polite"></div>'+
      '<div class="pl-in"><input id="ypIn" maxlength="600" placeholder="바꾸고 싶은 점을 말해 주세요" aria-label="기획 대화 입력"><button type="button" id="ypSend">보내기</button></div><div class="pl-turn" id="ypTurn"></div></div>'+
      '<div class="pl-card"><div class="pl-body" id="ypBody"></div><div class="pl-foot" id="ypFoot"></div></div></div></div>';
    document.body.appendChild(o);
    o.addEventListener('click',click);
    o.addEventListener('keydown',function(ev){if(ev.isComposing||ev.keyCode===229)return;if(ev.key==='Escape'){ev.stopPropagation();close()}else if(ev.key==='Enter'&&ev.target.id==='ypIn'){ev.preventDefault();talk()}});
    o.addEventListener('input',input);
    return o;
  }
  function briefNow(){var B=brief();return {topic:String(B.topic||'').trim(),mood:B.mood||'',min:B.min}}
  function open(){if(!busy)load();box().hidden=false;tell({type:'rw-plan-full',on:true});err='';openCh=-1;render();if(!S.plan&&!busy)story('')}
  function close(){var o=$('ypOv');if(o)o.hidden=true;tell({type:'rw-plan-full',on:false})}
  function tab(t){$('ypWs').dataset.t=t;document.querySelectorAll('#ypOv .pl-tabs [data-t]').forEach(function(b){b.setAttribute('aria-selected',String(b.dataset.t===t))})}
  function call(mode,msg,extra,done){
    if(busy)return;var a=aiCtx();if(!a){toast('로그인한 뒤에 쓸 수 있어요');return}
    busy=true;err='';render();
    var body={idToken:a.token(),형식:'야담',mode:mode,분:S.min||brief().min,주제:S.topic,분위기:S.mood,설계서:S.plan,history:S.H.slice(-8).map(function(h){return{role:h.role,text:h.text}}),message:msg||''};
    for(var k in extra)body[k]=extra[k];
    var ac=window.AbortController?new AbortController():null,tm=setTimeout(function(){if(ac)ac.abort()},180000),mine=S;
    fetch(URL_,{method:'POST',headers:{'Content-Type':'application/json'},signal:ac?ac.signal:undefined,body:JSON.stringify(body)})
      .then(function(r){return r.json().catch(function(){return{ok:false}})})
      .then(function(j){clearTimeout(tm);busy=false;if(mine!==S){render();return}
        if(j&&j.ok){if(j.분&&j.분<S.min){S.min=j.분;toast('지금은 '+j.분+'분까지 만들 수 있어 '+j.분+'분으로 짰어요')}if(msg)S.H.push({role:'me',text:msg});S.left=j.남은턴;S.H.push({role:'ai',text:j.reply||'고쳤어요.',질문:j.질문||[]});
          if(j.검토){S.checked=j.검토;S.issues=j.지적||[];S.points=j.쟁점||[]}
          done(j);save()}
        else err=(j&&j.message)||'답을 받지 못했어요. 다시 해 주세요.';
        render()})
      .catch(function(){clearTimeout(tm);busy=false;err='답을 받지 못했어요(시간 초과). 다시 해 주세요.';render()});
  }
  function story(msg,after){
    if(!S.plan){var b=briefNow();S.min=b.min;S.topic=b.topic;S.mood=b.mood}
    call('story',msg,{},function(j){if(!j.설계서)return;S.plan=j.설계서;if(S.ch)S.stale=true;S.ok=false;if(after)after()});
  }
  function chapters(msg){
    call('chapters',msg||'',{장:S.ch||[]},function(j){if(!j.장)return;if(!j.검토){S.checked='';S.issues=[];S.points=[]}S.ch=j.장;S.step=2;S.ok=false;S.stale=false;openCh=-1});
  }
  function redo(i,msg){call('chapter',msg||'이 장을 더 긴장되게',{장:S.ch,번호:i+1},function(j){if(j.장&&S.ch[i]){S.ch[i]=j.장;S.ok=false}})}
  function talk(){
    var v=$('ypIn').value.trim();if(!v||busy)return;$('ypIn').value='';
    if(S.step===2&&S.ch){if(openCh>=0)redo(openCh,v);else story(v,function(){toast('설계서를 고쳤어요. 장 구성은 "장 다시 짜기"를 눌러야 바뀌어요')})}
    else story(v);
  }
  function fatal(){return (S.points||[]).some(function(p){return p.치명})}
  function reviewHtml(){
    var h='';
    (S.points||[]).forEach(function(p,i){h+='<div class="pl-sec yp-point'+(p.치명?' bad':'')+'" style="--c:#e2a23c"><div class="pl-k">'+(p.치명?'꼭 골라 주세요':'골라 주세요')+'</div><div>'+e(p.말)+'</div><div class="yp-ab"><button type="button" data-ab="'+i+':A">A. '+e(p.A)+'</button><button type="button" data-ab="'+i+':B">B. '+e(p.B)+'</button></div></div>'});
    if(S.checked==='완료'&&S.issues.length)h+='<details class="yp-rv"><summary>비평 AI가 '+S.issues.length+'곳을 고쳤어요</summary>'+S.issues.map(function(x){return '<div class="yp-is"><b>'+e(x.문제)+'</b><small>이유: '+e(x.이유)+'</small><small>고친 방법: '+e(x.제안)+'</small><small>그대로 두면: '+e(x.안고치면)+'</small></div>'}).join('')+'</details>';
    else if(S.checked==='실패')h+='<p class="pl-empty">이번에는 비평 검토를 받지 못했어요. 그대로 진행할 수 있어요.</p>';
    return h;
  }
  function planHtml(){
    var P=S.plan;
    var h='<div class="pl-pt">이야기 설계서 · '+e(P.소재)+' · '+(S.min)+'분</div>'+reviewHtml();
    var fld=function(f){return '<div class="pl-sec" style="--c:'+f[2]+'"><div class="pl-k yp-k">'+ic(I[f[0]])+f[1]+'</div><textarea class="yp-ta" rows="1" data-p="'+f[0]+'" aria-label="'+f[1]+'">'+e(P[f[0]])+'</textarea></div>'};
    h+=fld(F[0])+'<div class="pl-sec" style="--c:#f2c14e"><div class="pl-k yp-k">'+ic(I.인물)+'인물</div><div class="yp-who">'+P.인물.map(function(p,i){return '<div class="yp-person"><input data-who="'+i+':이름" value="'+e(p.이름)+'" maxlength="20" aria-label="이름"><textarea class="yp-ta" rows="1" data-who="'+i+':바라는것" aria-label="바라는 것">'+e(p.바라는것)+'</textarea><textarea class="yp-ta yp-sub" rows="1" data-who="'+i+':관계" aria-label="관계">'+e(p.관계)+'</textarea></div>'}).join('')+'</div></div>';
    h+=F.slice(1,6).map(fld).join('');
    h+='<div class="pl-sec" style="--c:#b48cff"><div class="pl-k yp-k">'+ic(I.밝히는장)+'반전을 밝히는 장</div><input class="yp-num" type="number" min="1" max="'+(S.ch?S.ch.length:18)+'" data-p="밝히는장" value="'+e(P.밝히는장)+'" aria-label="반전을 밝히는 장"> 장</div>';
    return h+F.slice(6).map(fld).join('');
  }
  function chHtml(){
    var part=0,many=S.ch.some(function(c){return c.부>1});
    return '<div class="pl-pt">장 구성 · '+S.ch.length+'장 · 장당 약 '+Math.round(S.min/S.ch.length)+'분</div>'+(S.stale?'<p class="yp-warn">설계서가 바뀌었어요. 장을 다시 짜면 반영돼요.</p>':'')+reviewHtml()+
      S.ch.map(function(c,i){
        var head='';if(many&&c.부!==part){part=c.부;head='<div class="yp-part">'+part+'부</div>'}
        var on=openCh===i,rev=+S.plan.밝히는장===i+1;
        return head+'<div class="yp-card'+(on?' on':'')+'"><button type="button" class="yp-chh" data-open="'+i+'" aria-expanded="'+on+'"><i>'+(i+1)+'</i><span><b>'+e(c.제목)+'</b><small>'+e(c.내용)+'</small></span>'+(rev?'<em>'+ic(I.반전)+'반전</em>':'')+'</button>'+
          (on?'<div class="yp-chb"><label>제목<input data-c="'+i+':제목" maxlength="40" value="'+e(c.제목)+'"></label>'+[['내용','내용'],['사건','새 사건'],['관계','바뀌는 관계'],['궁금증','남는 궁금증']].map(function(f){return '<label>'+f[1]+'<textarea class="yp-ta" rows="1" data-c="'+i+':'+f[0]+'">'+e(c[f[0]])+'</textarea></label>'}).join('')+
            '<div class="yp-tools"><button type="button" data-redo="'+i+'">더 긴장되게</button><button type="button" data-ask="1">원하는 대로 고치기</button><button type="button" data-mv="'+i+':-1"'+(i?'':' disabled')+'>↑ 위로</button><button type="button" data-mv="'+i+':1"'+(i<S.ch.length-1?'':' disabled')+'>↓ 아래로</button></div></div>':'')+'</div>';
      }).join('');
  }
  function fit(t){t.style.height='auto';t.style.height=t.scrollHeight+2+'px'}
  function render(){
    if(!$('ypOv')||$('ypOv').hidden)return;
    $('ypSteps').innerHTML=['이야기 설계','장 구성','장별 쓰기 (준비 중)'].map(function(n,i){var k=i+1;return '<button type="button" data-step="'+k+'" class="'+(S.step===k?'on':'')+'"'+(k===3||(k===2&&!S.ch)?' disabled':'')+'><i>'+k+'</i>'+n+'</button>'}).join('');
    var ms=$('ypMsgs');
    ms.innerHTML=S.H.map(function(h,i){var last=i===S.H.length-1&&h.role==='ai';return '<div class="pl-m '+(h.role==='ai'?'ai':'me')+'">'+e(h.text)+(last&&h.질문?h.질문.map(function(q){return '<div class="pl-q">'+e(q.말)+'<div class="pl-chips">'+q.보기.map(function(v){return '<button type="button" data-a="'+e(q.말+' → '+v)+'">'+e(v)+'</button>'}).join('')+'</div></div>'}).join(''):'')+'</div>'}).join('')+
      (busy?'<div class="pl-m ai">AI가 쓰고 검토하는 중이에요. 1~2분 걸릴 수 있어요…</div>':'')+(err?'<div class="pl-m ai yp-err">'+e(err)+'</div>':'');
    ms.scrollTop=ms.scrollHeight;
    $('ypTurn').innerHTML='<span>'+(S.left!=null?'남은 대화 '+S.left+'번':'')+'</span><span>'+(S.step===2&&openCh>=0?(openCh+1)+'장을 고쳐요':'설계서를 고쳐요')+'</span>';
    var body=$('ypBody'),top=body.scrollTop;
    body.innerHTML=!S.plan?'<p class="pl-empty">'+(busy?'이야기 설계서를 만들고 있어요…':'설계서를 만들지 못했어요.')+'</p>':(S.step===2&&S.ch?chHtml():planHtml());
    body.querySelectorAll('.yp-ta').forEach(fit);body.scrollTop=top;body.inert=busy;   /* 답을 기다리는 동안 고치면 답이 덮어써서 잠근다 */
    var f=$('ypFoot');
    if(!S.plan)f.innerHTML='<button type="button" class="pl-go" data-go="story"'+(busy?' disabled':'')+'>설계서 만들기</button>';
    else if(S.step===1)f.innerHTML=(S.ch?'<button type="button" class="yp-ghost" data-go="chapters"'+(busy?' disabled':'')+'>장 다시 짜기</button>':'')+'<button type="button" class="pl-go" data-go="'+(S.ch?'see':'chapters')+'"'+(busy||fatal()?' disabled':'')+'>'+(S.ch?'장 구성 보기':'이 설계서로 장 구성 짜기')+'</button><button type="button" class="yp-link" data-go="new"'+(busy?' disabled':'')+'>처음부터 새로 (지금 주제·길이로)</button>';
    else f.innerHTML='<button type="button" class="yp-ghost" data-go="chapters"'+(busy?' disabled':'')+'>장 다시 짜기</button><button type="button" class="pl-go" data-go="ok"'+(busy||fatal()||S.stale||S.ok?' disabled':'')+'>'+(S.ok?'장 구성 확정됨 · 장별 쓰기는 준비 중이에요':'이 장 구성으로 확정')+'</button>';
  }
  function input(ev){
    var t=ev.target,v=t.value,x;
    if(t.dataset.p){S.plan[t.dataset.p]=t.dataset.p==='밝히는장'?Math.max(1,Math.min(S.ch?S.ch.length:18,+v||1)):v;if(S.ch)S.stale=true}
    else if(t.dataset.who){x=t.dataset.who.split(':');S.plan.인물[+x[0]][x[1]]=v;if(S.ch)S.stale=true}
    else if(t.dataset.c){x=t.dataset.c.split(':');S.ch[+x[0]][x[1]]=v}
    else return;
    if(t.classList.contains('yp-ta'))fit(t);S.ok=false;save();
    var go=document.querySelector('#ypFoot [data-go=ok]');if(go){go.disabled=busy||fatal()||S.stale;go.textContent='이 장 구성으로 확정'}
  }
  function click(ev){
    var t=ev.target.closest('button');if(!t||t.disabled)return;var d=t.dataset,x;
    if(t.id==='ypX')close();
    else if(t.id==='ypSend')talk();
    else if(d.t)tab(d.t);
    else if(d.step){S.step=+d.step;openCh=-1;save();render()}
    else if(d.a){if(!busy)story(d.a)}
    else if(d.ab){if(busy)return;x=d.ab.split(':');var p=S.points[+x[0]],msg=p.말+' → '+p[x[1]]+' 쪽으로 해 주세요';
      var clear=function(){S.points=S.points.filter(function(q){return q!==p})};   /* 새 검토 결과가 온 뒤에는 그대로 둔다 */
      if(S.step===2&&S.ch)call('chapters',msg,{장:S.ch},function(j){if(!j.장)return;clear();S.ch=j.장;S.ok=false});
      else story(msg,clear)}
    else if(d.open!=null){openCh=openCh===+d.open?-1:+d.open;render()}
    else if(d.redo!=null){if(!busy)redo(+d.redo)}
    else if(d.ask){tab('chat');$('ypIn').focus()}
    else if(d.mv){x=d.mv.split(':');var i=+x[0],j=i+(+x[1]),c=S.ch.splice(i,1)[0];S.ch.splice(j,0,c);openCh=j;S.ok=false;save();render()}
    else if(d.go==='story')story('');
    else if(d.go==='chapters'){if(!S.ch||confirm('장 구성을 새로 짤까요? 직접 고친 장 내용은 바뀔 수 있어요.'))chapters('')}
    else if(d.go==='see'){S.step=2;save();render()}
    else if(d.go==='ok'){S.ok=true;save();render();toast('장 구성을 저장했어요')}
    else if(d.go==='new'){if(confirm('지금 설계서와 장 구성을 지우고 새로 만들까요?')){S=blank();openCh=-1;save();render();story('')}}
  }
  function sync(){var b=$('ypOpen');if(b)b.hidden=!(cfg.kind==='yadam'&&aiCtx()&&admin())}
  document.addEventListener('click',function(ev){var t=ev.target;if(!t.closest)return;if(t.closest('#ypOpen'))open();else if(t.closest('.paths button'))setTimeout(sync,0)});
  setTimeout(sync,0);setTimeout(sync,1500);   /* 이 파일이 화면보다 늦게 실리고, 관리자 확인(포인트 조회)은 더 늦게 올 수 있다 */
  return {sync:sync};
}
