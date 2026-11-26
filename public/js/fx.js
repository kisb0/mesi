(function(){
  var reduce=window.matchMedia&&matchMedia('(prefers-reduced-motion: reduce)').matches;
  var host=document.body; if(!host)return;
  // globális napfény
  var sun=document.createElement('div');sun.className='fx-sun';sun.setAttribute('aria-hidden','true');host.appendChild(sun);

  function dark(el){
    var c=getComputedStyle(el).backgroundColor.match(/\d+(\.\d+)?/g);
    if(!c||(c[3]!==undefined&&+c[3]===0))return false;
    return (0.299*c[0]+0.587*c[1]+0.114*c[2])<110}
  var items=[]; // {el,host,speed}
  var mains=document.querySelectorAll('main');
  Array.prototype.forEach.call(mains,function(m){
    var secs=m.querySelectorAll('section');
    Array.prototype.forEach.call(secs,function(s,i){
      if(s.closest('.kbk'))return;
      s.classList.add('fx-host');
      var d=dark(s);if(d)s.classList.add('fx-dark');
      var layer=document.createElement('span');layer.className='fx-layer';layer.setAttribute('aria-hidden','true');
      var kind=i%3, w=document.createElement('span');
      if(kind===0){w.className='fx-blob fx-gold';w.style.right='-4%';w.style.top='2%';items.push({el:w,host:s,speed:0.12})}
      else if(kind===1){w.className='fx-blob fx-plum';w.style.left='-6%';w.style.bottom='-6%';items.push({el:w,host:s,speed:-0.09})}
      else{w.className='fx-beam';items.push({el:w,host:s,speed:0.06,beam:true})}
      layer.appendChild(w);
      if(kind!==2){var g=document.createElement('span');g.className='fx-blob '+(kind===0?'fx-plum':'fx-gold');
        if(kind===0){g.style.left='-8%';g.style.bottom='-8%';g.style.width='clamp(240px,30vw,420px)'}else{g.style.right='-6%';g.style.top='0%';g.style.width='clamp(240px,30vw,420px)'}
        items.push({el:g,host:s,speed:kind===0?-0.16:0.14});layer.appendChild(g)}
      s.appendChild(layer);
    })});
  var imgs=[];
  document.querySelectorAll('main img').forEach(function(im){
    var p=im.parentElement;if(!p)return;
    if(getComputedStyle(p).overflow==='hidden'){im.classList.add('fx-img');imgs.push({el:im,p:p})}});
  var frames=document.querySelectorAll('.hero-frame,.kb-hero-frame');

  if(reduce)return;
  var vh=window.innerHeight,ticking=false,small=window.innerWidth<700;
  function upd(){
    ticking=false;vh=window.innerHeight;small=window.innerWidth<700;
    var y=window.scrollY||0,max=Math.max(1,document.documentElement.scrollHeight-vh),pr=Math.min(1,y/max);
    document.documentElement.style.setProperty('--fx-sy',(pr*100).toFixed(1));
    items.forEach(function(it){
      var r=it.host.getBoundingClientRect();if(r.height===0||r.bottom<-300||r.top>vh+300)return;
      var d=(r.top+r.height/2)-vh/2,k=small?0.5:1;
      it.el.style.translate=it.beam?((-d*0.12*k).toFixed(1)+'px 0'):('0 '+(-d*it.speed*k).toFixed(1)+'px')});
    var amp=small?14:26;
    imgs.forEach(function(o){
      var r=o.p.getBoundingClientRect();if(r.height===0||r.bottom<-100||r.top>vh+100)return;
      var d=((r.top+r.height/2)-vh/2)/(vh/2+r.height/2);d=Math.max(-1,Math.min(1,d));
      o.el.style.setProperty('--fx-py',(-d*amp).toFixed(1)+'px')});
    frames.forEach(function(f){
      var r=f.getBoundingClientRect();if(r.height===0)return;
      var d=((r.top+r.height/2)-vh/2)/(vh/2+r.height/2);d=Math.max(-1,Math.min(1,d));
      f.style.setProperty('--fx-fy',(d*(small?10:22)).toFixed(1)+'px')})}
  function req(){if(!ticking){ticking=true;requestAnimationFrame(upd)}}
  window.addEventListener('scroll',req,{passive:true});window.addEventListener('resize',req);window.addEventListener('hashchange',function(){setTimeout(req,80)});
  upd();
})();
