/* [2026-12-24 야담 협업 ③] 야담 협업 대본 — 기획(이야기 설계서) → 장 구성. 창 모양은 협업 대본(.pl-*)을 같이 쓴다.
   서버 script-plan 의 야담 갈래(대본_기획 v1.2). ④ 장별 쓰기: 대본_AI쓰기 v1.20(요청문은 서버). 제작 연결(⑥) 전이라 지금은 관리자에게만 보인다. 저장은 이 브라우저(localStorage). */
function rwYadamPlan(env){
  var $=env.$,cfg=env.cfg,aiCtx=env.aiCtx,tell=env.tell,toast=env.toast,brief=env.brief;
  var URL_='https://bald-buffalo.pikapod.net/webhook/script-plan',KEY='rw_yadam_plan';
  var S=null,busy=false,err='',openCh=-1,dirty=false;
  function blank(){return {id:'',step:1,plan:null,ch:null,ok:false,H:[],issues:[],points:[],checked:'',left:null,asked:'',min:0,topic:'',mood:'',stale:false}}
  function who(){var a=aiCtx();if(!a)return '';try{return JSON.parse(atob(a.token().split('.')[1].replace(/-/g,'+').replace(/_/g,'/'))).email||''}catch(e){return ''}}
  /* [2026-12-24] 설계서 여러 개(계정마다 최근 10개, 마지막으로 연 지 30일). 한 개만 저장하던 옛 칸(KEY)은 처음 읽을 때 목록으로 옮긴다 */
  var LIST=KEY+'s',MAX=10;
  function all(){
    var a=[];try{a=JSON.parse(localStorage.getItem(LIST)||'[]')}catch(x){}if(!Array.isArray(a))a=[];
    try{var o=JSON.parse(localStorage.getItem(KEY)||'null');if(o){if(o.S&&o.S.plan){o.S.id=o.S.id||rid();a.unshift(o)}localStorage.setItem(LIST,JSON.stringify(a));localStorage.removeItem(KEY)}}catch(x){}
    return a.filter(function(o){return o&&o.S&&o.S.plan&&Date.now()-o.t<30*864e5})}
  function mine(){var w=who();return all().filter(function(o){return o.who===w}).sort(function(a,b){return b.t-a.t})}
  function put(a){for(;;){try{localStorage.setItem(LIST,JSON.stringify(a));return}catch(x){if(a.length<2)return;a.pop()}}}
  function load(){var m=mine()[0];S=m?m.S:blank()}
  function save(){
    if(!S.plan)return;S.id=S.id||rid();var w=who(),n=0;
    put([{who:w,t:Date.now(),S:S}].concat(all().filter(function(o){return o.S.id!==S.id}).sort(function(a,b){return b.t-a.t})).filter(function(o){return o.who!==w||++n<=MAX}))}
  function forget(id){put(all().filter(function(o){return o.S.id!==id}));if(S.id===id){S=blank();openCh=-1}}
  function admin(){try{return !!(window.parent&&window.parent!==window&&window.parent.__rwIsAdmin&&window.parent.__rwIsAdmin())}catch(e){return false}}
  function e(t){return String(t==null?'':t).replace(/[&<>"']/g,function(c){return{'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]})}
  function ic(d){return '<svg viewBox="0 0 24 24" aria-hidden="true">'+d+'</svg>'}
  var I={제목:'<path d="M5 6h14M12 6v13"/>',소재:'<path d="M5 4h11l3 3v13H5zM8 11h8M8 15h6"/>',인물:'<circle cx="12" cy="8" r="3.5"/><path d="M5 20c1-4 4-6 7-6s6 2 7 6"/>',배경:'<path d="M3 19l6-9 4 5 3-4 5 8z"/>',단서:'<circle cx="10" cy="10" r="5"/><path d="M14 14l6 6"/>',갈등:'<path d="M13 3L5 13.5h6L10 21l8-10.5h-6z"/>',반전:'<path d="M4 9h13l-3.5-3.5M20 15H7l3.5 3.5"/>',밝히는장:'<path d="M6 21V4h11l-2 4 2 4H6"/>',결말:'<path d="M5 12l4 4L19 6"/>',첫훅:'<path d="M4 12s3-6 8-6 8 6 8 6-3 6-8 6-8-6-8-6z"/><circle cx="12" cy="12" r="2.5"/>',말투:'<path d="M4 5h16v11H9l-5 4z"/>'};
  var F=[['제목','제목','#f2c14e'],['첫훅','첫 장면','#ff7a59'],['배경','배경','#74b6ff'],['단서','단서 소품','#4fd1c5'],['갈등','갈등','#ff7a59'],['반전','반전','#b48cff'],['결말','결말','#5fd38d'],['말투','말투','#74b6ff']];
  function box(){
    var o=$('ypOv');if(o)return o;
    o=document.createElement('div');o.className='pl-ov yp-ov';o.id='ypOv';o.hidden=true;o.setAttribute('role','dialog');o.setAttribute('aria-modal','true');o.setAttribute('aria-label','야담 협업 대본 쓰기');
    o.innerHTML='<div class="pl-box"><div class="pl-head"><b>야담 협업 대본 쓰기</b><span class="yp-do" id="ypDo"></span><nav class="cw-nav yp-steps-h" id="ypSteps"></nav><span class="cw-acts"><button type="button" class="yp-new" id="ypList" data-go="list" hidden>'+ic('<path d="M9 6h11M9 12h11M9 18h11M4 6h.01M4 12h.01M4 18h.01"/>')+'설계서 목록</button><button type="button" class="yp-new" id="ypNew" data-go="new" title="지금 주제·길이로 처음부터 새로 만들어요" hidden>'+ic('<path d="M4 12a8 8 0 1 0 2.5-5.8M4 4v5h5"/>')+'처음부터 새로</button><button type="button" class="pl-x" id="ypX" aria-label="닫기">×</button></span></div>'+
      '<div class="pl-tabs" role="tablist"><button type="button" role="tab" data-t="chat" aria-selected="false">대화</button><button type="button" role="tab" data-t="plan" aria-selected="true">설계서 · 장 구성</button></div>'+
      '<div class="pl-ws" id="ypWs" data-t="plan"><div class="pl-chat"><div class="yp-top"><div class="pl-pt">AI와 대화</div></div><div class="pl-msgs" id="ypMsgs" aria-live="polite"></div>'+
      '<div class="pl-in"><input id="ypIn" maxlength="600" placeholder="바꾸고 싶은 점을 말해 주세요" aria-label="기획 대화 입력"><button type="button" id="ypSend">보내기</button></div><div class="pl-turn" id="ypTurn"></div><div class="yp-len" id="ypLen"></div></div>'+
      '<div class="pl-card"><div class="yp-top yp-top-r"><span class="yp-badge" id="ypBadge"></span></div><div class="yp-len yp-len-m" id="ypLenM"></div><div class="pl-body" id="ypBody"></div><div class="pl-foot" id="ypFoot"></div></div></div></div>';
    document.body.appendChild(o);
    o.addEventListener('click',click);
    o.addEventListener('keydown',function(ev){if(ev.isComposing||ev.keyCode===229)return;if(ev.key==='Escape'){ev.stopPropagation();close()}else if(ev.key==='Enter'&&ev.target.id==='ypIn'){ev.preventDefault();talk()}});
    o.addEventListener('input',input);
    return o;
  }
  function briefNow(){var B=brief();return {topic:String(B.topic||'').trim(),mood:B.mood||'',min:B.min}}
  /* 지난 설계서가 있는데 지금 「대본 내용」·길이가 다르면 오른쪽에서 먼저 고른다 */
  var pick=false;
  function differs(){var b=briefNow();return !!(S.plan&&b.topic&&(b.topic!==S.topic||b.min!==(S.bmin||S.min)))}
  function pickHtml(){var b=briefNow(),t=b.topic.length>40?b.topic.slice(0,40)+'…':b.topic,L=mine();
    return '<div class="yp-ch"><b>'+ic('<path d="M3 6h7l2 2h9v11H3z"/>')+'어떤 설계서로 시작할까요?</b>'+
      '<button type="button" class="new" data-go="fresh"'+(b.topic?'':' disabled')+'><strong>'+ic('<path d="M12 5v14M5 12h14"/>')+'새 내용으로 설계서 만들기</strong><small>'+(b.topic?'대본 내용: '+e(t)+' · '+b.min+'분':'「대본 내용」을 먼저 적어 주세요')+'</small></button>'+
      L.map(function(o){var x=o.S,d=new Date(o.t),on=x.id===S.id;return '<div class="yp-saved'+(on?' on':'')+'"><button type="button" data-use="'+e(x.id)+'"><strong>'+ic(I.소재)+e(x.plan.제목||x.topic)+'</strong><small>'+x.min+'분 · '+(d.getMonth()+1)+'월 '+d.getDate()+'일'+(x.ch?' · '+x.ch.length+'장':'')+(on?' · ✓ 최근':'')+'</small></button>'+
        '<button type="button" class="del" data-del="'+e(x.id)+'" title="삭제" aria-label="'+e(x.plan.제목||x.topic)+' 삭제">'+ic('<path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13M10 11v5M14 11v5"/>')+'</button></div>'}).join('')+
      '<p>설계서는 이 브라우저에 최근 '+MAX+'개까지, 마지막으로 연 지 30일 동안 저장돼요.'+(L.length>=MAX?' 새로 만들면 가장 오래된 것이 지워져요.':'')+'</p></div>'}
  function open(){if(!busy)load();pick=!busy&&(differs()||mine().length>1);box().hidden=false;tell({type:'rw-plan-full',on:true});err='';openCh=-1;if(pick)tab('plan');render();if(!S.plan&&!busy)story('')}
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
  var 내용없음='대본 내용을 먼저 적어 주세요';
  function tryOpen(){if(!busy)load();if(!S.plan&&!briefNow().topic){toast(내용없음);$('topicIn').focus();return}open()}
  function story(msg,after){
    if(!S.plan&&!briefNow().topic){err=내용없음+'. 창을 닫고 「대본 내용」 칸에 적어 주세요.';render();return}
    if(!S.plan){var b=briefNow();S.min=b.min;S.bmin=b.min;S.topic=b.topic;S.mood=b.mood}
    call('story',msg,{},function(j){if(!j.설계서)return;S.plan=j.설계서;if(S.ch)S.stale=true;S.ok=false;if(after)after()});
  }
  function chapters(msg){
    if(!canDrop())return;
    call('chapters',msg||'',{장:S.ch||[]},function(j){if(!j.장)return;if(!j.검토){S.checked='';S.issues=[];S.points=[]}S.ch=j.장;S.w={};S.step=2;S.ok=false;S.stale=false;openCh=-1});
  }
  function redo(i,msg){call('chapter',msg||'이 장을 더 긴장되게',{장:S.ch,번호:i+1},function(j){if(j.장&&S.ch[i]){j.장.k=S.ch[i].k;markOld(i);S.ch[i]=j.장;S.ok=false}})}
  /* ── ④ 장별 쓰기: 장마다 조각(5분 안팎)으로 쓰고 조각마다 저장. 쓴 글은 장의 k 에 붙어 순서를 바꿔도 따라간다 ── */
  var wr=null,stopW=false;
  function rid(){try{if(crypto.randomUUID)return crypto.randomUUID()}catch(x){}return Date.now().toString(36)+'-'+Math.random().toString(36).slice(2,10)}
  function hash(t){var h=0;for(var i=0;i<t.length;i++)h=(h*31+t.charCodeAt(i))|0;return (h>>>0).toString(36)}
  function W(i){S.w=S.w||{};var c=S.ch[i];if(!c.k)c.k=rid();return S.w[c.k]||(S.w[c.k]={})}
  function done(i){return !!W(i).text}
  function count(){var n=0;if(S.ch)S.ch.forEach(function(c,i){if(done(i))n++});return n}
  function started(){return !!S.ch&&S.ch.some(function(c,i){return done(i)||!!W(i).job})}
  function canDrop(){return !started()||confirm('장 구성이 바뀌면 지금까지 쓴 글이 지워져요. 계속할까요?')}
  function markOld(from){for(var j=from;j<S.ch.length;j++)if(done(j))W(j).old=true}
  function cut(){var per=S.min/S.ch.length,n=Math.max(1,Math.ceil(per/5));return {n:n,min:Math.round(per/n*100)/100}}
  function partIndex(i,p){return i*cut().n+p}
  function rate(){var r=0;try{r=Number((window.parent||window).__rwCollabRate)}catch(e){}return r>=0.1&&r<=5?r:0.5}   /* 설정 롱폼_야담_협업_분당P (사이트설정 long.collabPerMin) */
  function cost(i,again){var r=rate(),c=cut(),sum=0,from=(W(i).job&&W(i).job.parts.length)||0;for(var p=from;p<c.n;p++)sum+=(partIndex(i,p)||again)?c.min*r:Math.max(3,c.min*r);return Math.round(sum*10)/10}
  function rest(){var sum=0;S.ch.forEach(function(c,i){if(!done(i))sum+=cost(i)});return Math.round(sum*10)/10}
  function body(a,i,p,job){
    var c=cut(),sums=[],facts=[];
    for(var j=0;j<i;j++){var w=W(j);sums.push(w.sum||'');facts=facts.concat(w.facts||[])}
    if(p)sums.push(job.sums.join(' '));
    facts=facts.concat(job.facts);if(facts.length>60)facts=facts.slice(0,30).concat(facts.slice(-30));
    var prev=p?job.parts[p-1]:(i?W(i-1).text||'':'');
    return {planMode:a.mode(),kind:'yadam',minutes:c.min,partIndex:partIndex(i,p),partTotal:Math.max(2,S.ch.length*c.n),
      협업:{설계서:S.plan,장:S.ch.map(function(x){return {부:x.부,제목:x.제목,내용:x.내용,사건:x.사건,관계:x.관계,궁금증:x.궁금증}}),번호:i+1,조각:p+1,다시:job.again,조각수:c.n,요약:sums,확정:facts,앞끝:prev.slice(-700),요청:job.req,분당글자:env.cpm()}};
  }
  async function writeOne(i,req){
    var w=W(i),a=aiCtx();
    var c=S.ch[i],base=hash(JSON.stringify([S.plan,c.제목,c.내용,c.사건,c.관계,c.궁금증,cut()]));
    if(w.job&&w.job.base!==base&&w.job.parts.length){if(!confirm((i+1)+'장을 쓰다 멈춘 뒤 내용이 바뀌었어요. 처음부터 다시 쓸까요? 다시 쓰는 만큼 포인트가 들어요.')){stopW=true;return}w.job={req:w.job.req,again:w.job.again,parts:[],sums:[],facts:[],fixes:[],ids:[],sigs:[]}}
    if(!w.job||(req!=null&&req!==w.job.req))w.job={req:req||'',again:!!w.text,parts:[],sums:[],facts:[],fixes:[],ids:[],sigs:[]};
    var job=w.job,n=cut().n;job.base=base;
    for(var p=job.parts.length;p<n;p++){
      wr={i:i,p:p,n:n};render();
      var b=body(a,i,p,job),sig=hash(JSON.stringify(b));
      if(!job.ids[p]||(job.sigs[p]!==sig&&job.lost!==p)){job.ids[p]=rid();job.sigs[p]=sig}
      save();
      b.reqId=job.ids[p];b.idToken=a.token();
      var ac=window.AbortController?new AbortController():null,tm=setTimeout(function(){if(ac)ac.abort()},300000),d=null,ok=false;
      try{var r=await fetch(a.url,{method:'POST',headers:{'Content-Type':'application/json'},signal:ac?ac.signal:undefined,body:JSON.stringify(b)});d=await r.json().catch(function(){return null});ok=r.ok&&d&&d.ok}
      catch(x){job.lost=p;save();throw new Error('답을 받지 못했어요(연결 끊김·시간 초과). 잠시 뒤 다시 눌러 주세요. 같은 요청은 포인트가 두 번 빠지지 않아요.')}
      finally{clearTimeout(tm)}
      delete job.lost;
      if(!ok){if(d&&d.expired){job.ids[p]='';save()}throw new Error((d&&d.message)||'AI가 응답하지 못했어요. 다시 해 주세요.')}
      job.parts.push(String(d.text||'').trim());job.sums.push(d.summary||'');job.facts=job.facts.concat(d.facts||[]);job.fixes=job.fixes.concat(d.fixes||[]);save();
      if(a.refresh)a.refresh();
    }
    var again=job.again;
    w.text=job.parts.join('\n\n');w.sum=job.sums.join(' ').slice(0,900);w.facts=job.facts.slice(0,18);w.fixes=job.fixes;w.old=false;delete w.job;
    if(again)markOld(i+1);save();
  }
  async function write(list,req){
    if(busy)return;var a=aiCtx();if(!a){toast('로그인한 뒤에 쓸 수 있어요');return}
    if(a.mode()!=='paid'){toast('장별 쓰기는 정식 모드에서 쓸 수 있어요');return}
    var need=Math.round(list.reduce(function(t,i){return t+cost(i,done(i))},0)*10)/10,have=a.balance?a.balance():null;
    if(have!==null&&have<need){toast('포인트가 부족해요. 필요 '+need+'P / 보유 '+have+'P');return}
    busy=true;err='';stopW=false;var mine=S;
    try{for(var x=0;x<list.length;x++){await writeOne(list[x],req);if(stopW||mine!==S)break}}
    catch(x){err=(x&&x.message)||'쓰지 못했어요. 다시 해 주세요.'}
    busy=false;wr=null;render();if(err)toast(err);
  }
  function missing(){var a=[];S.ch.forEach(function(c,i){if(!done(i))a.push(i)});return a}
  function wHtml(){
    var c=cut();
    return (S.stale?'<p class="yp-warn">설계서가 장 구성 뒤에 바뀌었어요. 앞으로 쓰는 장에는 새 설계서가 들어가요.</p>':'')+(err?'<p class="yp-warn">'+e(err)+'</p>':'')+
      S.ch.map(function(ch,i){
        var w=W(i),on=openCh===i,now=wr&&wr.i===i,st=now?'쓰는 중'+(wr.n>1?' '+(wr.p+1)+'/'+wr.n:''):w.job?'쓰다 멈춤':w.old?'앞 내용이 바뀌었어요':w.text?w.text.length.toLocaleString()+'자':'쓰기 전';
        var h='<div class="yp-card'+(on?' on':'')+'"><button type="button" class="yp-chh" data-open="'+i+'" aria-expanded="'+on+'"><i>'+(i+1)+'</i><span><b>'+e(ch.제목)+'</b><small class="yp-st'+(w.old||w.job?' warn':w.text?' ok':'')+'">'+st+'</small></span></button>';
        if(on){
          h+='<div class="yp-chb">';
          if(w.text)h+='<textarea class="yp-ta yp-body" rows="4" data-wt="'+i+'" aria-label="'+(i+1)+'장 본문"'+(busy?' disabled':'')+'>'+e(w.text)+'</textarea>';
          else h+='<p class="pl-empty">'+e(ch.내용)+'</p>';
          if(w.fixes&&w.fixes.length)h+='<details class="yp-rv"><summary>비평 AI가 '+w.fixes.length+'곳을 고쳤어요</summary>'+w.fixes.map(function(f){return '<div class="yp-is"><small>'+e(f)+'</small></div>'}).join('')+'</details>';
          if(w.job&&!now)h+='<div class="yp-tools"><button type="button" data-res="'+i+'"'+(busy?' disabled':'')+'>이어 쓰기 · 약 '+cost(i,w.job.again)+'P</button><button type="button" data-drop="'+i+'"'+(busy?' disabled':'')+'>쓰다 만 것 버리기</button></div>';
          else if(w.text)h+='<label>다시 쓰기 요청 (한 줄)<input id="ypRe" maxlength="200" placeholder="예: 대화를 늘려 주세요"'+(busy?' disabled':'')+'></label><div class="yp-tools"><button type="button" data-rw="'+i+'"'+(busy?' disabled':'')+'>이 장 다시 쓰기 · 약 '+cost(i,true)+'P</button></div>';
          h+='</div>';
        }
        return h+'</div>';
      }).join('');
  }
  function wFoot(){
    if(busy)return '<button type="button" class="yp-ghost" data-go="stop"'+(stopW?' disabled':'')+'>'+(stopW?'이 장까지 쓰고 멈춰요':'이 장까지만 쓰고 멈추기')+'</button><button type="button" class="pl-go" disabled>쓰는 중이에요… 창을 닫아도 화면을 벗어나지 않으면 계속 써요</button>';
    var m=missing();
    if(!m.length)return '<button type="button" class="pl-go" data-go="export">작업실로 옮기기</button><p class="pl-empty">옮긴 뒤 작업실에서 인트로를 붙이고 확정해 주세요.</p>';
    if(!count())return '<button type="button" class="pl-go" data-go="first">1장 먼저 쓰기 · 약 '+cost(0)+'P</button>';
    return '<button type="button" class="pl-go" data-go="all">이대로 계속 — 남은 '+m.length+'장 쓰기 · 약 '+rest()+'P</button>';
  }
  function planDoc(){   /* 확정 설계서 → 제작에 넘기는 글(그림의 인물·배경·반전 기준). 낭독에는 들어가지 않는다 */
    var p=S.plan||{},who=(p.인물||[]).map(function(x){return x&&x.이름?'- '+[x.이름,x.바라는것,x.관계].filter(Boolean).join(' / '):''}).filter(Boolean);
    return [['배경',p.배경],['인물',who.length?'\n'+who.join('\n'):''],['단서',p.단서],['갈등',p.갈등],['반전',p.반전],['결말',p.결말]].filter(function(x){return x[1]}).map(function(x){return x[0]+': '+(x[0]==='인물'?x[1]:String(x[1]).replace(/\s+/g,' ').trim())}).join('\n');
  }
  function exportW(){
    var t=S.ch.map(function(c,i){return '제'+(i+1)+'장 '+c.제목+'\n\n'+W(i).text}).join('\n\n');
    close();env.apply(t,String((S.plan&&S.plan.제목)||'').trim(),planDoc());
  }
  function talk(){
    var v=$('ypIn').value.trim();if(!v||busy)return;$('ypIn').value='';
    if(S.step===3){toast('글은 장을 펼쳐 「다시 쓰기 요청」에 적어 주세요');return}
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
    var h=reviewHtml();
    var fld=function(f){return '<div class="pl-sec" style="--c:'+f[2]+'"><div class="pl-k yp-k">'+ic(I[f[0]])+f[1]+'</div><textarea class="yp-ta" rows="1" data-p="'+f[0]+'" aria-label="'+f[1]+'">'+e(P[f[0]])+'</textarea></div>'};
    h+=fld(F[0])+'<div class="pl-sec" style="--c:#f2c14e"><div class="pl-k yp-k">'+ic(I.인물)+'인물</div><div class="yp-who">'+P.인물.map(function(p,i){return '<div class="yp-person"><input data-who="'+i+':이름" value="'+e(p.이름)+'" maxlength="20" aria-label="이름"><textarea class="yp-ta" rows="1" data-who="'+i+':바라는것" aria-label="바라는 것">'+e(p.바라는것)+'</textarea><textarea class="yp-ta yp-sub" rows="1" data-who="'+i+':관계" aria-label="관계">'+e(p.관계)+'</textarea></div>'}).join('')+'</div></div>';
    h+=F.slice(1,6).map(fld).join('');
    h+='<div class="pl-sec" style="--c:#b48cff"><div class="pl-k yp-k">'+ic(I.밝히는장)+'반전을 밝히는 장</div><input class="yp-num" type="number" min="1" max="'+(S.ch?S.ch.length:18)+'" data-p="밝히는장" value="'+e(P.밝히는장)+'" aria-label="반전을 밝히는 장"> 장</div>';
    return h+F.slice(6).map(fld).join('');
  }
  function chHtml(){
    var part=0,many=S.ch.some(function(c){return c.부>1});
    return (S.stale?'<p class="yp-warn">설계서가 바뀌었어요. 장을 다시 짜면 반영돼요.</p>':'')+reviewHtml()+
      S.ch.map(function(c,i){
        var head='';if(many&&c.부!==part){part=c.부;head='<div class="yp-part">'+part+'부</div>'}
        var on=openCh===i,rev=+S.plan.밝히는장===i+1;
        return head+'<div class="yp-card'+(on?' on':'')+'"><button type="button" class="yp-chh" data-open="'+i+'" aria-expanded="'+on+'"><i>'+(i+1)+'</i><span><b>'+e(c.제목)+'</b><small>'+e(c.내용)+'</small></span>'+(rev?'<em>'+ic(I.반전)+'반전</em>':'')+'</button>'+
          (on?'<div class="yp-chb"><label>제목<input data-c="'+i+':제목" maxlength="40" value="'+e(c.제목)+'"></label>'+[['내용','내용'],['사건','새 사건'],['관계','바뀌는 관계'],['궁금증','남는 궁금증']].map(function(f){return '<label>'+f[1]+'<textarea class="yp-ta" rows="1" data-c="'+i+':'+f[0]+'">'+e(c[f[0]])+'</textarea></label>'}).join('')+
            '<div class="yp-tools"><button type="button" data-redo="'+i+'">더 긴장되게</button><button type="button" data-ask="1">원하는 대로 고치기</button><button type="button" data-mv="'+i+':-1"'+(i?'':' disabled')+'>↑ 위로</button><button type="button" data-mv="'+i+':1"'+(i<S.ch.length-1?'':' disabled')+'>↓ 아래로</button></div></div>':'')+'</div>';
      }).join('');
  }
  /* 영상 길이 막대: 장마다 한 칸, 쓴 글만큼 채운다(작업실과 같은 계산 = 띄어쓰기 뺀 글자 ÷ 분당 글자) */
  function lenHtml(){
    var T=+(S.min||brief().min)||0;if(!T)return '';
    var n=S.ch?S.ch.length:1,per=T/n,sum=0,all=!!S.ch,segs='',r=function(x){return Math.round(x*10)/10};
    for(var i=0;i<n;i++){
      var w=S.ch?W(i):{},t=w.text||(w.job?w.job.parts.join(''):''),m=t.replace(/\s/g,'').length/env.cpm();
      sum+=m;if(!w.text)all=false;
      segs+='<i title="'+(S.ch?(i+1)+'장 · ':'')+(t?'약 '+r(m):'목표 '+r(per))+'분"><u style="width:'+Math.min(100,m/per*100)+'%"></u></i>';
    }
    var off=all&&(sum<T*.9||sum>T*1.1);
    return '<div class="yp-lr"><span>영상 길이</span><b>'+(sum?'지금 '+r(sum)+'분 / ':'')+'목표 '+r(T)+'분</b></div><div class="yp-bar'+(off?' off':'')+'">'+segs+'</div>'+
      (off?'<small>목표보다 '+r(Math.abs(sum-T))+'분 '+(sum<T?'짧아요':'길어요')+'</small>':'');
  }
  function lenDraw(){var h=lenHtml();$('ypLen').innerHTML=h;$('ypLenM').innerHTML=h}
  function fit(t){t.style.height='auto';t.style.height=t.scrollHeight+2+'px'}
  function render(){
    if(!$('ypOv')||$('ypOv').hidden)return;
    $('ypSteps').innerHTML=['기획','구간 구성','대본 쓰기'].map(function(n,i){var k=i+1;var ok=S.step!==k&&(k===1?!!S.ch:k===2?!!(S.ch&&S.ok):!!(S.ch&&!missing().length));return '<button type="button" data-step="'+k+'" class="'+(S.step===k?'on':ok?'done':'')+'"'+((k===2&&!S.ch)||(k===3&&!(S.ch&&(S.ok||started())))?' disabled':'')+'><i>'+(ok?'✓':k)+'</i>'+n+'</button>'}).join('');
    var bd=!S.plan?S.min+'분':S.step===3&&S.ch?count()+'/'+S.ch.length+'장 · 장당 약 '+Math.round(S.min/S.ch.length)+'분':S.step===2&&S.ch?S.ch.length+'장 · 장당 약 '+Math.round(S.min/S.ch.length)+'분':S.plan.소재+' · '+S.min+'분';
    $('ypBadge').textContent=S.min?bd:'';
    $('ypNew').hidden=pick||!(S.plan&&S.step===1);$('ypList').hidden=pick||!S.plan;$('ypList').disabled=busy;$('ypWs').classList.toggle('yp-pick',pick);$('ypSteps').inert=pick;
    ['ypMsgs','ypIn','ypSend'].forEach(function(id){$(id).inert=pick});$('ypNew').disabled=busy;
    $('ypDo').textContent=['대본 계획(설계)서 구상하기','설계서대로 장 나누기','장별로 대본 쓰기'][(S.step===2||S.step===3)&&S.ch?S.step-1:0];
    var ms=$('ypMsgs');
    ms.innerHTML=S.H.map(function(h,i){var last=i===S.H.length-1&&h.role==='ai';return '<div class="pl-m '+(h.role==='ai'?'ai':'me')+'">'+e(h.text)+(last&&h.질문?h.질문.map(function(q){return '<div class="pl-q">'+e(q.말)+'<div class="pl-chips">'+q.보기.map(function(v){return '<button type="button" data-a="'+e(q.말+' → '+v)+'">'+e(v)+'</button>'}).join('')+'</div></div>'}).join(''):'')+'</div>'}).join('')+
      (busy?'<div class="pl-m ai">AI가 쓰고 검토하는 중이에요. 1~2분 걸릴 수 있어요…</div>':'')+(err?'<div class="pl-m ai yp-err">'+e(err)+'</div>':'');
    ms.scrollTop=ms.scrollHeight;
    $('ypTurn').innerHTML='<span>'+(S.left!=null?'남은 대화 '+S.left+'번':'')+'</span><span>'+(S.step===3?'':S.step===2&&openCh>=0?(openCh+1)+'장을 고쳐요':'설계서를 고쳐요')+'</span>';
    lenDraw();
    var body=$('ypBody'),top=body.scrollTop;
    body.innerHTML=!S.plan?'<p class="pl-empty">'+(busy?'이야기 설계서를 만들고 있어요…':'설계서를 만들지 못했어요.')+'</p>':(S.step===3&&S.ch?wHtml():S.step===2&&S.ch?chHtml():planHtml());
    body.querySelectorAll('.yp-ta').forEach(fit);body.scrollTop=top;body.inert=busy&&!(wr&&S.step===3);   /* 답을 기다리는 동안 고치면 답이 덮어써서 잠근다 */
    var f=$('ypFoot');
    if(pick){body.innerHTML=pickHtml();body.inert=false;f.innerHTML=''}
    else if(S.step===3&&S.ch)f.innerHTML=wFoot();
    else if(!S.plan)f.innerHTML='<button type="button" class="pl-go" data-go="story"'+(busy?' disabled':'')+'>설계서 만들기</button>';
    else if(S.step===1)f.innerHTML=(S.ch?'<button type="button" class="yp-ghost" data-go="chapters"'+(busy?' disabled':'')+'>장 다시 짜기</button>':'')+'<button type="button" class="pl-go" data-go="'+(S.ch?'see':'chapters')+'"'+(busy||fatal()?' disabled':'')+'>'+(S.ch?'장 구성 보기':'이 설계서로 장 구성 짜기')+'</button>';
    else f.innerHTML='<button type="button" class="yp-ghost" data-go="chapters"'+(busy?' disabled':'')+'>장 다시 짜기</button><button type="button" class="pl-go" data-go="ok"'+(busy||fatal()||S.stale?' disabled':'')+'>'+(S.ok?'장별 쓰기로':'이 장 구성으로 확정')+'</button>';
  }
  function input(ev){
    var t=ev.target,v=t.value,x;
    if(t.dataset.wt!=null){var i=+t.dataset.wt;W(i).text=v;markOld(i+1);fit(t);save();lenDraw();return}
    if(t.dataset.p){S.plan[t.dataset.p]=t.dataset.p==='밝히는장'?Math.max(1,Math.min(S.ch?S.ch.length:18,+v||1)):v;if(S.ch)S.stale=true}
    else if(t.dataset.who){x=t.dataset.who.split(':');S.plan.인물[+x[0]][x[1]]=v;if(S.ch)S.stale=true}
    else if(t.dataset.c){x=t.dataset.c.split(':');S.ch[+x[0]][x[1]]=v;markOld(+x[0])}
    else return;
    if(t.classList.contains('yp-ta'))fit(t);S.ok=false;save();
    var go=document.querySelector('#ypFoot [data-go=ok]');if(go){go.disabled=busy||fatal()||S.stale;go.textContent=S.ok?'장별 쓰기로':'이 장 구성으로 확정'}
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
      if(S.step===2&&S.ch){if(canDrop())call('chapters',msg,{장:S.ch},function(j){if(!j.장)return;clear();S.ch=j.장;S.w={};S.ok=false})}
      else story(msg,clear)}
    else if(d.open!=null){openCh=openCh===+d.open?-1:+d.open;render()}
    else if(d.redo!=null){if(!busy)redo(+d.redo)}
    else if(d.ask){tab('chat');$('ypIn').focus()}
    else if(d.mv){x=d.mv.split(':');var i=+x[0],j=i+(+x[1]),c=(markOld(Math.min(i,j)),S.ch.splice(i,1)[0]);S.ch.splice(j,0,c);openCh=j;S.ok=false;save();render()}
    else if(d.go==='story')story('');
    else if(d.go==='chapters'){if(!S.ch||confirm('장 구성을 새로 짤까요? 직접 고친 장 내용은 바뀔 수 있어요.'))chapters('')}
    else if(d.go==='see'){S.step=2;save();render()}
    else if(d.go==='ok'){S.ok=true;S.step=3;openCh=-1;err='';save();render()}
    else if(d.go==='first'){openCh=0;write([0])}
    else if(d.go==='all')write(missing())
    else if(d.go==='stop'){stopW=true;render()}
    else if(d.go==='export')exportW();
    else if(d.res!=null)write([+d.res]);
    else if(d.drop!=null){if(confirm('쓰다 만 부분을 버릴까요? 이미 쓴 포인트는 돌아오지 않아요.')){delete W(+d.drop).job;save();render()}}
    else if(d.rw!=null){var rq=($('ypRe').value||'').trim();if(W(+d.rw).text&&confirm('이 장을 새로 쓸까요? 지금 글(직접 고친 내용 포함)은 바뀌어요.'))write([+d.rw],rq)}
    else if(d.go==='list'){if(!busy){save();pick=true;err='';tab('plan');render()}}
    else if(d.use){var o=mine().filter(function(q){return q.S.id===d.use})[0];if(o){S=o.S;pick=false;openCh=-1;err='';save();render()}else render()}
    else if(d.del){if(confirm('이 설계서를 삭제할까요? 장 구성과 쓴 글도 함께 지워지고 되돌릴 수 없어요.')){forget(d.del);render()}}
    else if(d.go==='fresh'){pick=false;S=blank();openCh=-1;err='';render();story('')}
    else if(d.go==='new'){if(confirm('새 설계서를 만들까요? 지금 것은 「설계서 목록」에 남아요.')){save();S=blank();openCh=-1;render();story('')}}
  }
  function sync(){var b=$('ypOpen');if(!b)return;b.hidden=!(cfg.kind==='yadam'&&aiCtx()&&admin());b.parentNode.classList.toggle('four',!b.hidden);b.disabled=!briefNow().topic;b.title=b.disabled?내용없음:''}
  document.addEventListener('click',function(ev){var t=ev.target;if(!t.closest)return;if(t.closest('#ypOpen'))tryOpen();else if(t.closest('.paths button'))setTimeout(sync,0)});
  document.addEventListener('input',function(ev){if(ev.target.id==='topicIn')setTimeout(sync,0)});
  setTimeout(sync,0);setTimeout(sync,1500);   /* 이 파일이 화면보다 늦게 실리고, 관리자 확인(포인트 조회)은 더 늦게 올 수 있다 */
  return {sync:sync};
}
