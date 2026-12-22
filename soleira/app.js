const $=(s,r=document)=>r.querySelector(s),$$=(s,r=document)=>[...r.querySelectorAll(s)];
const calm=matchMedia('(prefers-reduced-motion:reduce)').matches;
const clamp=(v,a=0,b=1)=>Math.min(b,Math.max(a,v)),ease=t=>t*t*(3-2*t),span=(p,a,b)=>clamp((p-a)/(b-a));
const eur=n=>'€'+Math.round(n).toLocaleString('en-GB');
const beds=h=>h.beds?h.beds+' bedroom'+(h.beds>1?'s':''):'Studio';
const byId=id=>HOMES.find(h=>h.id===id)||HOMES[4];

/* ---------- doors ---------- */
const pc=n=>(n*100).toFixed(3)+'%';
const wall=(id,style,room,lazy=true)=>{ // the wall photo has a hole where the door was; the leaves hang in it
  const d=DOOR[id],l=lazy?' loading="lazy"':'',one=!d.s;
  return `<span class="wall" style="${style}"><span class="hole" style="left:${pc(d.x)};top:${pc(d.y)};width:${pc(d.w)};height:${pc(d.h)}">${room?`<img class="in" src="img/${room}-s.webp" alt=""${l}>`:''}${one?'':`<span class="leaf l" style="width:${pc(d.s)}"><img src="img/d${id}l.webp" alt=""${l}></span>`}<span class="leaf r" style="width:${pc(1-d.s)}"><img src="img/d${id}r.webp" alt=""${l}></span></span><img src="img/d${id}.webp" alt=""${l}></span>`;
};
const TALL={46:79,169:69,51:90,'6l':80,11:79,'6e':79,53:88,66:99};
const card=h=>{
  const d=DOOR[h.id],H=TALL[h.id],W=H*d.ar,x=clamp((d.x+d.w/2)*W-26,0,W-52),y=H*(1-d.y-d.h)-.4;
  return `<a class="card" href="home.html#${h.id}" style="--c:${h.c}" data-id="${h.id}"><span class="clip">${wall(h.id,`width:calc(${W.toFixed(2)}*var(--u));height:calc(${H}*var(--u));left:calc(${(-x).toFixed(2)}*var(--u));bottom:calc(${(-y).toFixed(2)}*var(--u))`,h.rooms[0])}</span><span class="cap"><span class="no">${h.no}</span><b>${h.area}</b><b>${eur(h.price)}</b><span>${beds(h)}, ${h.m2} m²</span></span></a>`;
};
const enter=e=>{const a=e.target.closest('.card');if(!a||e.metaKey||e.ctrlKey||calm)return;e.preventDefault();a.classList.add('on');
  setTimeout(()=>{if(here==='home'){location.hash=a.dataset.id}else location.href=a.href},620)};

/* A row of housefronts as wide as the screen, thresholds on one line, with one door in the middle. */
const LEFT=['46','6e','6l','53'],RIGHT=['66','11','51','53'];
const row=(box,id,at)=>{
  const el=$('.row',box);let m={};
  const lay=()=>{
    const VW=box.clientWidth,VH=box.clientHeight,small=VW<VH,T=id==='169'?.985:small?.88:.91,cx=VW*(small?.5:at);
    const make=(k,mid)=>{const d=DOOR[k],thr=d.y+d.h,h=Math.max((small?.5:.6)*VH/d.h*(k==='66'?.8:1),T*VH/thr,k==='169'?0:(1-T)*VH/(1-thr))*1.004;return{k,d,h,w:h*d.ar,top:T*VH-thr*h}};
    const mid=make(id),hc=mid.d.x+mid.d.w/2;mid.left=cx-hc*mid.w;const all=[mid];
    const ls=LEFT.filter(k=>k!==id),rs=RIGHT.filter(k=>k!==id);let L=mid.left,R=mid.left+mid.w;
    while(L>0&&ls.length){const p=make(ls.shift());p.left=L-p.w+1;L=p.left;all.push(p)}
    while(R<VW&&rs.length){const p=make(rs.shift());p.left=R-1;R+=p.w-1;all.push(p)}
    const key=all.map(p=>p.k).join();
    if(m.key!==key){el.innerHTML=all.map(p=>wall(p.k,'',null,false)).join('')}
    all.forEach((p,j)=>Object.assign(el.children[j].style,{left:p.left+'px',top:p.top+'px',width:p.w+'px',height:p.h+'px'}));
    [...el.children].forEach((c,j)=>{if(j)c.style.setProperty('--o',0)});
    $('.hole',el).style.background='none';$('.hole',el).style.setProperty('--per',mid.h*.9+'px');$('.hole',el).classList.add('open');
    const hw=mid.d.w*mid.w,hh=mid.d.h*mid.h,hx=cx,hy=mid.top+(mid.d.y+mid.d.h/2)*mid.h;
    m={key,VW,VH,hw,hh,hx,hy,S:Math.max(VW/hw,VH/hh)*1.08,r:Math.max(hw/VW,hh/VH)*1.02};
    el.style.setProperty('--hx',hx+'px');el.style.setProperty('--hy',hy+'px');
  };
  lay();
  const room=$('.room',box);
  const draw=(open,go)=>{
    el.firstElementChild.style.setProperty('--o',open.toFixed(4));
    const e=ease(go),tx=(m.VW/2-m.hx)*e,ty=(m.VH/2-m.hy)*e;
    el.style.visibility=go>=1?'hidden':'visible';
    el.style.transform=`translate(${tx}px,${ty}px) scale(${Math.pow(m.S,e)})`;
    const s=Math.pow(m.S,e),x=(m.hx-m.VW/2)*(1-e),y=(m.hy-m.VH/2)*(1-e); // the room must reach every visible edge of the doorway
    const need=(h,V,o)=>2*Math.min(h*s/2,V/2+Math.abs(o))/(V*1.3)*1.01,k=Math.max(Math.pow(m.r,1-e),need(m.hw,m.VW,x),need(m.hh,m.VH,y));
    return{e,k,x,y,room};
  };
  return{lay,draw,m:()=>m};
};

/* ---------- sideways browsing ---------- */
const arrows=n=>`<span class="arrows"><button type="button" data-go="-1" aria-label="Previous ${n}"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15 4 7 12l8 8"/></svg></button><span class="at" role="status"></span><button type="button" data-go="1" aria-label="Next ${n}"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="m9 4 8 8-8 8"/></svg></button></span>`;
const chev=d=>`<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${d?'m9 4 8 8-8 8':'M15 4 7 12l8 8'}"/></svg>`;
const slider=(box,tr,where)=>{
  const n=tr.children.length,at=$('.at',box),b=$$('.arrows button',box);let i=0,q=0,hold=0;
  const go=()=>{q=0;i=where(tr,hold?i:-1);at.textContent=`${i+1} of ${n}`;b[0].disabled=!i;b[1].disabled=i===n-1};
  const ask=()=>{if(!q)q=requestAnimationFrame(go)};
  let goal=0;const free=()=>{hold=0;if(Math.abs(tr.scrollLeft-goal)>12)ask()};
  const step=d=>{i=clamp(i+d,0,n-1);clearTimeout(hold);hold=setTimeout(free,1e3);const c=tr.children[i];goal=clamp(c.offsetLeft+c.offsetWidth/2-tr.clientWidth/2,0,tr.scrollWidth-tr.clientWidth);tr.scrollTo({left:goal,behavior:calm?'auto':'smooth'});go()}; // the chosen one wins while the strip is still moving
  tr.addEventListener('scroll',ask,{passive:true});['wheel','touchstart','pointerdown'].forEach(k=>tr.addEventListener(k,()=>{clearTimeout(hold);free()},{passive:true}));new ResizeObserver(ask).observe(tr);go();
  b.forEach(x=>x.addEventListener('click',()=>step(+x.dataset.go)));
  tr.addEventListener('keydown',e=>{const d={ArrowLeft:-1,ArrowRight:1}[e.key];if(d){e.preventDefault();step(d)}});
  let x0=null,s0=0,far=0; // a mouse can take hold of the strip too
  tr.addEventListener('dragstart',e=>e.preventDefault());
  tr.addEventListener('pointerdown',e=>{if(e.pointerType==='mouse'&&!e.button){x0=e.clientX;s0=tr.scrollLeft;far=0}});
  addEventListener('pointermove',e=>{if(x0===null)return;far=Math.max(far,Math.abs(e.clientX-x0));if(far>6){tr.classList.add('drag');tr.scrollLeft=s0-(e.clientX-x0)}});
  addEventListener('pointerup',()=>{if(x0===null)return;x0=null;tr.classList.remove('drag')});
  tr.addEventListener('click',e=>{if(far>6){e.preventDefault();e.stopPropagation();far=0}},true);
};

/* ---------- pages ---------- */
const here=document.body.dataset.page;
$('.mb')?.addEventListener('click',e=>{const o=$('.bar').classList.toggle('open');e.target.setAttribute('aria-expanded',o);e.target.textContent=o?'Close':'Menu'});
const movers=[];

if(here==='index'){
  $('.street .hd').insertAdjacentHTML('beforeend',arrows('home'));$('.track').innerHTML=['46','11','6l','66','53','169','6e','51'].map(i=>card(byId(i))).join('');
  const box=$('.walk .pin'),W=row(box,'53',.66),walk=$('.walk'),img=$('.room img'),view=$('.view'),title=$('.title'),inside=$('.inside'),hill=$('.hill');
  const paint=()=>{
    if(calm){W.draw(.8,0);const r=W.draw(.8,0);r.room.style.transform=`translate(${r.x}px,${r.y}px) scale(${r.k})`;return}
    const b=walk.getBoundingClientRect(),p=clamp(-(b.top-66)/(b.height-innerHeight));
    const r=W.draw(ease(span(p,.02,.24)),span(p,.13,.46)),z=ease(span(p,.6,.86));
    // the porch doors in the photograph sit about 66% across and 49% down
    const el=r.room,w=el.offsetWidth,h=el.offsetHeight,s=Math.max(w/2200,h/1467),ox=(w-2200*s)*.62+2200*s*.655,oy=(h-1467*s)*.5+1467*s*.49;
    img.style.transformOrigin=ox+'px '+oy+'px';img.style.transform=`scale(${1+z*3.4})`;
    el.style.transform=`translate(${r.x}px,${r.y}px) scale(${r.k})`;
    view.style.opacity=ease(span(p,.73,.81));$('img',view).style.transform=`scale(${1.35-.35*ease(span(p,.68,1))})`;
    title.style.transform=`translateY(${-130*ease(span(p,.02,.15))}%)`;title.style.visibility=p>.16?'hidden':'visible';
    const q=ease(span(p,.44,.52))*(1-ease(span(p,.6,.66)));inside.style.transform=`translateY(${(1-q)*140}%)`;inside.style.visibility=q<.01?'hidden':'visible';
    const g=span(p,.82,.92);hill.style.opacity=g;hill.style.transform=`translateY(${(1-ease(g))*60}px)`;hill.style.visibility=g?'visible':'hidden';
  };
  movers.push(paint);addEventListener('resize',()=>{W.lay();paint()});
  // street: swipe, drag or use the arrows; the door you stop at opens
  slider($('.street'),$('.track'),(tr,pick)=>{
    const V=tr.clientWidth,end=tr.scrollWidth-V,p=end>0?clamp(tr.scrollLeft/end):0,c0=tr.firstElementChild,w=c0.offsetWidth,edge=c0.offsetLeft+w/2,one=V<861,focus=one?V/2:edge+p*(V-2*edge),far=[...tr.children].map(c=>Math.abs(c.offsetLeft-tr.scrollLeft+w/2-focus)/w),at=pick<0?far.indexOf(Math.min(...far)):pick;
    [...tr.children].forEach((c,i)=>c.style.setProperty('--o',one?clamp(1.2-far[i]*1.7).toFixed(3):+(i===at)));
    return at;
  });
  // last door
  const kb=$('.knock .pin'),K=row(kb,'169',.66),kn=$('.knock');
  const kp=()=>{const b=kn.getBoundingClientRect();if(b.top>innerHeight*1.2)return;const p=calm?.5:clamp(-(b.top-66)/(b.height-innerHeight));const r=K.draw(ease(span(p,0,.6)),span(p,.35,1)*.62);r.room.style.transform=`translate(${r.x}px,${r.y}px) scale(${r.k})`};
  movers.push(kp);addEventListener('resize',()=>{K.lay();kp()});
}

const homeCalc=(box,start,fixed)=>{
  if(!box)return;let main=true;
  const imt=(p,m)=>{ // mainland Portugal, 2026 table: rate and the amount to deduct
    const t=m?[[106346,0,0],[145470,.02,2126.92],[198347,.05,6491.02],[330539,.07,10457.96],[660982,.08,13763.35]]:[[106346,.01,0],[145470,.02,1063.46],[198347,.05,5427.56],[330539,.07,9394.5],[633931,.08,12699.89]];
    for(const[l,r,d]of t)if(p<=l)return p*r-d;return p*(p<=1150853?.06:.075)};
  const C=['#17348f','#f1b31c','#c8202b'];
  box.innerHTML=`<div class="seg" role="group" aria-label="How you will use the home"><button type="button" aria-pressed="true" data-m="1">I will live there</button><button type="button" aria-pressed="false" data-m="">Second home</button></div>${fixed?'':`<label for="price">Price of the home</label><output id="pv" for="price"></output><input id="price" type="range" min="150000" max="1500000" step="5000" value="${start}">`}<div class="stackbar" aria-hidden="true"><i></i><i></i><i></i></div><ul class="sum"></ul><p class="fine">Rates for mainland Portugal in 2026. The lawyer and deeds line is our estimate of 1.5%. This is a guide, not tax advice.</p>`;
  const go=()=>{const p=fixed||+$('#price').value,a=imt(p,main),s=p*.008,l=p*.015,sum=a+s+l;if(!fixed)$('#pv').textContent=eur(p);
    $$('.stackbar i',box).forEach((b,i)=>{b.style.width=[a,s,l][i]/(p*.1)*100+'%';b.style.background=C[i]});
    $('.sum',box).innerHTML=[['Transfer tax (IMT)',a],['Stamp duty, 0.8%',s],['Lawyer and deeds',l]].map(([n,v],i)=>`<li><span><i style="background:${C[i]}"></i>${n}</span><span>${eur(v)}</span></li>`).join('')+`<li><span>On top of the price</span><span>${eur(sum)}</span></li>`};
  $('#price',box)?.addEventListener('input',go);
  $$('.seg button',box).forEach(b=>b.addEventListener('click',()=>{main=!!b.dataset.m;$$('.seg button',box).forEach(x=>x.setAttribute('aria-pressed',x===b));go()}));go();
};
homeCalc($('#calc'),565000);

if(here==='homes'){
  const g=$('.grid');g.innerHTML=HOMES.map(h=>`<div class="cell">${card(h)}</div>`).join('');let n=0;
  const go=()=>{const max=+$('#max').value;$('#maxv').textContent=max>=1300000?'any price':eur(max);let c=0;
    $$('.cell',g).forEach((x,i)=>{const h=HOMES[i],ok=h.beds>=n&&(max>=1300000||h.price<=max);x.hidden=!ok;c+=ok});
    $('#count').textContent=c?c+(c>1?' homes':' home')+(c>1?' match':' matches'):'Nothing at that price. Try fewer bedrooms.'};
  $('#max').addEventListener('input',go);$$('.tools .seg button').forEach(b=>b.addEventListener('click',()=>{n=+b.dataset.n;$$('.tools .seg button').forEach(x=>x.setAttribute('aria-pressed',x===b));go()}));go();
  if(!matchMedia('(hover:hover)').matches&&!calm)movers.push(()=>$$('.card',g).forEach(c=>{const r=c.getBoundingClientRect(),d=Math.abs(r.top+r.height/2-innerHeight/2)/innerHeight;c.style.setProperty('--o',clamp(1.2-d*2.6).toFixed(3))}));
}

if(here==='home'){
  let R,raf;const root=$('main');
  const show=()=>{
    const h=byId(location.hash.slice(1)),i=HOMES.indexOf(h);document.title=`No. ${h.no}, ${h.area} | Soleira`;scrollTo(0,0);cancelAnimationFrame(raf);
    root.style.setProperty('--c',h.c);
    root.innerHTML=`<section class="enter"><div class="room"><img src="img/${h.rooms[0]}.webp" alt="${h.alts[0]}"></div><div class="row" aria-hidden="true"></div><nav class="hop" aria-label="Other homes"><a href="#${HOMES[(i+7)%8].id}">${chev(0)}<span>No. ${HOMES[(i+7)%8].no}, ${HOMES[(i+7)%8].area}</span></a><a href="#${HOMES[(i+1)%8].id}"><span>No. ${HOMES[(i+1)%8].no}, ${HOMES[(i+1)%8].area}</span>${chev(1)}</a></nav><div class="plate"><h1>No. ${h.no}, ${h.area}</h1><p>${h.line}</p><p class="pr">${eur(h.price)}</p></div></section>
<div class="pad"><div class="facts"><div><b>${h.m2} m²</b><span>${h.kind}</span></div><div><b>${h.beds||'Studio'}</b><span>${h.beds?(h.beds>1?'bedrooms':'bedroom'):'one open room'}</span></div><div><b>${eur(h.price/h.m2)}</b><span>per square metre</span></div><div><b style="font-size:clamp(20px,1.9vw,28px)">${h.floor}</b><span>access</span></div></div></div>
<section class="about pad"><div><h2>${h.line}</h2><p class="t">${h.text}</p><p style="margin-top:30px"><a class="btn" href="visit.html#${h.id}">Book a visit</a></p></div><div class="say"><h3>What the photos don’t show</h3><ul>${h.truth.map(t=>`<li>${t}</li>`).join('')}</ul></div></section>
<section class="rooms"><div class="hd pad"><h2>Look around</h2>${arrows('photo')}</div><div class="shots" tabindex="0" aria-label="Photos of the home">${h.rooms.map((r,j)=>`<figure><span><img src="img/${r}.webp" alt="${h.alts[j]}"></span><figcaption>${h.alts[j]}</figcaption></figure>`).join('')}</div></section>
<section class="cost pad"><div><h2>What No. ${h.no} costs in the end</h2><p class="lede">The price is ${eur(h.price)}. Portugal adds a transfer tax and a stamp duty, and somebody has to write the deeds.</p></div><div class="calc" id="hc"></div></section>
<section class="next pad"><h2>Two more doors</h2><div class="grid homes">${[1,2].map(k=>`<div class="cell">${card(HOMES[(i+k)%HOMES.length])}</div>`).join('')}</div></section>`;
    homeCalc($('#hc'),0,h.price);
    slider($('.rooms'),$('.shots'),(tr,pick)=>{let at=0,best=1e9;[...tr.children].forEach((f,k)=>{const d=(f.offsetLeft+f.offsetWidth/2-tr.scrollLeft-tr.clientWidth/2)/tr.clientWidth;if(Math.abs(d)<best){best=Math.abs(d);at=k}f.style.setProperty('--d',clamp(d,-1,1).toFixed(4))});return pick<0?at:pick});
    const box=$('.enter'),plate=$('.plate',box);R=row(box,h.id,.6);
    const at=(o,g)=>{const r=R.draw(o,g);r.room.style.transform=`translate(${r.x}px,${r.y}px) scale(${r.k})`};
    if(calm){at(1,1);return}
    at(0,0);plate.style.visibility='hidden';
    const im=[...$$('.enter img')].slice(0,5).map(x=>x.decode().catch(()=>{}));
    Promise.race([Promise.all(im),new Promise(r=>setTimeout(r,2500))]).then(()=>{let t0;const skip=()=>{t0=-1e5};['wheel','touchmove','keydown'].forEach(k=>addEventListener(k,skip,{passive:true,once:true}));
      const step=t=>{t0??=t;const s=(t-t0)/1000;at(ease(span(s,.25,1.5)),span(s,.75,2.5));
        if(s<2.5)raf=requestAnimationFrame(step);else{plate.style.visibility='visible';plate.animate([{transform:'translateY(130%)'},{transform:'none'}],{duration:700,easing:'cubic-bezier(.16,1,.3,1)'})}};raf=requestAnimationFrame(step)});
    tick();
  };
  addEventListener('hashchange',show);addEventListener('resize',()=>{R?.lay();R?.draw(1,1)});show();
}

if(here==='visit'){
  const s=$('#home'),side=$('.side');s.innerHTML=HOMES.map(h=>`<option value="${h.id}">No. ${h.no}, ${h.area}, ${eur(h.price)}</option>`).join('');if(DOOR[location.hash.slice(1)])s.value=location.hash.slice(1);
  let R;const put=()=>{side.innerHTML='<div class="room"><img alt=""></div><div class="row" aria-hidden="true"></div>';const h=byId(s.value);$('.room img',side).src=`img/${h.rooms[0]}.webp`;R=row(side,h.id,.5);const r=R.draw(0,0);r.room.style.transform=`translate(${r.x}px,${r.y}px) scale(${r.k})`};
  put();s.addEventListener('change',put);addEventListener('resize',put);
  const d=$('#day'),iso=x=>x.getFullYear()+'-'+String(x.getMonth()+1).padStart(2,'0')+'-'+String(x.getDate()).padStart(2,'0'),t=new Date();t.setDate(t.getDate()+1);d.min=iso(t);t.setDate(t.getDate()+2);if(!t.getDay()||/-(12-25|01-01)$/.test(iso(t)))t.setDate(t.getDate()+1);d.value=iso(t);
  $('form').addEventListener('submit',e=>{e.preventDefault();const n=$('#name').value.trim(),m=$('#mail').value.trim(),er=$('.err');
    const bad=!n?'Add your name so we know who to expect.':!/^\S+@\S+\.\S+$/.test(m)?'That email address looks incomplete.':!d.value||d.value<d.min?'Choose a day from tomorrow on.':'';
    er.textContent=bad;if(bad)return;const h=byId(s.value),w=new Date(d.value+'T12:00').toLocaleDateString('en-GB',{weekday:'long',day:'numeric',month:'long'});
    const el=side.querySelector('.wall'),t0=performance.now();const go=t=>{const k=clamp((t-t0)/1300);R.draw(ease(k),0);if(k<1)requestAnimationFrame(go)};calm?R.draw(1,0):requestAnimationFrame(go);
    const p=document.createElement('p');p.className='done';p.setAttribute('role','status');p.textContent=`See you at No. ${h.no}, ${h.area}, on ${w} at ${$('#time').value}.`;const q=document.createElement('p');q.textContent='This is a concept site, so nothing was sent and no visit was booked.';e.target.replaceChildren(p,q)});
}

document.addEventListener('click',enter);
/* ---------- scroll ---------- */
var due=0;
function frame(){due=0;movers.forEach(f=>f());if(calm)return;
  $$('.truth,.tram').forEach(x=>{const r=x.getBoundingClientRect();x.style.setProperty('--v',clamp((r.top+r.height/2-innerHeight/2)/innerHeight,-1,1).toFixed(3))});
  const hs=$$('.hood');hs.forEach((x,i)=>{const n=hs[i+1];if(n)x.style.setProperty('--k',clamp(1-(n.getBoundingClientRect().top-66)/innerHeight).toFixed(3))})}
function tick(){if(!due)due=requestAnimationFrame(frame)}
addEventListener('scroll',tick,{passive:true});addEventListener('resize',tick);frame();
addEventListener('pageshow',e=>{if(e.persisted)$$('.card.on').forEach(c=>c.classList.remove('on'))});
