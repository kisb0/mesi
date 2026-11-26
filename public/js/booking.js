/* Időpontfoglaló – Kiss Boglárka. A beállítások a window.KB_BOOKING objektummal felülírhatók. */
(function(){
  var DEF={
    email:'[E-MAIL CÍM]',          // ide érkeznek a foglalási kérések (ha nincs endpoint)
    endpoint:'',                    // pl. Formspree vagy Web3Forms cím (POST, JSON)
    bookedUrl:'foglalt.json',       // foglalt időpontok listája (JSON); ha nem érhető el, a "booked" lista számít
    booked:[],                      // pl. {"date":"2026-12-02","start":"18:00","end":"19:00"}
    extraBlocked:[],                // további zárt napok, pl. "2026-12-28" (áthelyezett munkanapok, szabadság)
    windows:{1:[['18:00','20:00']],2:[['18:00','20:00']],3:[['18:00','20:00']],4:[['18:00','20:00']],
             5:[['16:00','20:00']],6:[['09:00','16:00']],0:[['09:00','16:00']]},   // 0=vasárnap … 6=szombat
    durations:[{min:60,label:'60 perc',price:'20 000 Ft'},{min:90,label:'90 perc',price:'25 000 Ft'}],
    stepMin:30, lastDate:'2027-12-31', horizonDays:90, minNoticeHours:24, holidayBuffer:1
  };
  var CFG=Object.assign({},DEF,window.KB_BOOKING||{});
  var MONTHS=['január','február','március','április','május','június','július','augusztus','szeptember','október','november','december'];
  var DAYS=['vasárnap','hétfő','kedd','szerda','csütörtök','péntek','szombat'];
  var root=document.getElementById('kb-booking'); if(!root) return;

  function pad(n){return (n<10?'0':'')+n}
  function ymd(d){return d.getFullYear()+'-'+pad(d.getMonth()+1)+'-'+pad(d.getDate())}
  function mins(t){var p=t.split(':');return +p[0]*60+ +p[1]}
  function hm(m){return pad(Math.floor(m/60))+':'+pad(m%60)}
  function addDays(d,n){var x=new Date(d.getFullYear(),d.getMonth(),d.getDate()+n);return x}
  function easter(y){var a=y%19,b=Math.floor(y/100),c=y%100,d=Math.floor(b/4),e=b%4,f=Math.floor((b+8)/25),g=Math.floor((b-f+1)/3),
    h=(19*a+b-d-g+15)%30,i=Math.floor(c/4),k=c%4,l=(32+2*e+2*i-h-k)%7,m=Math.floor((a+11*h+22*l)/451),
    mo=Math.floor((h+l-7*m+114)/31),da=((h+l-7*m+114)%31)+1;return new Date(y,mo-1,da)}
  var holCache={};
  function holidays(y){
    if(holCache[y])return holCache[y];
    var H={},E=easter(y);
    function add(d,n){H[ymd(d)]=n}
    add(new Date(y,0,1),'Újév');add(new Date(y,2,15),'Nemzeti ünnep (március 15.)');
    add(addDays(E,-2),'Nagypéntek');add(E,'Húsvétvasárnap');add(addDays(E,1),'Húsvéthétfő');
    add(new Date(y,4,1),'A munka ünnepe');add(addDays(E,49),'Pünkösdvasárnap');add(addDays(E,50),'Pünkösdhétfő');
    add(new Date(y,7,20),'Államalapítás ünnepe');add(new Date(y,9,23),'Nemzeti ünnep (október 23.)');
    add(new Date(y,10,1),'Mindenszentek');add(new Date(y,11,24),'Szenteste');add(new Date(y,11,25),'Karácsony');add(new Date(y,11,26),'Karácsony másnapja');
    holCache[y]=H;return H}
  function holName(d){return holidays(d.getFullYear())[ymd(d)]||null}
  function blocked(d){
    var k=ymd(d);
    if(CFG.extraBlocked.indexOf(k)>-1)return 'Zárt nap';
    var n=holName(d); if(n)return n;
    for(var i=1;i<=CFG.holidayBuffer;i++){
      var b=holName(addDays(d,-i)),a=holName(addDays(d,i));
      if(a)return 'Ünnepnap előtti nap ('+a+')';
      if(b)return 'Ünnepnap utáni nap ('+b+')';
    }
    return null}

  var booked=(CFG.booked||[]).slice();
  var pending=[];try{pending=JSON.parse(localStorage.getItem('kbk_pending')||'[]')}catch(e){}
  var now=new Date(), today=new Date(now.getFullYear(),now.getMonth(),now.getDate());
  var firstOk=new Date(now.getTime()+CFG.minNoticeHours*3600000);
  var lastOk=CFG.lastDate?(function(p){return new Date(+p[0],+p[1]-1,+p[2])})(CFG.lastDate.split('-')):addDays(today,CFG.horizonDays);
  var state={y:today.getFullYear(),m:today.getMonth(),sel:null,slot:null,dur:CFG.durations[0].min};

  function windowsFor(d){return CFG.windows[d.getDay()]||[]}
  function overlaps(a1,a2,b1,b2){return a1<b2&&b1<a2}
  function isTaken(dateKey,s,e){
    var all=booked.concat(pending);
    for(var i=0;i<all.length;i++){var b=all[i];if(b.date===dateKey&&overlaps(s,e,mins(b.start),mins(b.end)))return true}
    return false}
  function slotsFor(d){
    var out=[],k=ymd(d),w=windowsFor(d),dur=state.dur;
    w.forEach(function(r){
      for(var t=mins(r[0]);t+dur<=mins(r[1]);t+=CFG.stepMin){
        var st=new Date(d.getFullYear(),d.getMonth(),d.getDate(),Math.floor(t/60),t%60);
        var past=st<firstOk;
        out.push({start:t,end:t+dur,taken:isTaken(k,t,t+dur),past:past});
      }});
    return out}
  function dayStatus(d){
    if(d<today||d>lastOk)return {c:'off',t:''};
    var r=blocked(d);
    if(r)return {c:'hol',t:r,l:'ünnep'};
    if(!windowsFor(d).length)return {c:'off',t:''};
    var s=slotsFor(d).filter(function(x){return !x.past});
    if(!s.length)return {c:'off',t:'Erre a napra már nem foglalható'};
    var free=s.filter(function(x){return !x.taken}).length;
    return free?{c:'open',l:'szabad'}:{c:'full',l:'foglalt'}}

  root.innerHTML='<div class="kbk"><div class="kbk-wrap">'+
   '<div class="kbk-cal"><div class="kbk-dur" role="group" aria-label="Alkalom hossza"></div>'+
   '<div class="kbk-head"><h3 id="kbk-title" aria-live="polite"></h3><div class="kbk-nav"><button type="button" id="kbk-prev" aria-label="Előző hónap">‹</button><button type="button" id="kbk-next" aria-label="Következő hónap">›</button></div></div>'+
   '<div class="kbk-grid" id="kbk-grid"></div>'+
   '<div class="kbk-legend"><span><i style="background:#F3EAE5"></i>Szabad nap</span><span><i style="background:#fff;text-decoration:line-through"></i>Foglalt</span><span><i style="background:repeating-linear-gradient(135deg,#fff,#fff 3px,#F3EAE5 3px,#F3EAE5 6px)"></i>Ünnepnap és környéke (nem foglalható)</span></div></div>'+
   '<div class="kbk-side"><div class="kbk-panel" id="kbk-panel"></div></div></div></div>';
  var $=function(id){return root.querySelector('#'+id)};
  var grid=$('kbk-grid'),title=$('kbk-title'),panel=$('kbk-panel'),durBox=root.querySelector('.kbk-dur');

  function renderDur(){
    durBox.innerHTML='';
    CFG.durations.forEach(function(d){
      var b=document.createElement('button');b.type='button';b.textContent=d.label+(d.price?' · '+d.price:'');
      b.setAttribute('aria-pressed',state.dur===d.min?'true':'false');
      b.onclick=function(){state.dur=d.min;state.slot=null;renderDur();renderCal();renderPanel()};
      durBox.appendChild(b)})}
  function renderCal(){
    title.textContent=state.y+'. '+MONTHS[state.m];
    $('kbk-prev').disabled=(state.y===today.getFullYear()&&state.m===today.getMonth());
    var last=new Date(state.y,state.m+1,0),maxM=new Date(lastOk.getFullYear(),lastOk.getMonth(),1);
    $('kbk-next').disabled=new Date(state.y,state.m+1,1)>lastOk;
    grid.innerHTML='';
    ['H','K','Sze','Cs','P','Szo','V'].forEach(function(n){var e=document.createElement('div');e.className='kbk-dow';e.textContent=n;grid.appendChild(e)});
    var first=new Date(state.y,state.m,1),lead=(first.getDay()+6)%7;
    for(var i=0;i<lead;i++){grid.appendChild(document.createElement('div'))}
    for(var d=1;d<=last.getDate();d++){
      var dt=new Date(state.y,state.m,d),st=dayStatus(dt),b=document.createElement('button');
      b.type='button';b.className='kbk-day '+st.c+(ymd(dt)===ymd(today)?' today':'')+(state.sel&&ymd(dt)===state.sel?' sel':'');
      b.innerHTML=d+(st.l?'<small>'+st.l+'</small>':'');
      var lab=state.y+'. '+MONTHS[state.m]+' '+d+'., '+DAYS[dt.getDay()]+(st.c==='open'?' – szabad időpontok':st.c==='full'?' – foglalt':st.t?' – '+st.t:' – nem elérhető');
      b.setAttribute('aria-label',lab);if(st.t)b.title=st.t;
      if(st.c==='open'||st.c==='full'){b.style.cursor='pointer';(function(dt){b.onclick=function(){state.sel=ymd(dt);state.slot=null;renderCal();renderPanel()}})(dt)}
      else b.disabled=true;
      grid.appendChild(b)}}
  function nice(k){var p=k.split('-'),d=new Date(+p[0],+p[1]-1,+p[2]);return p[0]+'. '+MONTHS[+p[1]-1]+' '+(+p[2])+'., '+DAYS[d.getDay()]}
  function renderPanel(){
    if(!state.sel){panel.innerHTML='<h4>Válassz egy napot</h4><p>Kattints egy szabad napra a naptárban, utána kiválaszthatod az időpontot. Az ünnepnapok és a környező napok nem foglalhatók.</p><p class="kbk-note">Nyitvatartás: hétfőtől csütörtökig 18:00–20:00, pénteken 16:00–20:00, hétvégén 9:00–16:00.</p>';return}
    var p=state.sel.split('-'),d=new Date(+p[0],+p[1]-1,+p[2]),sl=slotsFor(d);
    var h='<h4>'+nice(state.sel)+'</h4><p>Válassz kezdési időpontot ('+state.dur+' perces alkalom):</p><div class="kbk-slots">';
    sl.forEach(function(s){
      var dis=s.taken||s.past,lab=hm(s.start)+'–'+hm(s.end);
      h+='<button type="button" class="kbk-slot" data-s="'+s.start+'"'+(dis?' disabled':'')+' aria-pressed="'+(state.slot===s.start?'true':'false')+'">'+lab+(s.taken?'<em>foglalt</em>':s.past?'<em>lejárt</em>':'')+'</button>'});
    h+='</div>';
    if(state.slot!=null){
      h+='<form class="kbk-form" id="kbk-form" novalidate><div class="kbk-sum">'+nice(state.sel)+' · '+hm(state.slot)+'–'+hm(state.slot+state.dur)+'</div>'+
      '<label>Név <b class="kbk-req">(kötelező)</b><input type="text" name="name" autocomplete="name" required aria-required="true"></label>'+
      '<label>E-mail <b class="kbk-req">(kötelező)</b><input type="email" name="email" autocomplete="email" required aria-required="true"></label>'+
      '<label>Telefonszám<input type="tel" name="phone" autocomplete="tel"></label>'+
      '<label>Miben szeretnél beszélgetni?<textarea name="message"></textarea></label>'+
      '<label class="chk"><input type="checkbox" name="consent" required aria-required="true"><span>Hozzájárulok, hogy az adataimat az időpont egyeztetéséhez felhasználják. <b class="kbk-req">(kötelező)</b></span></label>'+
      '<button class="kbk-btn" type="submit" disabled>Időpontot kérek</button>'+
      '<p class="kbk-note kbk-hint">A gomb akkor lesz aktív, ha megadtad a neved és egy érvényes e-mail címet, és bejelölted a hozzájárulást.</p>'+
      '<p class="kbk-note">Ez egy időpontkérés. A foglalás akkor tekinthető véglegesnek, ha e-mailben visszaigazoltam.</p><div id="kbk-out" aria-live="polite"></div></form>'}
    panel.innerHTML=h;
    panel.querySelectorAll('.kbk-slot').forEach(function(b){b.onclick=function(){state.slot=+b.getAttribute('data-s');renderPanel();var f=$('kbk-form');if(f)f.scrollIntoView({block:'nearest',behavior:'smooth'})}});
    var f=$('kbk-form');if(f){f.onsubmit=submit;var cb=f.elements.consent,sb=f.querySelector('.kbk-btn'),hint=f.querySelector('.kbk-hint');
      var okMail=function(x){return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(x)};
      var check=function(){var ok=f.elements.name.value.trim().length>0&&okMail(f.elements.email.value.trim())&&cb.checked;sb.disabled=!ok;hint.hidden=ok;cb.closest('.chk').classList.remove('bad')};
      ['input','change','keyup'].forEach(function(ev){f.addEventListener(ev,check)});check()}}
  function submit(e){
    e.preventDefault();var f=e.target,out=$('kbk-out'),v=function(n){return (f.elements[n].value||'').trim()};
    function err(t){out.innerHTML='<div class="kbk-msg err">'+t+'</div>'}
    function bad(n){f.elements[n].style.borderColor='#B0525E';f.elements[n].focus()}
    ['name','email'].forEach(function(n){f.elements[n].style.borderColor=''});
    if(!v('name')){bad('name');return err('A név megadása kötelező.')}
    if(!v('email')){bad('email');return err('Az e-mail cím megadása kötelező.')}
    if(!/^\S+@\S+\.\S+$/.test(v('email'))){bad('email');return err('Kérlek, adj meg érvényes e-mail címet.')}
    if(!f.elements.consent.checked){f.elements.consent.closest('.chk').classList.add('bad');return err('A küldéshez kérlek, jelöld be az adatkezelési hozzájárulást.')}
    var rec={date:state.sel,start:hm(state.slot),end:hm(state.slot+state.dur)};
    var txt='Időpontkérés\nIdőpont: '+nice(state.sel)+', '+rec.start+'–'+rec.end+' ('+state.dur+' perc)\nNév: '+v('name')+'\nE-mail: '+v('email')+'\nTelefon: '+(v('phone')||'-')+'\nÜzenet: '+(v('message')||'-');
    function done(){pending.push(rec);try{localStorage.setItem('kbk_pending',JSON.stringify(pending))}catch(x){}
      state.slot=null;renderCal();renderPanel();panel.insertAdjacentHTML('beforeend','<div class="kbk-msg ok">Köszönöm, megkaptam az időpontkérésed. A foglalás akkor tekinthető véglegesnek, ha e-mailben visszaigazoltam.</div>')}
    function fallback(){
      if(/@/.test(CFG.email)){
        window.location.href='mailto:'+CFG.email+'?subject='+encodeURIComponent('Időpontkérés – '+nice(state.sel)+' '+rec.start)+'&body='+encodeURIComponent(txt);
        out.innerHTML='<div class="kbk-msg info">Megnyílt az e-mail programod a kész üzenettel. Küldd el, hogy a kérés megérkezzen.</div>';
      }else{
        out.innerHTML='<div class="kbk-msg info">A küldés még nincs beállítva. A kérésed szövege:\n\n'+txt.replace(/</g,'&lt;')+'</div>'}}
    if(CFG.endpoint){
      var btn=f.querySelector('.kbk-btn');btn.disabled=true;
      fetch(CFG.endpoint,{method:'POST',headers:{'Content-Type':'application/json','Accept':'application/json'},body:JSON.stringify({name:v('name'),email:v('email'),phone:v('phone'),message:txt,_subject:'Időpontkérés – '+nice(state.sel)+' '+rec.start})})
       .then(function(r){if(!r.ok)throw 0;done()}).catch(function(){btn.disabled=false;fallback()})
    }else fallback()}
  $('kbk-prev').onclick=function(){state.m--;if(state.m<0){state.m=11;state.y--}renderCal()};
  $('kbk-next').onclick=function(){state.m++;if(state.m>11){state.m=0;state.y++}renderCal()};
  renderDur();renderCal();renderPanel();
  if(CFG.bookedUrl&&window.fetch&&location.protocol!=='file:'){
    fetch(CFG.bookedUrl,{cache:'no-store'}).then(function(r){return r.ok?r.json():[]}).then(function(j){
      if(Array.isArray(j)){booked=booked.concat(j);renderCal();renderPanel()}}).catch(function(){})}
})();
