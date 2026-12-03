/* Live market headlines from public RSS feeds, converted to JSON by rss2json.com. */
const FEEDS={'Forex (FXStreet)':'https://www.fxstreet.com/rss/news','Markets (CNBC)':'https://www.cnbc.com/id/10000664/device/rss/rss.html','Business (BBC)':'https://feeds.bbci.co.uk/news/business/rss.xml','Nigeria business (BusinessDay)':'https://businessday.ng/feed/'};
let newsItems=[];
$('nf').innerHTML=Object.keys(FEEDS).map(k=>`<option>${esc(k)}</option>`).join('');
$('nchips').innerHTML=['Gold','Oil','Dollar','Euro','Pound','Yen','Fed','Inflation','Bitcoin'].map(k=>`<button data-k="${k}">${k}</button>`).join('');
const strip=s=>String(s||'').replace(/<[^>]*>/g,' ').replace(/&nbsp;/g,' ').replace(/\s+/g,' ').trim();
const okUrl=u=>/^https?:\/\//i.test(u)?esc(u):'#';
function ago(d){const t=new Date(String(d||'').replace(' ','T')+'Z').getTime();if(!t)return'';const m=Math.max(0,Math.round((Date.now()-t)/6e4));return m<60?m+' min ago':m<1440?Math.round(m/60)+' h ago':Math.round(m/1440)+' d ago'}
function drawNews(){
  const q=$('nq').value.trim().toLowerCase(),it=newsItems.filter(i=>!q||(i.title+' '+strip(i.description)).toLowerCase().includes(q));
  $('newsList').innerHTML=it.length?it.map(i=>`<article class="nw"><a href="${okUrl(i.link)}" target="_blank" rel="noopener noreferrer">${esc(strip(i.title))}</a><small>${esc(ago(i.pubDate))}</small><p>${esc(strip(i.description).slice(0,170))}</p></article>`).join(''):'<p class="empty">No headlines match your keyword.</p>';
}
async function loadNews(){
  const name=$('nf').value,url=FEEDS[name];$('ns').textContent='Loading headlines…';
  try{const r=await fetch('https://api.rss2json.com/v1/api.json?rss_url='+encodeURIComponent(url)),j=await r.json();
    if(j.status!=='ok')throw new Error(j.message||'Feed error');newsItems=j.items||[];
    $('ns').textContent='Updated '+new Date().toLocaleTimeString([],{hour:'2-digit',minute:'2-digit'})+'. Refreshes every 5 minutes while this tab is open.';drawNews();
  }catch(e){newsItems=[];$('ns').textContent='Could not load this feed.';$('newsList').innerHTML=`<p class="empty">The news service did not respond. Try Refresh, or open the source directly: <a href="${esc(url)}" target="_blank" rel="noopener noreferrer">${esc(name)}</a>.</p>`}
}
$('nr').addEventListener('click',loadNews);
$('nf').addEventListener('change',loadNews);
$('nq').addEventListener('input',drawNews);
$('nchips').addEventListener('click',e=>{const b=e.target.closest('button[data-k]');if(!b)return;$('nq').value=b.dataset.k;drawNews()});
const newsOpen=()=>!document.querySelector('[data-view="news"]').hidden;
document.querySelector('[data-nav="news"]').addEventListener('click',()=>{if(!newsItems.length)loadNews()});
window.addEventListener('hashchange',()=>{if(location.hash==='#news'&&!newsItems.length)loadNews()});
setInterval(()=>{if(newsOpen())loadNews()},3e5);
if(location.hash==='#news')loadNews();
