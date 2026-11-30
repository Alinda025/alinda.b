// Theme toggle, mobile menu, image placeholders, motion and the contact form.
(function(){
  const root=document.documentElement;
  try{const t=localStorage.getItem('theme'); if(t) root.dataset.theme=t;}catch(_){}
  const tb=document.querySelector('.theme-btn');
  const label=()=>{ if(tb) tb.textContent=root.dataset.theme==='light'?'Dark mode':'Light mode'; };
  label();
  tb&&tb.addEventListener('click',()=>{
    const next=root.dataset.theme==='light'?'dark':'light';
    const flip=()=>{root.dataset.theme=next;label();};
    try{localStorage.setItem('theme',next);}catch(_){}
    if(document.startViewTransition&&!matchMedia('(prefers-reduced-motion: reduce)').matches) document.startViewTransition(flip); else flip();
  });
  const mb=document.querySelector('.menu-btn'), nav=document.querySelector('.nav');
  mb&&mb.addEventListener('click',()=>{const o=nav.classList.toggle('open');mb.setAttribute('aria-expanded',o);});
  nav&&nav.addEventListener('click',e=>{if(e.target.tagName==='A'){nav.classList.remove('open');mb&&mb.setAttribute('aria-expanded','false');}});

  // Images that are not uploaded yet: project cards show a neutral tile; gallery,
  // automation and header figures are hidden until the image file exists.
  const tidy=()=>{
    document.querySelectorAll('.gal-sec,.auto-sec').forEach(s=>{
      if(!s.querySelector('figure.ph:not(.gone)')) s.hidden=true;
    });
  };
  document.querySelectorAll('figure.ph img').forEach(img=>{
    const fig=img.closest('figure');
    const mark=()=>{
      if(fig.closest('.gallery,.auto-grid')||fig.classList.contains('wide')){fig.classList.add('gone');fig.hidden=true;}
      else fig.classList.add('empty');
      tidy();
    };
    if(img.complete && img.naturalWidth===0) mark();
    img.addEventListener('error',mark);
  });


  // Motion: reveal on scroll, active menu link, reading bar, theme cross-fade.
  // Content stays visible if this code never runs; reduced-motion users get no movement.
  const calm=matchMedia('(prefers-reduced-motion: reduce)').matches;
  if(!calm&&'IntersectionObserver' in window){
    // set up after first paint, when layout is already known (keeps the main thread free while the page loads)
    const setup=()=>{
    const groups=['.sec>header,.sec>.eyebrow,.sec>h2,.sec>.sec-intro,.sec>.theme-note','.entry','.pub','.area','.cur','.tool-card','.tl','.step','.tool>.eyebrow,.tool>h2,.tool>p','.tool-in li,.tool-steps li','.tool-fig','.n-body>*','.gal-sec .ph,.auto-grid .ph','.skills dt,.skills dd','.contact>*'];
    const vh=innerHeight;
    const io=new IntersectionObserver(es=>es.forEach(e=>{if(e.isIntersecting){e.target.classList.add('in');io.unobserve(e.target);}}),{rootMargin:'0px 0px -8% 0px'});
    const picked=[],seen=new Set();
    groups.forEach(sel=>document.querySelectorAll(sel).forEach(el=>{if(!seen.has(el)&&!el.closest('.hero,.p-head')){seen.add(el);picked.push(el);}}));
    const tops=picked.map(el=>el.getBoundingClientRect().top);   // one layout read for all
    const n=new Map();
    picked.forEach((el,i)=>{
      if(tops[i]<vh*0.92) return;                             // already on screen: never hide it
      if(picked.some(o=>o!==el&&o.classList.contains('rv')&&o.contains(el))) return;
      const k=n.get(el.parentElement)||0; n.set(el.parentElement,k+1);
      el.style.setProperty('--d',Math.min(k%6,5)*60+'ms');
      el.classList.add('rv'); io.observe(el);
    });
    };
    (window.requestIdleCallback||setTimeout)(setup,{timeout:500});
  }
  // highlight the menu link of the section being read
  const links=[...document.querySelectorAll('.nav a[href*="#"]')];
  const secs=links.map(a=>document.getElementById(a.hash.slice(1))).filter(Boolean);
  if(secs.length&&'IntersectionObserver' in window){
    const vis=new Map();
    const so=new IntersectionObserver(es=>{
      es.forEach(e=>vis.set(e.target.id,e.isIntersecting));
      const cur=secs.find(s=>vis.get(s.id));
      links.forEach(a=>a.classList.toggle('on',!!cur&&a.hash==='#'+cur.id));
    },{rootMargin:'-45% 0px -50% 0px'});
    secs.forEach(s=>so.observe(s));
  }
  // thin reading-progress bar on project, note and automation pages
  if(!document.getElementById('projects')){
    const bar=document.createElement('div'); bar.className='read-bar'; bar.setAttribute('aria-hidden','true'); document.body.append(bar);
    let tick=false;
    const upd=()=>{tick=false;const h=document.documentElement.scrollHeight-innerHeight;bar.style.transform='scaleX('+(h>0?Math.min(scrollY/h,1):0)+')';};
    addEventListener('scroll',()=>{if(!tick){tick=true;requestAnimationFrame(upd);}},{passive:true}); upd();
  }


  // Project image slideshows: start cross-fading as soon as they scroll into view,
  // pause on hover/focus or off-screen.
  document.querySelectorAll('[data-slides]').forEach((fig,fi)=>{
    const imgs=[...fig.querySelectorAll('img')], dots=[...fig.querySelectorAll('.s-dots button')];
    let i=0, timer=null, hold=false, seen=false;
    const show=n=>{i=(n+imgs.length)%imgs.length;imgs.forEach((im,k)=>im.classList.toggle('on',k===i));dots.forEach((d,k)=>d.setAttribute('aria-current',k===i?'true':'false'));};
    const stop=()=>{clearInterval(timer);timer=null;clearTimeout(kick);kick=null;};
    let kick=null;
    const start=(delay=1200)=>{if(hold||!seen||timer||kick)return;kick=setTimeout(()=>{kick=null;if(hold||!seen)return;show(i+1);timer=setInterval(()=>show(i+1),3200);},delay);};
    dots.forEach((d,k)=>d.addEventListener('click',e=>{e.preventDefault();show(k);stop();start();}));
    fig.querySelector('.s-prev')?.addEventListener('click',()=>{show(i-1);stop();start();});
    fig.querySelector('.s-next')?.addEventListener('click',()=>{show(i+1);stop();start();});
    fig.addEventListener('mouseenter',()=>{hold=true;stop();}); fig.addEventListener('mouseleave',()=>{hold=false;start();});
    fig.addEventListener('focusin',()=>{hold=true;stop();}); fig.addEventListener('focusout',()=>{hold=false;start();});
    if('IntersectionObserver' in window){
      new IntersectionObserver(es=>{seen=es[0].isIntersecting; if(seen) start(900+(fi%3)*350); else stop();},{threshold:.25}).observe(fig);
    } else {seen=true;start();}
    document.addEventListener('visibilitychange',()=>{if(document.hidden)stop();else start();});
  });

  const f=document.getElementById('gform');
  if(f){
    const msg=document.getElementById('form-msg');
    f.addEventListener('submit',async e=>{
      e.preventDefault();
      if(f.querySelector('.hp input').value) return;
      if(!f.checkValidity()){msg.textContent='Please fill in your name, a valid email and a message.';return;}
      msg.textContent='Sending…';
      try{
        const r=await fetch(f.action,{method:'POST',body:new FormData(f),headers:{Accept:'application/json'}});
        if(r.ok){f.reset();msg.textContent='Thank you. Your message has been sent, and I will reply by email.';}
        else msg.textContent='The message could not be sent. Please try again later or contact me on LinkedIn.';
      }catch(_){msg.textContent='The message could not be sent. Please check your connection and try again.';}
    });
  }
})();
