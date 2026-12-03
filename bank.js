/* Bank-style balance card: count-up balance, hide balance, activity statement, quick actions. */
let HIDE=false,shown=0,anim=0;
try{HIDE=localStorage.getItem('tradebook.hide')==='1'}catch(e){}
const CODES={'$':'USD','€':'EUR','£':'GBP','₦':'NGN'};
const money=v=>HIDE?'••••••':fmt(v);
const change=v=>(v>0?'+':v<0?'-':'')+(HIDE?'••••':fmt(Math.abs(v)));
const EYE={on:'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/></svg>',
off:'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 3l18 18M10.6 6.2A9.8 9.8 0 0 1 12 6c6 0 10 6 10 6a17 17 0 0 1-3.2 3.7M6.6 6.7C3.9 8.4 2 12 2 12s4 6 10 6c1.5 0 2.9-.4 4.1-1"/></svg>'};

function countTo(el,to){
  cancelAnimationFrame(anim);
  if(HIDE||(typeof matchMedia==='function'&&matchMedia('(prefers-reduced-motion: reduce)').matches)){shown=to;el.textContent=money(to);return}
  const from=shown,t0=performance.now();
  const step=t=>{const k=Math.min(1,(t-t0)/700),e=1-Math.pow(1-k,3);shown=k<1?from+(to-from)*e:to;el.textContent=fmt(shown);if(k<1)anim=requestAnimationFrame(step)};
  anim=requestAnimationFrame(step);
}
function tone(id,v,txt){const el=$(id);el.textContent=txt;el.className=v>0?'up':v<0?'dn':''}
function bank(){
  const all=S.trades,net=all.reduce((a,x)=>a+x.pl,0),total=S.bal+net,today=iso(new Date()),mo=today.slice(0,7);
  const day=all.filter(x=>x.date===today).reduce((a,x)=>a+x.pl,0),mon=all.filter(x=>x.date.slice(0,7)===mo).reduce((a,x)=>a+x.pl,0),ret=S.bal?net/S.bal*100:0;
  $('cardName').textContent=S.name||'Account';$('cardCur').textContent=CODES[CUR]||CUR;
  countTo($('balAmt'),total);
  tone('chDay',day,change(day));tone('chMo',mon,change(mon));
  tone('chRet',ret,(ret>0?'+':'')+ret.toFixed(1)+'%');tone('net',net,change(net));
  $('eqv').textContent=(all.length?`Starting balance ${money(S.bal)} with ${all.length} trade${all.length>1?'s':''} logged`:'No trades yet')+(Object.values(F).some(Boolean)?'. Filters change only the stats below.':'');
  $('eye').innerHTML=HIDE?EYE.off:EYE.on;$('eye').setAttribute('aria-pressed',String(HIDE));$('eye').setAttribute('aria-label',HIDE?'Show balance':'Hide balance');
  const rec=[...all].sort((a,b)=>a.date<b.date?1:a.date>b.date?-1:b.id-a.id).slice(0,6);
  $('act').innerHTML=rec.length?rec.map(x=>`<div class="act"><div class="av">${esc(x.sym.slice(0,3))}</div><div><b>${esc(x.sym)}</b> ${esc(x.side)}<small>${esc(x.date)}${x.setup?', '+esc(x.setup):''}</small></div><b class="${x.pl>=0?'pos':'neg'}">${change(x.pl)}</b></div>`).join(''):'<p class="empty">Your latest trades appear here like a bank statement.</p>';
}
const _rb=render;
render=function(){_rb();bank()};

function toggleHide(){HIDE=!HIDE;try{localStorage.setItem('tradebook.hide',HIDE?'1':'0')}catch(e){}bank()}
$('eye').addEventListener('click',toggleHide);
document.querySelectorAll('[data-go]').forEach(b=>b.addEventListener('click',()=>{const g=b.dataset.go;g==='add'?openDrawer():show(g)}));
document.addEventListener('keydown',e=>{if((e.key==='b'||e.key==='B')&&!e.metaKey&&!e.ctrlKey&&!e.altKey&&!/INPUT|SELECT|TEXTAREA/.test(document.activeElement.tagName))toggleHide()});
$('card').addEventListener('pointermove',e=>{const r=$('card').getBoundingClientRect();$('card').style.setProperty('--mx',((e.clientX-r.left)/r.width*100).toFixed(0)+'%');$('card').style.setProperty('--my',((e.clientY-r.top)/r.height*100).toFixed(0)+'%')});
