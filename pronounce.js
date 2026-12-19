/* Rasta: on-device, dual-accent pronunciation. IPA estimates prepared with eSpeak NG. */
(() => {
 'use strict';
 const safe=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[c]);
 const clean=w=>String(w).toLowerCase().replace(/[’‘]/g,"'").replace(/^[^a-z]+|[^a-z]+$/g,'');
 const fallback={umbrella:['ʌmˈbrel.ə','ʌmˈbrel.ə','آم‌بْرِلَ','آم‌بْرِلَ'],hello:['həˈloʊ','həˈləʊ'],water:['ˈwɑː.t̬ɚ','ˈwɔː.tə'],car:['kɑːr','kɑː']};
 const style=document.createElement('style');style.textContent=`
 .rastaPair{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:10px;width:100%;margin-block:4px;direction:ltr}
 .rastaPair button{border:1px solid var(--line,#c9dcd5);font:inherit;border-radius:14px;cursor:pointer;background:var(--card,#f3f9f7);color:var(--ink,#173c3b);padding:10px 6px;min-width:0;display:grid;gap:4px;align-content:start;text-align:center}
 .rastaPair button:hover,.rastaPair button:focus-visible{border-color:#008776}
 .rastaPair strong{font-size:14px;color:var(--accent,#096860)}.rastaPair em{font:18px/1.45 "Segoe UI","Arial",sans-serif;overflow-wrap:anywhere;direction:ltr}.rastaPair small{font-size:14px;direction:rtl;margin:0;color:inherit}.rastaPronNote{font-size:12px;line-height:1.75;color:inherit}
 #rastaPronDlg{color:#133936;background:#fffdf9;width:min(440px,88vw);padding:20px;border-radius:22px;border:0;text-align:right;font:16px/1.8 Tahoma,sans-serif}
 #rastaPronDlg::backdrop{background:#03141980}#rastaPronDlg a{font-size:13px}#rastaPronDlg .closeP{float:left;color:inherit;font-size:15px;cursor:pointer}
 .tw,.keep-en,#board,#lesson,.ll span,.ds-e .en{cursor:pointer}
 @media(max-width:365px){.rastaPair{grid-template-columns:1fr}}
 `;document.head.appendChild(style);
 let ready;
 const load=()=>ready||(ready=fetch('words.json?v=108').then(r=>{if(!r.ok)throw Error();return r.json()}).catch(()=>{ready=null;return fallback}));
 const warm=()=>{load();window.speechSynthesis?.getVoices()};
 if(window.requestIdleCallback)requestIdleCallback(warm,{timeout:1500});else setTimeout(warm,150);
 let speaker,seq=0;
 function pronounce(w,uk,msg){
   const code=uk?'en-GB':'en-US',lib=window.speechSynthesis,run=++seq;
   msg.textContent='';
   if(!lib||!window.SpeechSynthesisUtterance){msg.textContent='پخش روی این دستگاه پشتیبانی نمی‌شه. از لینک فرهنگ لغت استفاده کن.';return;}
   lib.cancel();
   const voices=lib.getVoices();
   const voice=voices.filter(v=>v.lang.toLowerCase().replace('_','-')===code.toLowerCase()).sort((a,b)=>Number(b.localService)-Number(a.localService))[0];
   if(voices.length&&!voice){msg.textContent='صدای '+(uk?'بریتانیایی':'آمریکایی')+' روی این دستگاه پیدا نشد. تلفظ رو از لینک فرهنگ لغت بشنو.';return}
   const ut=speaker=new SpeechSynthesisUtterance(w);
   ut.lang=code;if(voice)ut.voice=voice;ut.rate=.87;
   ut.onerror=()=>{if(seq===run)msg.textContent='پخش انجام نشد. لینک فرهنگ لغت رو امتحان کن.'};
   ut.onend=()=>{if(speaker===ut)speaker=null};lib.speak(ut);
 }
 function mount(box,word,known){
   const w=clean(word);if(!w)return;
   box.innerHTML=`<div class="rastaPair">${['آمریکایی · US','بریتانیایی · UK'].map((t,i)=>`<button type="button" aria-label="پخش تلفظ ${t} ${safe(w)}" data-pronounce="${i}"><strong dir="rtl">▶ ${t}</strong><em dir="ltr">…</em><small></small></button>`).join('')}</div>
   <div class="rastaPronNote" dir="rtl"><span role="status"></span> <a href="https://dictionary.cambridge.org/dictionary/english/${encodeURIComponent(w)}" target="_blank" rel="noopener noreferrer">شنیدن از فرهنگ کمبریج ↗</a></div>`;
   const buttons=[...box.querySelectorAll('button')],msg=box.querySelector('[role=status]');
   buttons.forEach((b,i)=>b.onclick=e=>{e.preventDefault();e.stopPropagation();pronounce(w,i===1,msg)});
   function draw(p){
    buttons.forEach((b,i)=>{const a=p?.[i];b.querySelector('em').textContent=a?'/'+String(a).replace(/^\/|\/$/g,'')+'/':'آوانویسی موجود نیست';b.querySelector('small').textContent=p?.[2+i]||''});
   }
   if(known?.ipa_us||known?.ipa_uk)draw([known.ipa_us,known.ipa_uk]);else if(fallback[w])draw(fallback[w]);
   load().then(d=>{
    if(!box.contains(buttons[0]))return;
    const rx=w.split(/[\s-]+/), multi=rx.length>1&&rx.every(s=>d[s])?[0,1].map(i=>rx.map(s=>d[s][i]).join(' ')):null;
    const pair=d[w]||multi||fallback[w];
    draw([pair?.[0]||known?.ipa_us,pair?.[1]||known?.ipa_uk,pair?.[2],pair?.[3]]);
    if(pair)msg.textContent='آوانویسی تقریبی · ';
   });
 }
 function pop(word){
   document.querySelectorAll('audio').forEach(p=>{if(!p.paused)p.pause()});
   let dlg=document.getElementById('rastaPronDlg');
   if(!dlg){dlg=document.createElement('dialog');dlg.id='rastaPronDlg';document.body.appendChild(dlg);dlg.onclick=e=>{if(e.target===dlg)dlg.close()}}
   dlg.innerHTML=`<button class="closeP">بستن ×</button><b dir="ltr">${safe(word)}</b><div data-panel></div>`;
   dlg.querySelector('button').onclick=()=>dlg.close();
   mount(dlg.querySelector('[data-panel]'),word);dlg.showModal();
 }
 window.RastaAccent={mount,pop,load};
 function hit(e){
   const x=e.clientX,y=e.clientY;
   const pos=document.caretPositionFromPoint?.(x,y), r=!pos?document.caretRangeFromPoint?.(x,y):null;
   const node=pos?.offsetNode||r?.startContainer, off=pos?.offset??r?.startOffset;
   if(!node||node.nodeType!==3||!e.target.contains(node))return;
   for(const m of node.data.matchAll(/[A-Za-z]+(?:[’'][A-Za-z]+)*/g)){
    if(m.index>off||m.index+m[0].length<off)continue;
    const rr=document.createRange();rr.setStart(node,m.index);rr.setEnd(node,m.index+m[0].length);
    if([...rr.getClientRects()].some(b=>x>=b.left-1&&x<=b.right+1&&y>=b.top-2&&y<=b.bottom+2))return m[0];
   }
 }
 document.addEventListener('click',e=>{
   const t=e.target;if(e.defaultPrevented||e.button!==0||e.ctrlKey||e.altKey||e.metaKey||!t.closest||window.getSelection()?.toString().trim())return;
   if(t.closest('a,button,input,label,textarea,select,option,summary,video,audio,[contenteditable],.rastaPair,.rastaPronNote,dialog,[data-dict],#toast,.tabs,.seg,nav'))return;
   const word=hit(e);if(!word)return;
   e.stopImmediatePropagation();e.preventDefault();
   const context=t.closest('p,.ll,.en,li,td')?.textContent?.slice(0,200);
   if(typeof window.wordPanel==='function'&&typeof U!=='undefined'&&U&&!t.closest('.sheet,.sheet-bg'))wordPanel(word,context);else pop(word);
 },true);
})();
