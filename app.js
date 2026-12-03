const KEY='tradebook.v1';
let S={trades:[],bal:1000},grp='sym',cm=null,cmAuto=true,editId=null;
const F={sym:'',side:'',setup:'',from:'',to:''};
const pass=x=>(!F.sym||x.sym===F.sym)&&(!F.side||x.side===F.side)&&(!F.setup||x.setup===F.setup)&&(!F.from||x.date>=F.from)&&(!F.to||x.date<=F.to);
const GK={sym:x=>x.sym,setup:x=>x.setup||'No setup',day:x=>['Sunday','Monday','Tuesday','Wednesday','Thursday','Friday','Saturday'][new Date(x.date+'T00:00:00').getDay()],side:x=>x.side==='Buy'?'Buy (long)':'Sell (short)',mood:x=>x.mood||'Not set'};
const GT={sym:'symbol',setup:'setup',day:'weekday',side:'side',mood:'mood'};
const $=id=>document.getElementById(id);
const iso=d=>d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');
let CUR='$';const fmt=n=>(n<0?'-':'')+CUR+Math.abs(n).toLocaleString('en-US',{minimumFractionDigits:2,maximumFractionDigits:2});
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const cls=n=>n>0?'pos':n<0?'neg':'';
let DB={active:'main',accounts:{},cur:'$',del:{}};
function load(){try{const r=localStorage.getItem(KEY);if(r){const o=JSON.parse(r);if(o&&o.accounts){DB=o;S=DB.accounts[DB.active]||S}else if(o&&Array.isArray(o.trades))S=o}}catch(e){}if(!S.name)S.name='Main account';DB.accounts[DB.active]=S;CUR=S.cur||'$'}
function save(){DB.accounts[DB.active]=S;try{localStorage.setItem(KEY,JSON.stringify(DB))}catch(e){toast('Could not save: browser storage may be full or blocked. Download a backup and remove some screenshots.')}}
let tt;function toast(m){const t=$('toast');t.textContent=m;t.classList.add('on');clearTimeout(tt);tt=setTimeout(()=>t.classList.remove('on'),3800)}

function stats(){
  const t=S.trades.filter(pass).sort((a,b)=>a.date<b.date?-1:a.date>b.date?1:a.id-b.id);
  let eq=S.bal,peak=eq,dd=0,ddp=0,gw=0,gl=0,w=0,l=0,net=0,cw=0,cl=0,mw=0,ml=0,best=0,worst=0;const curve=[eq],rs=[];
  t.forEach(x=>{net+=x.pl;eq+=x.pl;curve.push(eq);peak=Math.max(peak,eq);dd=Math.max(dd,peak-eq);if(peak>0)ddp=Math.max(ddp,(peak-eq)/peak);
    if(x.pl>0){w++;gw+=x.pl;cw++;cl=0;mw=Math.max(mw,cw)}else if(x.pl<0){l++;gl-=x.pl;cl++;cw=0;ml=Math.max(ml,cl)}
    best=Math.max(best,x.pl);worst=Math.min(worst,x.pl);
    if(x.risk>0)rs.push(x.pl/x.risk)});
  return{t,net,eq,curve,dd,ddp,w,l,best,worst,mw,ml,n:t.length,wr:t.length?w/t.length:0,
    pf:gl?gw/gl:(gw?Infinity:0),avgW:w?gw/w:0,avgL:l?gl/l:0,
    avgR:rs.length?rs.reduce((a,b)=>a+b,0)/rs.length:null}
}
function curveSVG(c){
  if(c.length<2)return'';
  const W=800,H=150,p=12,mn=Math.min(...c),r=(Math.max(...c)-mn)||1;
  const d=c.map((v,i)=>(i?'L':'M')+(i/(c.length-1)*W).toFixed(1)+' '+(H-p-(v-mn)/r*(H-2*p)).toFixed(1)).join('');
  return `<svg viewBox="0 0 ${W} ${H}" preserveAspectRatio="none" role="img" aria-label="Equity curve"><path d="${d}L${W} ${H}L0 ${H}Z" fill="rgba(201,168,76,.18)"/><path d="${d}" fill="none" stroke="#C9A84C" stroke-width="3" stroke-linejoin="round" vector-effect="non-scaling-stroke"/></svg>`;
}
function render(){
  const s=stats(),n=s.n;
  $('net').textContent=fmt(s.net);
  $('eqv').textContent=(n?`Balance ${fmt(s.eq)} after ${n} trade${n>1?'s':''}`:'No trades yet')+(Object.values(F).some(Boolean)?' (filtered view)':'');
  $('curve').innerHTML=curveSVG(s.curve);
  const cells=[
    ['Win rate',n?(s.wr*100).toFixed(1)+'%':'–',n?`${s.w} wins, ${s.l} losses`:'wins ÷ all trades'],
    ['Profit factor',n?(s.pf===Infinity?'∞':s.pf.toFixed(2)):'–','gross profit ÷ gross loss'],
    ['Reward to risk',s.l&&s.w?(s.avgW/s.avgL).toFixed(2):'–','average win ÷ average loss'],
    ['Expectancy',n?fmt(s.net/n):'–','average result per trade'],
    ['Max drawdown',n?fmt(s.dd):'–',n?(s.ddp*100).toFixed(1)+'% below peak balance':'drop from peak balance'],
    ['Average R',s.avgR===null?'–':s.avgR.toFixed(2)+'R','needs the amount risked per trade'],
    ['Best trade',n?fmt(s.best):'–','single largest win'],
    ['Worst trade',n?fmt(s.worst):'–','single largest loss'],
    ['Longest streaks',n?`${s.mw}W / ${s.ml}L`:'–','wins and losses in a row']
  ];
  $('stats').innerHTML=cells.map(c=>`<div><span>${c[0]}</span><b>${c[1]}</b><small>${c[2]}</small></div>`).join('');

  const m={};s.t.forEach(x=>{const k0=GK[grp](x),o=m[k0]||(m[k0]={n:0,w:0,pl:0});o.n++;o.pl+=x.pl;if(x.pl>0)o.w++});
  const rows=Object.entries(m).sort((a,b)=>b[1].pl-a[1].pl),mx=Math.max(1,...rows.map(r=>Math.abs(r[1].pl)));
  $('bysym').innerHTML=rows.length?rows.map(([k,o])=>{const w=Math.abs(o.pl)/mx*50;
    return `<div class="sym"><div>${esc(k)}<em>${o.n} trade${o.n>1?'s':''}, ${Math.round(o.w/o.n*100)}% won</em></div><div class="track"><i style="${o.pl>=0?'left:50%':'right:50%'};width:${w}%;background:${o.pl>=0?'var(--win)':'var(--loss)'}"></i></div><b class="${cls(o.pl)}" style="text-align:right">${fmt(o.pl)}</b></div>`}).join(''):'<p class="empty">Results appear here once you add trades.</p>';

  $('tw').innerHTML=n?`<table><thead><tr><th>Date</th><th>Symbol</th><th>Side</th><th>Setup</th><th class="n">Lots</th><th class="n">Result</th><th class="n">R</th><th>Notes</th><th></th></tr></thead><tbody>`+
    [...s.t].reverse().map(x=>`<tr><td>${esc(x.date)}</td><td>${esc(x.sym)}</td><td>${esc(x.side)}</td><td>${esc(x.setup||'–')}</td><td class="n">${x.lots||'–'}</td><td class="n ${cls(x.pl)}">${fmt(x.pl)}</td><td class="n">${x.risk>0?(x.pl/x.risk).toFixed(2)+'R':'–'}</td><td class="nt" title="${esc(x.note||'')}">${esc(x.note||'')}</td><td class="n">${x.img?`<button class="x" data-img="${x.id}" aria-label="View chart screenshot">Chart</button> `:''}<button class="x" data-edit="${x.id}" aria-label="Edit trade">Edit</button> <button class="x" data-id="${x.id}" aria-label="Delete trade">×</button></td></tr>`).join('')+'</tbody></table>'
    :'<p class="empty">No trades yet. Log one, import your MT5 history, or load sample trades to see how it works.</p>';
  $('bal').value=S.bal;
  $('gh').textContent='Results by '+GT[grp];
  document.querySelectorAll('[data-g]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.g===grp)));
  const opt=(el,vals,cur)=>{el.innerHTML='<option value="">All</option>'+vals.map(v=>`<option${v===cur?' selected':''}>${esc(v)}</option>`).join('')};
  opt($('fs'),[...new Set(S.trades.map(x=>x.sym))].sort(),F.sym);opt($('ft'),[...new Set(S.trades.map(x=>x.setup).filter(Boolean))].sort(),F.setup);
  $('gt').value=S.goal||'';$('gl').value=S.dll||'';
  $('setups').innerHTML=[...new Set(S.trades.map(x=>x.setup).filter(Boolean))].map(v=>`<option value="${esc(v)}">`).join('');
  cal();
}

/* CSV import */
function parseCSV(txt){
  const first=txt.split(/\r?\n/).find(x=>x.trim())||'';
  const d=[',',';','\t'].map(c=>[c,first.split(c).length]).sort((a,b)=>b[1]-a[1])[0][0];
  const rows=[];let row=[],cur='',q=false;
  for(let i=0;i<txt.length;i++){const c=txt[i];
    if(q){if(c==='"'){if(txt[i+1]==='"'){cur+='"';i++}else q=false}else cur+=c}
    else if(c==='"')q=true;
    else if(c===d){row.push(cur);cur=''}
    else if(c==='\n'||c==='\r'){if(c==='\r'&&txt[i+1]==='\n')i++;row.push(cur);rows.push(row);row=[];cur=''}
    else cur+=c}
  if(cur||row.length){row.push(cur);rows.push(row)}
  return{rows:rows.filter(r=>r.some(x=>x.trim())),d};
}
function importCSV(txt){
  const{rows,d}=parseCSV(txt.replace(/^\uFEFF/,''));
  const hi=rows.findIndex(r=>r.some(c=>/profit/i.test(c))&&r.some(c=>/symbol/i.test(c)));
  if(hi<0)return toast('Could not find Symbol and Profit columns in that file.');
  const h=rows[hi].map(c=>c.trim().toLowerCase());
  const col=(...k)=>{for(const x of k){const i=h.indexOf(x);if(i>=0)return i}for(const x of k){const i=h.findIndex(c=>c.includes(x));if(i>=0)return i}return -1};
  const iT=col('close time','time','open time','date'),iS=col('symbol'),iY=col('type','direction'),iV=col('volume','lots','size'),iP=col('profit'),iC=col('commission'),iW=col('swap'),iR=col('risk');
  const num=v=>{let x=String(v||'').replace(/[\s\u00a0]/g,'');x=d===';'?x.replace(/,/g,'.'):x.replace(/,/g,'');const n=parseFloat(x.replace(/[^\d.\-]/g,''));return isNaN(n)?0:n};
  const have=new Set(S.trades.map(x=>[x.date,x.sym,x.side,x.lots,x.pl].join('|')));
  let added=0,dup=0,id=Date.now();
  rows.slice(hi+1).forEach(r=>{
    const m=/(\d{4})[.\-\/](\d{2})[.\-\/](\d{2})/.exec(r[iT]||'');
    const sym=(r[iS]||'').trim().toUpperCase(),ty=(r[iY]||'').toLowerCase();
    if(!m||!sym||(iY>=0&&!/buy|sell/.test(ty)))return;
    const t={id:id++,date:`${m[1]}-${m[2]}-${m[3]}`,sym,side:ty.includes('sell')?'Sell':'Buy',lots:iV>=0?num(r[iV]):0,
      pl:+(num(r[iP])+(iC>=0?num(r[iC]):0)+(iW>=0?num(r[iW]):0)).toFixed(2),risk:iR>=0?num(r[iR]):0};
    const k=[t.date,t.sym,t.side,t.lots,t.pl].join('|');
    if(have.has(k)){dup++;return}have.add(k);S.trades.push(t);added++});
  save();render();
  toast(added?`Imported ${added} trade${added>1?'s':''}${dup?`, skipped ${dup} duplicate${dup>1?'s':''}`:''}.`:dup?'Those trades are already in your journal.':'No trades found. Check that the file is an MT5 history export.');
}
function sample(){
  let s=7;const r=()=>(s=(s*16807)%2147483647)/2147483647;
  const syms=['XAUUSD','EURUSD','GBPUSD','USOIL','USDJPY'],out=[],d0=new Date(2026,7,3),id=Date.now();
  for(let i=0;i<46;i++){
    const dt=new Date(d0.getTime()+Math.floor(i*1.1)*864e5),risk=[20,25,30][Math.floor(r()*3)];
    const m=r()<.54?(.8+r()*2.2):-(.6+r()*.5);
    out.push({id:id+i,date:iso(dt),sym:syms[Math.floor(r()*syms.length)],side:r()<.5?'Buy':'Sell',lots:+(.05+Math.floor(r()*5)*.05).toFixed(2),pl:+(risk*m).toFixed(2),risk,setup:['Breakout','Pullback','Range fade'][Math.floor(r()*3)],mood:['Calm','Calm','Rushed','Fearful','Overconfident'][Math.floor(r()*5)],note:''});
  }
  S.trades=out;S.bal=1000;save();render();toast('Sample trades loaded. Clear all to start your own.');
}

/* events */
$('d').value=iso(new Date());
$('form').addEventListener('submit',e=>{
  e.preventDefault();
  const sym=$('s').value.trim().toUpperCase(),pl=parseFloat($('pl').value);
  if(!sym||isNaN(pl))return toast('Add a symbol and a profit or loss amount.');
  const wasEdit=!!editId,t={id:editId||Date.now(),date:$('d').value,sym,side:$('side').value,lots:parseFloat($('lots').value)||0,pl:+pl.toFixed(2),risk:parseFloat($('risk').value)||0,setup:$('setup').value.trim(),note:$('note').value.trim(),mood:$('mood').value,img:SHOT!==null?SHOT:((S.trades.find(x=>x.id===editId)||{}).img||''),chk:getChk(),u:Date.now()};
  if(wasEdit){S.trades=S.trades.map(x=>x.id===editId?t:x);editId=null;$('sub').textContent='Add trade';$('cancel').hidden=true}else S.trades.push(t);
  save();render();$('s').value='';$('lots').value='';$('pl').value='';$('risk').value='';$('note').value='';resetExtras();closeDrawer();toast(wasEdit?'Trade updated.':'Trade added.');
});
$('tw').addEventListener('click',e=>{
  const b=e.target.closest('button[data-id]');if(!b)return;
  S.trades=S.trades.filter(x=>String(x.id)!==b.dataset.id);(DB.del||(DB.del={}))[b.dataset.id]=Date.now();save();render();toast('Trade deleted.');
});
$('bal').addEventListener('change',()=>{S.bal=Math.max(0,parseFloat($('bal').value)||0);save();render()});
$('file').addEventListener('change',e=>{
  const f=e.target.files[0];if(!f)return;
  const fr=new FileReader();fr.onload=()=>importCSV(String(fr.result));fr.onerror=()=>toast('Could not read that file.');fr.readAsText(f);e.target.value='';
});
$('impLbl').addEventListener('keydown',e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();$('file').click()}});
$('demo').addEventListener('click',sample);
$('copy').addEventListener('click',async()=>{
  if(!S.trades.length)return toast('Nothing to copy yet.');
  const csv='Date,Symbol,Side,Lots,Result,Risk\n'+stats().t.map(x=>[x.date,x.sym,x.side,x.lots,x.pl,x.risk].join(',')).join('\n');
  try{await navigator.clipboard.writeText(csv);toast('CSV copied. Paste it into a spreadsheet.')}catch(e){toast('Your browser blocked copying.')}
});
let armed=0;
$('clear').addEventListener('click',()=>{
  if(!armed){armed=setTimeout(()=>{armed=0;$('clear').textContent='Clear all'},3500);$('clear').textContent='Click again to clear';return}
  clearTimeout(armed);armed=0;$('clear').textContent='Clear all';S.trades=[];save();render();toast('Journal cleared.');
});
function cal(){
  const s=stats();
  if(cmAuto||!cm){const last=s.t.length?s.t[s.t.length-1].date:iso(new Date());cm=new Date(+last.slice(0,4),+last.slice(5,7)-1,1)}
  const y=cm.getFullYear(),mo=cm.getMonth(),days=new Date(y,mo+1,0).getDate(),off=(new Date(y,mo,1).getDay()+6)%7,by={};
  s.t.forEach(x=>{if(+x.date.slice(0,4)===y&&+x.date.slice(5,7)-1===mo){const k=+x.date.slice(8,10),o=by[k]||(by[k]={pl:0,n:0});o.pl+=x.pl;o.n++}});
  const vals=Object.values(by),mx=Math.max(1,...vals.map(o=>Math.abs(o.pl))),tot=vals.reduce((a,o)=>a+o.pl,0);
  $('mh').textContent=cm.toLocaleString('en-US',{month:'long',year:'numeric'})+(vals.length?': '+fmt(tot):'');
  let h=['Mon','Tue','Wed','Thu','Fri','Sat','Sun'].map(d=>`<b class="wd">${d}</b>`).join('')+'<i></i>'.repeat(off);
  for(let d=1;d<=days;d++){const o=by[d],a=o?Math.min(1,Math.abs(o.pl)/mx)*.5+.12:0;
    h+=`<div class="day"${o?` style="background:${o.pl>=0?'rgba(47,125,79,':'rgba(166,50,40,'}${a.toFixed(2)})"`:''} title="${o?o.n+' trade'+(o.n>1?'s':''):'No trades'}"><span>${d}</span>${o?`<em>${o.pl>0?'+':''}${Math.round(o.pl)}</em>`:''}</div>`}
  $('cal').innerHTML=h;
  const tg=S.goal||0,dl=S.dll||0,br=Object.entries(by).filter(([k,o])=>dl&&o.pl<=-dl).map(([k])=>k);
  $('gout').innerHTML=(tg?`<div class="prog"><i style="width:${Math.max(0,Math.min(100,tot/tg*100)).toFixed(0)}%"></i></div><p>${fmt(tot)} of ${fmt(tg)} monthly target (${Math.max(0,tot/tg*100).toFixed(0)}%)</p>`:'')+(dl?`<p class="${br.length?'neg':''}">${br.length?`Daily loss limit hit on day${br.length>1?'s':''} ${br.join(', ')}.`:'No days over your loss limit this month.'}</p>`:'');
}
document.querySelectorAll('[data-g]').forEach(b=>b.addEventListener('click',()=>{grp=b.dataset.g;render()}));
$('pm').addEventListener('click',()=>{cmAuto=false;cm=new Date(cm.getFullYear(),cm.getMonth()-1,1);cal()});
$('nm').addEventListener('click',()=>{cmAuto=false;cm=new Date(cm.getFullYear(),cm.getMonth()+1,1);cal()});
function rcalc(){
  const bal=parseFloat($('rb').value)||(S.bal+S.trades.reduce((a,x)=>a+x.pl,0)),rp=parseFloat($('rp').value)||0,sl=parseFloat($('rs').value)||0,pv=parseFloat($('rv').value)||0,risk=bal*rp/100;
  $('rout').innerHTML=sl&&pv?`Risk ${fmt(risk)} on a ${sl}-pip stop: <b>${(risk/(sl*pv)).toFixed(2)} lots</b>`:'Enter your stop distance and pip value to size the trade.';
}
['rb','rp','rs','rv'].forEach(id=>$(id).addEventListener('input',rcalc));
[['fs','sym'],['fd','side'],['ft','setup'],['ff','from'],['fto','to']].forEach(([id,k])=>$(id).addEventListener('change',()=>{F[k]=$(id).value;render()}));
$('freset').addEventListener('click',()=>{Object.keys(F).forEach(k=>F[k]='');['fd','ff','fto'].forEach(id=>$(id).value='');render()});
$('gt').addEventListener('change',()=>{S.goal=parseFloat($('gt').value)||0;save();cal()});
$('gl').addEventListener('change',()=>{S.dll=parseFloat($('gl').value)||0;save();cal()});
$('tw').addEventListener('click',e=>{
  const b=e.target.closest('button[data-edit]');if(!b)return;
  const x=S.trades.find(t=>String(t.id)===b.dataset.edit);if(!x)return;
  editId=x.id;$('d').value=x.date;$('s').value=x.sym;$('side').value=x.side;$('lots').value=x.lots||'';$('pl').value=x.pl;$('risk').value=x.risk||'';$('setup').value=x.setup||'';$('note').value=x.note||'';$('mood').value=x.mood||'';fillExtras(x);
  $('sub').textContent='Save changes';$('cancel').hidden=false;openDrawer();
});
$('cancel').addEventListener('click',()=>{editId=null;$('sub').textContent='Add trade';$('cancel').hidden=true;$('form').reset();$('d').value=iso(new Date())});
load();render();rcalc();
