(function(){
  var hdr=document.getElementById('site-header'),prog=document.getElementById('progress'),sticky=document.getElementById('stickyCta'),foot=document.getElementById('site-footer'),menu=document.getElementById('menuBtn'),nav=document.getElementById('mainnav');
  var footVisible=false,ticking=false;
  function onScroll(){
    var y=window.scrollY||0,max=document.documentElement.scrollHeight-window.innerHeight;
    hdr.classList.toggle('scrolled',y>20);
    prog.style.transform='scaleX('+(max>0?Math.min(y/max,1):0)+')';
    sticky.classList.toggle('show',y>600&&!footVisible);
    ticking=false;
  }
  window.addEventListener('scroll',function(){if(!ticking){ticking=true;requestAnimationFrame(onScroll);}},{passive:true});
  window.addEventListener('resize',onScroll);
  if('IntersectionObserver' in window&&foot){
    new IntersectionObserver(function(e){footVisible=e[0].isIntersecting;onScroll();}).observe(foot);
  }
  menu.addEventListener('click',function(){
    var o=nav.classList.toggle('open');menu.setAttribute('aria-expanded',o?'true':'false');menu.textContent=o?'Bezár':'Menü';
  });
  nav.addEventListener('click',function(e){if(e.target.closest('a')){nav.classList.remove('open');menu.setAttribute('aria-expanded','false');menu.textContent='Menü';}});

  // belépő animáció az első szekcióban
  document.querySelectorAll('main').forEach(function(m){
    var first=m.querySelector(':scope > section');if(!first)return;
    var h1=first.querySelector('h1');
    if(h1){var par=h1.parentElement;Array.prototype.forEach.call(par.children,function(c,i){c.classList.add('hero-a');c.style.setProperty('--d',(0.08*i+0.05)+'s');});}
    var img=first.querySelector('img[data-img]');if(img)img.classList.add('hero-img');
  });

  // görgetésre finoman megjelenő blokkok
  var targets=[];
  document.querySelectorAll('main').forEach(function(m){
    var secs=m.querySelectorAll(':scope > section');
    Array.prototype.forEach.call(secs,function(s,si){
      if(si===0)return;
      var root=(s.children.length===1&&s.children[0].tagName==='DIV')?s.children[0]:s;
      Array.prototype.forEach.call(root.children,function(c,ci){
        var kids=c.children;
        var row=c.tagName==='DIV'&&kids.length>=2&&getComputedStyle(c).flexWrap==='wrap'&&Array.prototype.every.call(kids,function(k){return k.tagName==='DIV'||k.tagName==='FIGURE';});
        if(row){Array.prototype.forEach.call(kids,function(k,ki){k.classList.add('r');k.style.setProperty('--d',(Math.min(ki,3)*0.1)+'s');targets.push(k);});}
        else{c.classList.add('r');c.style.setProperty('--d',(Math.min(ci,2)*0.1)+'s');targets.push(c);}
      });
    });
  });
  if('IntersectionObserver' in window){
    var io=new IntersectionObserver(function(es){es.forEach(function(e){if(e.isIntersecting){e.target.classList.add('in');io.unobserve(e.target);}});},{threshold:0.12,rootMargin:'0px 0px -6% 0px'});
    targets.forEach(function(t){io.observe(t);});
  }else{targets.forEach(function(t){t.classList.add('in');});}
  onScroll();
})();

// Oldalon belüli horgony (pl. /kapcsolat/#idopont): a foglaló betöltés után épül fel, ezért késleltetve görgetünk.
(function(){
  var id=decodeURIComponent((location.hash||'').replace('#',''));if(!id)return;
  function go(){var e=document.getElementById(id);if(e)e.scrollIntoView({block:'start'})}
  if(document.readyState==='complete')setTimeout(go,60);else window.addEventListener('load',function(){setTimeout(go,60)});
})();
