/* Optional cloud sync with Supabase. Needs the table from supabase/schema.sql. */
let SB=null;
const sbs=m=>{$('sbs').textContent=m};
try{const c=JSON.parse(localStorage.getItem('tradebook.sb')||'{}');$('sbUrl').value=c.url||'';$('sbKey').value=c.key||'';$('sbEmail').value=c.email||''}catch(e){}

function mergeDB(a,b){
  const del={...(b.del||{}),...(a.del||{})},out={active:a.active,cur:a.cur,del,accounts:{}};
  new Set([...Object.keys(a.accounts),...Object.keys(b.accounts)]).forEach(id=>{
    const A=a.accounts[id],B=b.accounts[id];if(!A||!B){out.accounts[id]=A||B;return}
    const m=new Map();[...B.trades,...A.trades].forEach(t=>{const o=m.get(t.id);if(!o||(t.u||0)>=(o.u||0))m.set(t.id,t)});
    out.accounts[id]={...B,...A,trades:[...m.values()].filter(t=>!(del[t.id]&&del[t.id]>(t.u||0)))};
  });
  return out;
}
function lib(){return new Promise((ok,no)=>{if(window.supabase)return ok();const s=document.createElement('script');s.src='https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.45.4/dist/umd/supabase.js';s.onload=ok;s.onerror=()=>no(new Error('Could not load the Supabase library. Check your connection.'));document.head.appendChild(s)})}
async function client(){
  const url=$('sbUrl').value.trim(),key=$('sbKey').value.trim();
  if(!/^https:\/\//.test(url)||!key)throw new Error('Add your Supabase project URL and anon key first.');
  try{localStorage.setItem('tradebook.sb',JSON.stringify({url,key,email:$('sbEmail').value.trim()}))}catch(e){}
  await lib();if(!SB||SB._u!==url){SB=window.supabase.createClient(url,key);SB._u=url}return SB;
}
async function auth(up){
  try{const sb=await client(),cr={email:$('sbEmail').value.trim(),password:$('sbPw').value};
    const {data,error}=up?await sb.auth.signUp(cr):await sb.auth.signInWithPassword(cr);if(error)throw error;
    $('sbPw').value='';sbs(up&&!data.session?'Check your email to confirm your account, then sign in.':'Signed in. Press Sync now.');
  }catch(e){sbs(e.message)}
}
async function syncNow(){
  try{const sb=await client(),{data:{session}}=await sb.auth.getSession();if(!session)throw new Error('Sign in first.');
    save();const uid=session.user.id,{data:row,error}=await sb.from('journals').select('data').eq('user_id',uid).maybeSingle();if(error)throw error;
    const remote=row&&row.data?cleanDB(row.data):null,merged=remote?mergeDB(DB,remote):DB;
    const {error:e2}=await sb.from('journals').upsert({user_id:uid,data:merged,updated_at:new Date().toISOString()});if(e2)throw e2;
    useDB(merged);sbs('Synced at '+new Date().toLocaleTimeString());
  }catch(e){sbs(e.message)}
}
$('sbIn').addEventListener('click',()=>auth(false));
$('sbUp').addEventListener('click',()=>auth(true));
$('sbSync').addEventListener('click',syncNow);
$('sbOut').addEventListener('click',async()=>{try{if(SB)await SB.auth.signOut();sbs('Signed out.')}catch(e){sbs(e.message)}});
