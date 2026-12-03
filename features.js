/* Accounts, currency, screenshots, checklist, drawdown, backup and restore. */
const CK=['Followed my trading plan','Risk set before entry','Stop loss placed','Checked the news calendar','Higher timeframe agrees'];
const IMG=/^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+\/=]+$/;
let SHOT=null;

/* checklist */
GK.chk=x=>x.chk?`${[...x.chk].filter(c=>c==='1').length} of ${CK.length} checks`:'Not scored';GT.chk='checklist score';
$('chk').innerHTML=CK.map((c,i)=>`<label class="cb"><input type="checkbox" data-i="${i}"> ${c}</label>`).join('');
const getChk=()=>[...document.querySelectorAll('#chk input')].map(i=>+i.checked).join('');

/* screenshots */
function prev(u){$('shotPrev').innerHTML=u&&IMG.test(u)?`<img src="${u}" alt="Screenshot preview"><button type="button" class="x" id="rmShot">Remove screenshot</button>`:''}
function fillExtras(x){SHOT=null;$('shot').value='';prev(x.img);document.querySelectorAll('#chk input').forEach((c,i)=>{c.checked=String(x.chk||'')[i]==='1'})}
function resetExtras(){fillExtras({})}
$('shot').addEventListener('change',e=>{
  const f=e.target.files[0];if(!f)return;const fr=new FileReader();
  fr.onload=()=>{const im=new Image();im.onload=()=>{const k=Math.min(1,900/im.width),c=document.createElement('canvas');c.width=Math.round(im.width*k);c.height=Math.round(im.height*k);c.getContext('2d').drawImage(im,0,0,c.width,c.height);SHOT=c.toDataURL('image/jpeg',.72);prev(SHOT)};im.onerror=()=>toast('That file is not an image.');im.src=fr.result};fr.readAsDataURL(f);
});
$('shotPrev').addEventListener('click',e=>{if(e.target.id==='rmShot'){SHOT='';prev('')}});
$('cancel').addEventListener('click',resetExtras);
$('tw').addEventListener('click',e=>{const b=e.target.closest('button[data-img]');if(!b)return;const x=S.trades.find(t=>String(t.id)===b.dataset.img);if(x&&IMG.test(x.img||'')){$('lbImg').src=x.img;$('lb').hidden=false}});
$('lb').addEventListener('click',()=>{$('lb').hidden=true});
document.addEventListener('keydown',e=>{if(e.key==='Escape')$('lb').hidden=true});

/* accounts and currency */
function fillAccts(){$('acct').innerHTML=Object.entries(DB.accounts).map(([id,a])=>`<option value="${esc(id)}"${id===DB.active?' selected':''}>${esc(a.name||'Account')}</option>`).join('');$('cur').value=S.cur||'$'}
function switchAcct(id){if(!DB.accounts[id])return;save();DB.active=id;S=DB.accounts[id];CUR=S.cur||'$';cmAuto=true;editId=null;render()}
$('acct').addEventListener('change',()=>switchAcct($('acct').value));
$('cur').addEventListener('change',()=>{S.cur=$('cur').value;CUR=S.cur;save();render()});
$('addAcct').addEventListener('click',()=>{
  const n=$('newAcct').value.trim();if(!n)return toast('Name the new account first.');
  const id='a'+Date.now();DB.accounts[id]={name:n.slice(0,30),trades:[],bal:1000,cur:CUR};$('newAcct').value='';switchAcct(id);toast('Account added.');
});
let dArm=0;
$('delAcct').addEventListener('click',()=>{
  if(Object.keys(DB.accounts).length<2)return toast('Keep at least one account.');
  if(!dArm){dArm=setTimeout(()=>{dArm=0;$('delAcct').textContent='Delete this account'},3500);$('delAcct').textContent='Click again to delete';return}
  clearTimeout(dArm);dArm=0;$('delAcct').textContent='Delete this account';
  const next=Object.keys(DB.accounts).find(k=>k!==DB.active);delete DB.accounts[DB.active];
  DB.active=next;S=DB.accounts[next];CUR=S.cur||'$';cmAuto=true;save();render();toast('Account deleted.');
});

/* drawdown chart */
function ddSVG(c){
  if(c.length<2)return'';let pk=c[0];const d=c.map(v=>{pk=Math.max(pk,v);return v-pk}),mn=Math.min(...d)||-1,W=800,H=120;
  const p=d.map((v,i)=>`${i?'L':'M'}${(i/(c.length-1)*W).toFixed(1)} ${(6+v/mn*(H-12)).toFixed(1)}`).join('');
  return `<svg viewBox="0 0 ${W} ${H}" preserveAspectRatio="none" role="img" aria-label="Drawdown chart"><path d="${p}L${W} 6L0 6Z" style="fill:var(--crim);fill-opacity:.22"/><path d="${p}" fill="none" style="stroke:var(--crim)" stroke-width="2.5" vector-effect="non-scaling-stroke"/></svg>`;
}
const _r0=render;
render=function(){
  _r0();fillAccts();const s=stats();$('dd').innerHTML=ddSVG(s.curve);
  $('ddn').textContent=s.n?`Deepest drop: ${fmt(s.dd)}, ${(s.ddp*100).toFixed(1)}% below your peak balance.`:'Drawdown appears here once you add trades.';
};

/* clean any imported data before it touches the app */
const cleanT=t=>t&&typeof t.pl==='number'&&isFinite(t.pl)&&/^\d{4}-\d\d-\d\d$/.test(t.date)&&t.sym?{id:t.id||Date.now()+Math.random(),date:t.date,sym:String(t.sym).slice(0,14),side:t.side==='Sell'?'Sell':'Buy',lots:+t.lots||0,pl:t.pl,risk:+t.risk||0,setup:String(t.setup||'').slice(0,24),note:String(t.note||'').slice(0,120),mood:String(t.mood||'').slice(0,20),img:IMG.test(t.img||'')?t.img:'',chk:/^[01]{5}$/.test(t.chk||'')?t.chk:'',u:+t.u||0}:null;
function cleanDB(o){
  if(!o||typeof o!=='object')return null;let acc=o.accounts;if(!acc&&Array.isArray(o.trades))acc={main:o};if(!acc||typeof acc!=='object')return null;
  const out={active:'',cur:'$',del:Object.create(null),accounts:Object.create(null)};
  Object.entries(acc).forEach(([id,a])=>{if(!a||!Array.isArray(a.trades))return;out.accounts[String(id).slice(0,40)]={name:String(a.name||'Account').slice(0,30),cur:['$','€','£','₦'].includes(a.cur)?a.cur:'$',bal:+a.bal||0,goal:+a.goal||0,dll:+a.dll||0,trades:a.trades.map(cleanT).filter(Boolean)}});
  const ids=Object.keys(out.accounts);if(!ids.length)return null;out.active=out.accounts[o.active]?o.active:ids[0];
  if(o.del&&typeof o.del==='object')Object.entries(o.del).forEach(([k,v])=>{if(+v)out.del[k]=+v});return out;
}
function useDB(d){DB=d;S=DB.accounts[DB.active];CUR=S.cur||'$';cmAuto=true;editId=null;save();render()}

/* backup and restore */
$('bkDown').addEventListener('click',()=>{
  save();const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([JSON.stringify(DB)],{type:'application/json'}));
  a.download='tradebook-backup-'+iso(new Date())+'.json';document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(a.href),1500);toast('Backup downloaded.');
});
$('bkFile').addEventListener('change',e=>{
  const f=e.target.files[0];if(!f)return;const fr=new FileReader();
  fr.onload=()=>{let d=null;try{d=cleanDB(JSON.parse(String(fr.result)))}catch(x){}if(!d)toast('That file is not a Tradebook backup.');else{useDB(d);toast('Backup restored.')}};
  fr.readAsText(f);e.target.value='';
});
$('bkLbl').addEventListener('keydown',e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();$('bkFile').click()}});
