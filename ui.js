/* Interface layer: views, drawer, filters toggle, theme, shortcuts. Loaded after app.js. */
const views=['dash','journal','calendar','news','tools'];
const drawer=$('drawer'),back=$('back');

function openDrawer(){
  drawer.classList.add('open');back.classList.add('open');drawer.setAttribute('aria-hidden','false');
  setTimeout(()=>$('s').focus(),260);
}
function closeDrawer(){
  if(editId){editId=null;$('sub').textContent='Add trade';$('cancel').hidden=true;$('form').reset();$('d').value=iso(new Date());resetExtras()}
  drawer.classList.remove('open');back.classList.remove('open');drawer.setAttribute('aria-hidden','true');
}
function show(v){
  if(!views.includes(v))v='dash';
  document.querySelectorAll('.view').forEach(el=>{el.hidden=el.dataset.view!==v});
  document.querySelectorAll('[data-nav]').forEach(b=>b.setAttribute('aria-current',b.dataset.nav===v?'page':'false'));
  if(location.hash.slice(1)!==v)location.hash=v;
}

document.querySelectorAll('[data-nav]').forEach(b=>b.addEventListener('click',()=>show(b.dataset.nav)));
window.addEventListener('hashchange',()=>show(location.hash.slice(1)));
$('openAdd').addEventListener('click',openDrawer);
$('closeDrawer').addEventListener('click',closeDrawer);
$('cancel').addEventListener('click',closeDrawer);
back.addEventListener('click',closeDrawer);
$('filtBtn').addEventListener('click',()=>{const f=$('filters');f.hidden=!f.hidden;$('filtBtn').setAttribute('aria-expanded',String(!f.hidden))});

document.addEventListener('keydown',e=>{
  if(e.key==='Escape'&&drawer.classList.contains('open'))return closeDrawer();
  if((e.key==='n'||e.key==='N')&&!e.metaKey&&!e.ctrlKey&&!e.altKey&&!/INPUT|SELECT|TEXTAREA/.test(document.activeElement.tagName)){e.preventDefault();openDrawer()}
});

/* theme */
const curTheme=()=>document.documentElement.dataset.theme||((typeof matchMedia==='function'&&matchMedia('(prefers-color-scheme: dark)').matches)?'dark':'light');
try{const t=localStorage.getItem('tradebook.theme');if(t)document.documentElement.dataset.theme=t}catch(e){}
$('theme').addEventListener('click',()=>{
  const t=curTheme()==='dark'?'light':'dark';document.documentElement.dataset.theme=t;
  try{localStorage.setItem('tradebook.theme',t)}catch(e){}
});

/* show how many filters are active */
const _render=render;
render=function(){_render();const nf=Object.values(F).filter(Boolean).length;$('fbadge').textContent=nf||'';$('fbadge').hidden=!nf};

render();
show(location.hash.slice(1));
