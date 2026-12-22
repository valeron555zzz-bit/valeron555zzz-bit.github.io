{
const $=(s,r=document)=>r.querySelector(s),$$=(s,r=document)=>[...r.querySelectorAll(s)];
const calm=matchMedia('(prefers-reduced-motion:reduce)').matches;
const eur=n=>'€'+n.toLocaleString('en-US');
const clamp=(x,a=0,b=1)=>Math.min(b,Math.max(a,x));

/* ---------- what the visitor has chosen, kept between pages ---------- */
const day=(n,from=new Date())=>new Date(from.getFullYear(),from.getMonth(),from.getDate()+n);
const today=day(0);
let trip={place:'Nice Airport, Terminal 1',a:+day(3),b:+day(7),car:'',driver:false,seat:false};
try{const s=JSON.parse(localStorage.getItem('ostro-trip'));if(s&&s.a>=+today&&s.b>s.a)trip={...trip,...s}}catch{}
const watchers=[];
const save=()=>{try{localStorage.setItem('ostro-trip',JSON.stringify(trip))}catch{}watchers.forEach(f=>f())};
const days=()=>Math.round((trip.b-trip.a)/864e5);
const dm=(t,o={weekday:'short',day:'numeric',month:'short'})=>new Date(t).toLocaleDateString('en-GB',o);
const range=()=>`${dm(trip.a)} – ${dm(trip.b)}`;
const plural=(n,w)=>`${n} ${w}${n===1?'':'s'}`;
const PLACES=['Nice Airport, Terminal 1','Nice Airport, Terminal 2','Our garage, Port Lympia','Your hotel in Nice','Monaco, Casino Square'];
const price=c=>{const d=days(),base=c.price*d,off=d>=7?Math.round(base*.1):0,drv=trip.driver?12*d:0,seat=trip.seat?8*d:0;return{d,base,off,drv,seat,sum:base-off+drv+seat}};

$$('[data-place]').forEach(s=>{
  s.innerHTML=PLACES.map(p=>`<option>${p}</option>`).join('');
  const show=()=>s.value=trip.place;show();watchers.push(show);
  s.addEventListener('change',()=>{trip.place=s.value;save()});
});
const showDates=()=>$$('[data-dates]').forEach(b=>b.textContent=range());
showDates();watchers.push(showDates);

/* ---------- odometer: digits roll to the new price ---------- */
const odo=(el,str)=>{
  if(calm){el.textContent=str;return}
  const old=el._str;if(old===str)return;el._str=str;
  if(!old||old.length!==str.length){
    el.innerHTML='<span class="sr"></span><span class="odo" aria-hidden="true">'+[...str].map(c=>/\d/.test(c)?`<span class="dg"><span>${'0123456789'.split('').map(n=>`<i>${n}</i>`).join('')}</span></span>`:`<span>${c}</span>`).join('')+'</span>';
    el.offsetWidth;
  }
  el.firstChild.textContent=str;
  const ds=[...str].filter(c=>/\d/.test(c));
  $$('.dg>span',el).forEach((d,i,all)=>{d.style.transitionDelay=(all.length-1-i)*55+'ms';d.style.transform=`translateY(${-ds[i]*10}%)`});
};

/* ---------- date range picker, always in English ---------- */
let cal,first,from,calBtn;
const closeCal=()=>{if(!cal)return;cal.remove();cal=null;calBtn.setAttribute('aria-expanded',false)};
const month=m=>{
  const n=new Date(m.getFullYear(),m.getMonth()+1,0).getDate(),lead=(m.getDay()+6)%7;let h='';
  for(let i=1;i<=n;i++){const t=+new Date(m.getFullYear(),m.getMonth(),i),end=from?from:trip.b,on=t===(from||trip.a)||(!from&&t===end);
    h+=`<button type="button" data-t="${t}" ${t<+today?'disabled':''} class="${on?'on':!from&&t>trip.a&&t<trip.b?'in':''}" aria-label="${dm(t,{day:'numeric',month:'long',year:'numeric'})}" ${i===1?`style="grid-column:${lead+1}"`:''}>${i}</button>`}
  return `<div><h4>${m.toLocaleDateString('en-GB',{month:'long',year:'numeric'})}</h4><div class="g">${['Mo','Tu','We','Th','Fr','Sa','Su'].map(d=>`<small>${d}</small>`).join('')}${h}</div></div>`};
const drawCal=()=>{
  cal.innerHTML=`<button type="button" class="nav prev" aria-label="Previous month" ${first<=today?'disabled style="opacity:.35"':''}>‹</button><button type="button" class="nav next" aria-label="Next month">›</button><div class="ms">${month(first)}${month(new Date(first.getFullYear(),first.getMonth()+1,1))}</div><div class="foot"><span role="status">${from?`From ${dm(from)}. Now pick the return day.`:`${range()}, ${plural(days(),'day')}`}</span><button type="button" class="btn" ${from?'disabled style="opacity:.4"':''}>Done</button></div>`;
};
const placeCal=()=>{const r=calBtn.getBoundingClientRect(),h=cal.offsetHeight,w=cal.offsetWidth;
  cal.style.left=clamp(r.left,12,Math.max(12,innerWidth-w-12))+'px';
  cal.style.top=clamp(r.top-h-12>8?r.top-h-12:r.bottom+12,12,Math.max(12,innerHeight-h-12))+'px'};
$$('[data-cal]').forEach(b=>b.addEventListener('click',()=>{
  if(cal)return closeCal();
  calBtn=b;from=null;const s=new Date(trip.a);first=new Date(s.getFullYear(),s.getMonth(),1);
  cal=document.createElement('div');cal.className='cal';cal.setAttribute('role','dialog');cal.setAttribute('aria-label','Rental dates');
  document.body.append(cal);b.setAttribute('aria-expanded',true);drawCal();placeCal();
  cal.addEventListener('click',e=>{
    e.stopPropagation();const t=e.target.closest('button');if(!t)return;
    if(t.matches('.nav')){first=new Date(first.getFullYear(),first.getMonth()+(t.matches('.next')?1:-1),1);drawCal()}
    else if(t.dataset.t){const v=+t.dataset.t;if(from&&v>from){trip.a=from;trip.b=v;from=null;save()}else from=v;drawCal()}
    else{closeCal();b.focus()}
  });
}));
document.addEventListener('click',e=>{if(cal&&!e.target.closest('[data-cal]'))closeCal()});
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&cal){closeCal();calBtn.focus()}});
addEventListener('scroll',()=>cal&&placeCal(),{passive:true});

/* ---------- menu ---------- */
const mb=$('.menu');
mb.addEventListener('click',()=>{const o=mb.closest('.bar').classList.toggle('open');mb.setAttribute('aria-expanded',o);mb.textContent=o?'Close':'Menu'});

/* ---------- fleet ---------- */
const L=c=>`car.html#${c.id}`;
const lead=c=>innerHeight>innerWidth?{img:c.tall||c.img[0],pos:'50% 60%'}:{img:c.hero||c.img[0],pos:c.pos||'50% 75%'};
const card=c=>`<a class="car" href="${L(c)}"><div class="im"><img src="img/${c.img[0]}-s.webp" width="${c.w*300}" height="${c.h*300}" alt="${c.name}" loading="lazy"></div><div class="cap"><h3>${c.name}</h3><span class="pr">${eur(c.price)} a day</span></div><p>${c.line}. ${plural(c.seats,'seat')}, ${c.bags}</p></a>`;
const rows=$('#rows');
if(rows)rows.innerHTML=CARS.map(c=>`<a class="row" href="${L(c)}"><div class="im"><img src="img/${c.img[0]}-s.webp" alt="" loading="lazy"></div><div class="nm">${c.name}<small>${c.line}</small></div><div class="pr">${eur(c.price)}</div></a>`).join('');
const wall=$('#wall');
if(wall){
  let tag='all';
  const draw=()=>{
    const cs=CARS.filter(c=>tag==='all'||c.tags.includes(tag)),n=innerWidth>700?2:1,cols=Array.from({length:n},()=>({h:0,s:''}));
    cs.forEach(c=>{const k=cols.reduce((a,b)=>b.h+(b===a?0:.01)<a.h?b:a);k.s+=card(c);k.h+=c.h/c.w+.22});
    wall.innerHTML=cols.map(k=>`<div class="col">${k.s}</div>`).join('');wall.dataset.n=n;
    $('#count').textContent=plural(cs.length,'car');
  };
  draw();
  addEventListener('resize',()=>{if(+wall.dataset.n!==(innerWidth>700?2:1))draw()});
  $('#filters').addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;tag=b.dataset.tag;$$('#filters button').forEach(x=>x.setAttribute('aria-pressed',x===b));draw();
    const y=wall.getBoundingClientRect().top+scrollY-110;if(scrollY>y)scrollTo({top:y})});
}

/* ---------- one car ---------- */
const cp=$('#carpage');
if(cp){
  let c;
  const sum=()=>{
    const p=price(c);
    $('#sum').innerHTML=`<div><dt>${plural(p.d,'day')} at ${eur(c.price)}</dt><dd>${eur(p.base)}</dd></div>${p.off?`<div><dt>7 days or more, 10% off</dt><dd>−${eur(p.off)}</dd></div>`:''}${p.drv?`<div><dt>Second driver</dt><dd>${eur(p.drv)}</dd></div>`:''}${p.seat?`<div><dt>Child seat</dt><dd>${eur(p.seat)}</dd></div>`:''}`;
    odo($('#total'),eur(p.sum));
  };
  const draw=()=>{
    c=CARS.find(x=>x.id===location.hash.slice(1))||CARS[3];trip.car=c.id;save();
    document.title=`Hire a ${c.name} in Nice | Ostro`;
    const l=lead(c),other=c.img.find(i=>i!==l.img);
    $('#cstage').style.backgroundImage=`url(img/${l.img}-s.webp)`;$('#cimg').src=`img/${l.img}.webp`;$('.banner',cp).style.setProperty('--pos',l.pos);$('#cimg').alt=c.name;
    $('#cname').textContent=c.name;$('#cline').textContent=c.line;
    $('#cplate').innerHTML=[['Power',c.hp],['Seats',c.seats],['Luggage',c.bags],['From',eur(c.price)+' a day']].map(([a,b])=>`<div><span>${a}</span><b>${b}</b></div>`).join('')+'<a class="btn" href="#calc" data-go>Check my dates</a>';
    $('#ctext').textContent=c.text;
    $('#cfacts').innerHTML=[['Gearbox',c.gear],['Mileage','250 km a day, then €'+(c.price>250?'1.90':'0.35')+' per km'],['Driver','From '+c.age+' years old, licence held for '+(c.price>250?'5':'2')+' years'],['Deposit',eur(c.deposit)+' blocked on a card, released the day you return'],['Abroad','Italy and Monaco included']].map(([a,b])=>`<li><b>${a}</b><span>${b}</span></li>`).join('');
    const w=$('#cwide');w.hidden=!other;if(other)$('img',w).src=`img/${other}.webp`;$('img',w).alt='Another view of the '+c.name;
    const i=CARS.indexOf(c);$('#calso').innerHTML=[CARS[i-1]||CARS[i+2],CARS[i+1]||CARS[i-2]].map(card).join('');
    sum();
  };
  cp.addEventListener('click',e=>{if(e.target.closest('[data-go]')){e.preventDefault();$('#calc').scrollIntoView({behavior:calm?'auto':'smooth',block:'start'})}});
  ['driver','seat'].forEach(k=>{$('#'+k).checked=trip[k];$('#'+k).addEventListener('change',e=>{trip[k]=e.target.checked;save()})});
  draw();watchers.push(sum);
  addEventListener('hashchange',()=>{draw();scrollTo(0,0)});
}

/* ---------- the photo you tap grows into the next page ---------- */
let flying=null;
const land=()=>{flying?.forEach(x=>x.remove());flying=null};
addEventListener('pageshow',e=>e.persisted&&land());
document.addEventListener('click',e=>{
  const a=e.target.closest('a.car,a.row');
  if(!a||calm||flying||e.button||e.metaKey||e.ctrlKey||e.shiftKey||e.altKey)return;
  const c=CARS.find(x=>a.hash==='#'+x.id),box=$('.im',a);if(!c||!box)return;
  e.preventDefault();
  const r=box.getBoundingClientRect(),l=lead(c),H=Math.max(460,Math.min(innerHeight*.92,900));
  const veil=document.createElement('div'),fly=document.createElement('div');veil.className='veil';fly.className='fly';
  const im=n=>{const i=new Image;i.src=`img/${n}-s.webp`;i.alt='';i.style.objectPosition=l.pos;fly.append(i);return i};
  im(c.img[0]);const top=l.img!==c.img[0]?im(l.img):null,big=new Image;big.src=`img/${l.img}.webp`;
  document.body.append(veil,fly);flying=[veil,fly];
  const o={duration:620,easing:'cubic-bezier(.7,0,.15,1)',fill:'forwards'};
  veil.animate([{opacity:0},{opacity:1}],{...o,duration:380});
  top?.animate([{opacity:0},{opacity:1}],o);
  const f=fly.animate([{left:r.left+'px',top:r.top+'px',width:r.width+'px',height:r.height+'px',borderRadius:getComputedStyle(box).borderRadius},{left:0,top:0,width:document.documentElement.clientWidth+'px',height:H+'px',borderRadius:'0px'}],o);
  f.onfinish=()=>{if(cp){location.hash=c.id;requestAnimationFrame(()=>requestAnimationFrame(land))}else location.href=a.href;setTimeout(land,4000)};
});

/* ---------- contact ---------- */
const form=$('#ask');
if(form){
  const pick=()=>{const c=CARS.find(x=>x.id===trip.car);$('#pick').innerHTML=c?`<b>${c.name}, ${eur(price(c).sum)}</b>${range()}, ${plural(days(),'day')}. ${trip.place}`:`<b>${range()}</b>${trip.place}. No car chosen yet, tell us what you like.`};
  pick();watchers.push(pick);
  form.addEventListener('submit',e=>{
    e.preventDefault();const n=$('#nm').value.trim(),m=$('#em').value.trim(),er=$('#err');
    if(!n){er.textContent='Please tell us your name.';$('#nm').focus();return}
    if(!/^\S+@\S+\.\S+$/.test(m)){er.textContent='That email address looks incomplete.';$('#em').focus();return}
    form.innerHTML='<h2 style="font-size:clamp(30px,3.4vw,48px)"></h2><p>This is a demo site, so nothing was sent. On a live site the garage would get your dates, your car and your message, and you would get a copy by email.</p><a class="btn" href="fleet.html">Back to the cars</a>';
    $('h2',form).textContent=`Thank you, ${n}`;
  });
}

/* ---------- scroll: every moving part reads one number ---------- */
const hero=$('.hero'),nice=$('.nice'),strip=$('.strip'),track=$('.track'),banner=$('.banner'),legs=$$('.leg');
const wideStrip=()=>innerWidth>760&&!calm;
const size=()=>{if(strip)strip.style.height=wideStrip()?track.scrollWidth-innerWidth+innerHeight+'px':''};
const through=el=>{const r=el.getBoundingClientRect();return clamp(-r.top/(r.height-innerHeight))};
const ease=t=>t*t*(3-2*t);
let due=0;
const lights=$$('.nice,.list,.cost,.wall,.detail,.also,.wideimg,.qa'),topbar=$('.bar');
const frame=()=>{
  due=0;const H=innerHeight;
  topbar.classList.toggle('day',lights.some(l=>{const r=l.getBoundingClientRect();return r.top<60&&r.bottom>20&&!(l===nice&&through(nice)>.45)}));
  if(hero&&!calm){
    const s=$$('.slide',hero).filter(x=>x.offsetParent!==null||getComputedStyle(x).display!=='none'),n=s.length-1,p=through(hero)*(n+.35);
    s.forEach((x,i)=>{const t=i?ease(clamp((p-i+1-.12)/.76)):1;x.style.setProperty('--t',t.toFixed(4));if(i)s[i-1].style.setProperty('--u',t.toFixed(4))});
  }
  if(nice&&!calm){const p=through(nice);nice.style.setProperty('--p',ease(clamp(p/.55)).toFixed(4));nice.style.setProperty('--q',ease(clamp((p-.5)/.3)).toFixed(4))}
  if(calm&&nice){nice.style.setProperty('--p',1);nice.style.setProperty('--q',1)}
  if(strip&&wideStrip())track.style.transform=`translate3d(${-through(strip)*(track.scrollWidth-innerWidth)}px,0,0)`;
  if(banner&&!calm)banner.style.setProperty('--s',clamp(scrollY/H).toFixed(3));
  if(!calm)legs.forEach(l=>{const r=l.getBoundingClientRect();if(r.bottom>-H&&r.top<2*H)l.style.setProperty('--v',clamp((r.top+r.height/2-H/2)/H,-1,1).toFixed(3))});
  document.documentElement.style.setProperty('--a',(310+scrollY*.12)%360+'deg');
  document.documentElement.style.setProperty('--mx',50+45*Math.sin(scrollY/260)+'%');
};
const tick=()=>{if(!due)due=requestAnimationFrame(frame)};
addEventListener('scroll',tick,{passive:true});
addEventListener('resize',()=>{size();tick()});
size();frame();document.fonts?.ready.then(()=>{size();tick()});

/* ---------- light and depth follow the pointer ---------- */
const panels=$$('.glass'),deep=$$('.hero .pin,.banner,.contact,footer');
if(!calm&&matchMedia('(hover:hover) and (pointer:fine)').matches){
  let tx=0,ty=0,x=0,y=0,px=0,py=0,run=0;
  const step=()=>{
    x+=(tx-x)*.09;y+=(ty-y)*.09;
    deep.forEach(d=>{const r=d.getBoundingClientRect();if(r.bottom>0&&r.top<innerHeight){d.style.setProperty('--dx',x.toFixed(4));d.style.setProperty('--dy',y.toFixed(4))}});
    run=Math.abs(tx-x)+Math.abs(ty-y)>.002?requestAnimationFrame(step):0;
  };
  addEventListener('pointermove',e=>{
    px=e.clientX;py=e.clientY;tx=px/innerWidth*2-1;ty=py/innerHeight*2-1;
    panels.forEach(g=>{
      const r=g.getBoundingClientRect();if(r.bottom<0||r.top>innerHeight)return;
      const gx=px-r.left,gy=py-r.top;
      g.style.setProperty('--mx',gx+'px');g.style.setProperty('--my',gy+'px');
      g.style.setProperty('--a',Math.atan2(gx-r.width/2,r.height/2-gy)*180/Math.PI+'deg');
      g.style.setProperty('--glow',clamp(1-Math.hypot(Math.max(0,-gx,gx-r.width),Math.max(0,-gy,gy-r.height))/260).toFixed(2));
    });
    if(!run)run=requestAnimationFrame(step);
  },{passive:true});
}

/* ---------- opening ---------- */
const rise=(h,wait)=>{ // headline comes up line by line, then the plain text is put back
  if(calm||!h||!h.textContent)return;
  const txt=h.textContent,ws=txt.split(' ');h.innerHTML=ws.map(w=>`<span>${w}</span>`).join(' ');
  const lines=[];$$('span',h).forEach((s,i)=>{const t=s.offsetTop,l=lines[lines.length-1];l&&Math.abs(l.t-t)<4?l.w.push(ws[i]):lines.push({t,w:[ws[i]]})});
  h.innerHTML=lines.map(l=>`<span class="ln"><span>${l.w.join(' ')}</span></span>`).join(' ');
  const an=$$('.ln>span',h).map((s,i)=>s.animate([{transform:'translateY(112%) rotate(2.5deg)'},{transform:'none'}],{duration:950,delay:wait+i*110,easing:'cubic-bezier(.16,1,.3,1)',fill:'both'}));
  Promise.all(an.map(a=>a.finished)).then(()=>h.textContent=txt).catch(()=>h.textContent=txt);
  return an;
};
const drop=(el,wait)=>{ // a bead of glass falls in, squashes, and runs out to its full size
  const w=el.offsetWidth,h=el.offsetHeight,d=Math.min(64,h),r=getComputedStyle(el).borderTopLeftRadius;
  el.classList.add('bead');el._busy=true;
  const px=(a,b)=>({width:a+'px',height:b+'px'}),round=d/2+'px';
  const a=el.animate([
    {...px(d,d),borderRadius:round,transform:'translateY(-90px) scale(.2)',opacity:0,easing:'cubic-bezier(.4,0,.9,.6)'},
    {...px(d,d),borderRadius:round,transform:'translateY(0) scale(.86,1.16)',opacity:1,offset:.26,easing:'ease-out'},
    {...px(d*1.25,d),borderRadius:round,transform:'scale(1.12,.84)',offset:.36,easing:'cubic-bezier(.5,0,.2,1)'},
    {...px(w*1.025,Math.max(d,h*.94)),borderRadius:r,transform:'none',offset:.76,easing:'ease-in-out'},
    {...px(w*.994,h*1.02),borderRadius:r,transform:'none',offset:.89,easing:'ease-in-out'},
    {...px(w,h),borderRadius:r,transform:'none',opacity:1}],{duration:1250,delay:wait,fill:'both'});
  const kids=[...el.children].map((k,i)=>k.animate([{opacity:0,transform:'translateY(10px)'},{opacity:1,transform:'none'}],{duration:420,delay:wait+860+i*70,easing:'ease-out',fill:'both'}));
  const end=()=>{el.classList.remove('bead');el._busy=false;a.cancel();kids.forEach(k=>k.cancel());el._bend?.()};
  Promise.all([a,...kids].map(x=>x.finished)).then(end).catch(()=>{});
  return[a,...kids];
};
const root=document.documentElement;
if(root.classList.contains('intro')){
  const start=()=>{
    if(root.classList.contains('go'))return;root.classList.add('go');
    const all=[...rise($('.hero h1'),1550)||[],...drop($('.bar'),1900),...drop($('.book'),2050)];
    const sub=$('.hero .slide p').animate([{opacity:0,transform:'translateY(16px)'},{opacity:1,transform:'none'}],{duration:800,delay:1950,easing:'ease-out',fill:'both'});all.push(sub);
    const done=()=>{root.classList.remove('intro','go');sub.cancel()};
    const t=setTimeout(done,3900);
    const skip=()=>{all.forEach(a=>{try{a.finish()}catch{}});clearTimeout(t);root.classList.add('quick');setTimeout(()=>{done();root.classList.remove('quick')},380);['wheel','touchmove','keydown'].forEach(k=>removeEventListener(k,skip))};
    ['wheel','touchmove','keydown'].forEach(k=>addEventListener(k,skip,{passive:true,once:true}));
  };
  if(scrollY>40)root.classList.remove('intro');
  else{const im=$('#dusk');Promise.race([im.decode().catch(()=>{}),new Promise(r=>setTimeout(r,2500))]).then(start)}
}else if(!hero){
  rise($('.banner h1,.contact h1'),60);
  if(cp&&!calm)drop($('#cplate'),120);
}

/* ---------- liquid glass ----------
   Chromium can run an SVG displacement filter on what is behind an element.
   For each panel we draw a map of a rounded slab: flat in the middle, steep at the rim,
   so the photo bends at the edges like it does under a thick piece of glass.
   Safari and Firefox keep the blurred version from the stylesheet. */
if(/Chrome\//.test(navigator.userAgent)&&CSS.supports('backdrop-filter','url(#x)')){
  const NS='http://www.w3.org/2000/svg',svg=document.createElementNS(NS,'svg');
  svg.setAttribute('width',0);svg.setAttribute('height',0);svg.style.position='absolute';svg.setAttribute('aria-hidden','true');document.body.append(svg);
  let id=0;
  const bend=el=>{
    if(el._busy)return;const w=el.offsetWidth,h=el.offsetHeight;if(!w||!h||el._s===w+'x'+h)return;el._s=w+'x'+h;
    const k=.5,W=Math.ceil(w*k),H=Math.ceil(h*k),r=Math.min(parseFloat(getComputedStyle(el).borderTopLeftRadius)||0,w/2,h/2)*k,rim=Math.min(30,h/2.6)*k;
    const cv=document.createElement('canvas');cv.width=W;cv.height=H;const x=cv.getContext('2d'),im=x.createImageData(W,H),D=im.data;
    for(let j=0;j<H;j++)for(let i=0;i<W;i++){
      const px=i+.5-W/2,py=j+.5-H/2,qx=Math.abs(px)-(W/2-r),qy=Math.abs(py)-(H/2-r);
      let nx=0,ny=0,d;
      if(qx>0&&qy>0){const l=Math.hypot(qx,qy)||1;d=r-l;nx=qx/l;ny=qy/l}else if(qx>qy){d=r-qx;nx=1}else{d=r-qy;ny=1}
      const t=clamp(1-d/rim),m=1-Math.sqrt(1-t*t*.98),o=(j*W+i)*4;
      D[o]=128-Math.sign(px)*nx*m*127;D[o+1]=128-Math.sign(py)*ny*m*127;D[o+2]=128;D[o+3]=255;
    }
    x.putImageData(im,0,0);
    const f=document.createElementNS(NS,'filter'),n='glass'+(++id);
    f.id=n;f.setAttribute('filterUnits','userSpaceOnUse');f.setAttribute('color-interpolation-filters','sRGB');
    for(const[a,b]of[['x',0],['y',0],['width',w],['height',h]])f.setAttribute(a,b);
    f.innerHTML=`<feImage href="${cv.toDataURL()}" x="0" y="0" width="${w}" height="${h}" preserveAspectRatio="none" result="map"/><feGaussianBlur in="SourceGraphic" stdDeviation="${el.classList.contains('lens')?1.6:5}" result="soft"/><feDisplacementMap in="soft" in2="map" scale="110" xChannelSelector="R" yChannelSelector="G"/>`;
    svg.append(f);el._f?.remove();el._f=f;
    el.style.backdropFilter=`url(#${n}) saturate(1.5) brightness(${el.classList.contains('book')?.82:.94})`;
  };
  const ro=new ResizeObserver(es=>es.forEach(e=>bend(e.target)));
  $$('.glass').forEach(g=>{g._bend=()=>bend(g);ro.observe(g)});
}
}
