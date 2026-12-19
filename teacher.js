'use strict';
function classLogin() {
  setTop('کلاس زنده', true);
  view().innerHTML = `<div class="card stack"><b>کلاس زنده مخصوص حساب‌های تأییدشده است.</b>
    <p>با نام کاربری و رمزی که مدیر رستا بهت داده وارد شو. درس‌نامه‌ها و تمرین‌ها برای مهمان هم بازند.</p>
    <a class="btn" href="./#home">ورود به حساب</a><a class="btn line" href="#dars">مرور درس‌نامه‌ها</a></div>`;
}
const isGuestClass = () => guestStudy || !U?.online;
function teachUnitLive(u) {
  teachThis(u.track==='ws' ? {ws:u.id} : {unit:u.id},u.fa);
}
async function classAccess() {
  if(isGuestClass())return false;
  const sess=await session();
  if(!sess?.user || sess.user.is_anonymous || sess.user.id!==U.online.uid)return false;
  const {data,error}=await sb().rpc('rasta_class_allowed');
  if(error)throw Error('مجوز کلاس از سرور دریافت نشد. اتصال و راه‌اندازی کلاس را بررسی کن.');
  return data===true;
}
async function classGate(start) {
  if(isGuestClass())return classLogin();
  const url=location.href;
  setTop('کلاس زنده',true);
  view().innerHTML=loading('در حال بررسی دسترسی کلاس…');
  let why='هنوز برای این حساب مجوز کلاس زنده نداری. از مدیر رستا بخواه دسترسی کلاس را فعال کند.';
  try {
    const ok=await classAccess();
    if(url!==location.href)return;
    if(ok)return start();
  } catch(e) { why=e.message; }
  if(url===location.href)view().innerHTML=`<div class="card stack"><b>کلاس زنده</b><p>${esc(why)}</p><a class="btn line" href="#dars">درس‌نامه‌ها</a></div>`;
}
async function bindClassAdmin(container,users) {
  const box=container.querySelector('#class-admin');
  if(!box)return;
  const {data,error}=await sb().from('rasta_class_grants').select('user_id');
  if(error){box.textContent='بخش مجوز کلاس زنده هنوز به سرور متصل نیست.';return;}
  const grants=new Set(data.map(g=>g.user_id));
  box.innerHTML=`<b>مجوز کلاس زنده با OpenAI</b>
    <span class="small muted">فقط مدیر و حساب‌هایی که اینجا فعال می‌کنی اجازهٔ شروع کلاس دارند. هزینهٔ استفاده از اعتبار API مدیر کم می‌شود.</span>
    <div class="row"><select class="in grow" aria-label="حساب کلاس">${users.filter(u=>!u.is_admin && u.username).map(u=>`<option value="${esc(u.id)}">${esc(u.display_name)} (@${esc(u.username)})</option>`).join('')}</select><button class="btn sm"></button></div><span class="small"></span>`;
  const sel=box.querySelector('select'), b=box.querySelector('button'), status=box.lastElementChild;
  const draw=()=>{
    b.disabled=!sel.value;b.textContent=grants.has(sel.value)?'قطع دسترسی':'فعال کردن کلاس';
    status.textContent=!sel.value?'حسابی برای انتخاب وجود ندارد.':grants.has(sel.value)?'کلاس فعال است.':'کلاس غیرفعال است.';
  };
  sel.onchange=draw;draw();
  b.onclick=async()=>{
    const id=sel.value, active=grants.has(id);
    sel.disabled=b.disabled=true;
    try {
      const table=sb().from('rasta_class_grants');
      const result=await (active?table.delete().eq('user_id',id).select():table.insert({user_id:id}).select());
      if(result.error||result.data?.length!==1)throw Error();
      active?grants.delete(id):grants.add(id);
    }catch{toast('تغییر مجوز ذخیره نشد. دوباره تلاش کن.');}
    finally{sel.disabled=false;draw();}
  };
}
const RastaVoice = (() => {
  let call=null;
  function stop(message='کلاس تمام شد.') {
    const c=call;if(!c)return;
    call=null;
    clearTimeout(c.watch);clearInterval(c.clock);clearInterval(c.access);
    c.abort.abort();c.stream?.getTracks().forEach(t=>t.stop());
    c.dc?.close();c.pc.close();c.player.pause();c.player.srcObject=null;c.player.remove();
    window.removeEventListener('pagehide',stopOnExit);
    c.ui.idle();c.ui.status(message);
  }
  function stopOnExit(){stop();}
  const send=(dc,data)=>dc.send(JSON.stringify(data));
  function typed(t) {
    const c=call;
    if(!c||c.dc?.readyState!=='open'||!t)return false;
    if(c.talking)send(c.dc,{type:'response.cancel'});
    send(c.dc,{type:'conversation.item.create',item:{type:'message',role:'user',content:[{type:'input_text',text:t}]}});
    send(c.dc,{type:'response.create'});
    c.ui.say('me',t);c.ui.say('end');return true;
  }
  async function start(ui) {
    if(call || isGuestClass())return;
    if(!window.RTCPeerConnection)return ui.status('این مرورگر تماس صوتی ندارد.');
    const c=call={ui,pc:new RTCPeerConnection(),player:new Audio(),abort:new AbortController()};
    ui.connecting();ui.status('در حال اتصال به معلم هوش مصنوعی…');
    c.watch=setTimeout(()=>{if(c===call)stop('اتصال به معلم طول کشید. دوباره امتحان کن.');},45000);
    window.addEventListener('pagehide',stopOnExit);
    try {
      const s=await session();
      if(c!==call)return;
      if(!s?.access_token||s.user.is_anonymous||s.user.id!==U.online.uid)return stop('دوباره وارد حسابت شو.');
      const lesson=await liveLessonText();
      if(c!==call)return;
      if(!lesson)return stop('متن درس دریافت نشد. دوباره تلاش کن.');
      BGP.stop();stopSpeak();
      try{
        const stream=await navigator.mediaDevices.getUserMedia({audio:{echoCancellation:true,noiseSuppression:true}});
        if(call!==c){stream.getTracks().forEach(t=>t.stop());return;}
        c.stream=stream;c.pc.addTrack(stream.getAudioTracks()[0],stream);
      }catch{if(call!==c)return;c.pc.addTransceiver('audio',{direction:'recvonly'});}
      c.player.autoplay=true;
      c.pc.ontrack=e=>{
        if(call!==c)return;
        c.player.srcObject=e.streams[0]||new MediaStream([e.track]);
        c.player.play().catch(()=>{if(call===c){c.player.controls=true;$('#lst').after(c.player);ui.status('برای شنیدن صدا پخش رو بزن.');}});
      };
      c.pc.onconnectionstatechange=()=>{if(call===c&&['failed','closed'].includes(c.pc.connectionState))stop('ارتباط کلاس قطع شد.');};
      const dc=c.dc=c.pc.createDataChannel('oai-events');
      dc.onclose=()=>{if(call===c)stop('ارتباط کلاس بسته شد.');};
      dc.onopen=()=>{
        if(call!==c)return;
        clearTimeout(c.watch);ui.live();ui.status(c.stream?'معلم آماده است. می‌تونی صحبت کنی یا بنویسی.':'میکروفون باز نشد. پاسخ رو بنویس.');
        const start=Date.now();
        c.clock=setInterval(()=>ui.clock(Math.floor((Date.now()-start)/1000)),1000);
        c.access=setInterval(async()=>{const ok=await classAccess().catch(()=>false);if(c===call&&!ok)stop('دسترسی کلاس تأیید نشد.');},60000);
        send(dc,{type:'response.create',response:{instructions:'Begin this lesson now in conversational Persian. Teach one expression with a realistic example. Ask one question and wait.'}});
      };
      dc.onmessage=({data})=>{
        if(call!==c)return;
        let m;try{m=JSON.parse(data);}catch{return;}
        if(m.type==='response.created')c.talking=true;
        if(m.type==='response.output_audio_transcript.delta')ui.say('t',m.delta);
        if(m.type==='response.output_audio_transcript.done')ui.say('end');
        if(m.type==='response.done'){
          c.talking=false;ui.say('end');
          if(m.response?.status==='failed')stop('پاسخ صوتی آماده نشد. اعتبار API و اتصال سرور رو بررسی کن.');
        }
        if(m.type==='input_audio_buffer.speech_started')ui.status('گوش می‌دم…');
        if(m.type==='input_audio_buffer.speech_stopped')ui.status('پاسخت رو بررسی می‌کنم…');
        if(m.type==='output_audio_buffer.started'){ui.speaking(true);ui.status('معلم صحبت می‌کنه…');}
        if(m.type==='output_audio_buffer.stopped'){ui.speaking(false);ui.status(c.stream?'نوبت توئه. صحبت کن یا بنویس.':'جوابت رو بنویس.');}
        if(m.type==='error' && !['response_cancel_not_active'].includes(m.error?.code))ui.status('خطا در پاسخ معلم. دوباره امتحان کن.');
      };
      const offer=await c.pc.createOffer();await c.pc.setLocalDescription(offer);
      const response=await fetch(SB_URL+'/functions/v1/rasta-class',{method:'POST',signal:c.abort.signal,headers:{'Content-Type':'application/json',apikey:SB_KEY,Authorization:'Bearer '+s.access_token},
        body:JSON.stringify({sdp:offer.sdp,lesson:lesson.slice(0,20000),language:tl(),accent:G.settings.accent})});
      if(call!==c)return;
      if(!response.ok){
        const err=await response.json().catch(()=>({}));
        if(call===c)stop(({401:'دوباره وارد حسابت شو.',403:'مجوز کلاس زنده نداری.',402:'اعتبار API معلم تمام شده.',429:'لطفاً کمی بعد دوباره تلاش کن.'})[response.status] || 'سرور کلاس آماده نیست. با مدیر تماس بگیر.');
        return;
      }
      await c.pc.setRemoteDescription({type:'answer',sdp:await response.text()});
    }catch{if(call===c)stop('اتصال به کلاس برقرار نشد. دوباره امتحان کن.');}
  }
  return {start,stop,typed,get active(){return !!call;}};
})();

