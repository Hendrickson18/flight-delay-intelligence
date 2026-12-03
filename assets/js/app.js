/* Flight Delay Intelligence — dependency-free, data-backed web experience.
   Explore startup: O(A+R+H) for 363 airports, 4,000 routes, 168 heatmap groups.
   Selected airport/route and compact precomputed MLlib V2 classification: O(1).
   No 21M-row flight-level dataset is loaded into the browser.
   The MLlib V2 model runs in Databricks; this site looks up its verified exports. */
(() => {
'use strict';
const D = window.FDI_DATA;
const airportNames = window.FDI_AIRPORT_NAMES || {};
const airportPlace = code => airportNames[code] || code; // Display only: never used for ML inference.
const E = window.FDI_EXTRA; // Only Explore Data loads the larger airport/route export.
// Indexed once at startup: O(A + R + H) preprocessing, O(1) airport/route lookups.
const airportSummary = new Map((E?.airports || []).map(a=>[a.code,a]));
const routeSummary = new Map((E?.routes || []).map(r=>[`${r.origin}|${r.dest}`,r]));
const routesByOrigin=new Map();
for(const r of (E?.routes||[])){if(!routesByOrigin.has(r.origin))routesByOrigin.set(r.origin,[]);routesByOrigin.get(r.origin).push(r);}
for(const list of routesByOrigin.values())list.sort((a,b)=>b.eligible-a.eligible);
// Exact 168 day-of-week × departure-hour groups, indexed in O(H).
const heatmapSummary = new Map((E?.heatmap || []).map(r=>[`${r.day}|${r.hour}`,r]));
if (!D) throw Error('Research summaries not loaded.');
const page = document.body.dataset.page || 'index';
const $ = (id) => document.getElementById(id);
const safe = (s) => String(s ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const number = (n) => Number(n).toLocaleString('en-US');
const percent = (n, places=1) => (Number(n)*100).toFixed(places)+'%';
const delayRate = (numer,denom) => denom ? (100*numer/denom).toFixed(2)+'%' : '—';
const I = (name,cls='')=>`<svg class="icon ${cls}" aria-hidden="true"><use href="#i-${name}"></use></svg>`;
const link = (url,txt,cls='link-arrow')=>`<a class="${cls}" href="${url}">${txt} ${I('arrow')}</a>`;
const sourceUrl = D.meta.sourceUrl;
const external=(url,text)=>`<a href="${url}" rel="noopener noreferrer" target="_blank">${safe(text)} ${I('external','sm')}</a>`;
const nav = [{href:'index.html',label:'Home',key:'index'},{href:'explore.html',label:'Explore Data',key:'explore'},{href:'predict.html',label:'Predict Delay',key:'predict'},{href:'methodology.html',label:'Our Approach',key:'methodology'},{href:'models.html',label:'Models',key:'models'},{href:'japan.html',label:'US vs Japan',key:'japan'}];
function icons(){return `<svg xmlns="http://www.w3.org/2000/svg" class="visually-hidden" width="0" height="0" aria-hidden="true"><defs>
<symbol id="i-plane" viewBox="0 0 24 24"><path d="M22 2 9.4 14.6M22 2l-6 18-4.3-7.7L4 8l18-6Z"/></symbol>
<symbol id="i-airplane" viewBox="0 0 24 24"><path d="M18 2 8 10l-5-.4-2 2 5.5 3.3L4 19l2.2 2 5-4 3.2 5.2 2-2-.7-5.6L23 7c.8-1 .7-3-.3-3.8S19 1.3 18 2Z"/></symbol>
<symbol id="i-arrow" viewBox="0 0 24 24"><path d="M5 12h14m-6-6 6 6-6 6"/></symbol>
<symbol id="i-external" viewBox="0 0 24 24"><path d="M13 5h6v6m0-6-9 9"/><path d="M19 13v6H5V5h6"/></symbol>
<symbol id="i-database" viewBox="0 0 24 24"><ellipse cx="12" cy="5" rx="9" ry="3"/><path d="M3 5v14c0 1.7 4 3 9 3s9-1.3 9-3V5M3 12c0 1.7 4 3 9 3s9-1.3 9-3"/></symbol>
<symbol id="i-chart" viewBox="0 0 24 24"><path d="M3 20V10m6 10V5m6 15v-9m6 9V2"/></symbol>
<symbol id="i-clock" viewBox="0 0 24 24"><circle cx="12" cy="12" r="9"/><path d="M12 6v7l5 3"/></symbol>
<symbol id="i-brain" viewBox="0 0 24 24"><path d="M12 21V3m0 2C9 1 4 4 5 7c-4 1-4 7 0 8-1 4 3 7 7 4m0-14c3-4 8-1 7 2 4 1 4 7 0 8 1 4-3 7-7 4"/></symbol>
<symbol id="i-target" viewBox="0 0 24 24"><circle cx="12" cy="12" r="10"/><circle cx="12" cy="12" r="6"/><circle cx="12" cy="12" r="2"/></symbol>
<symbol id="i-route" viewBox="0 0 24 24"><circle cx="4" cy="19" r="2"/><circle cx="20" cy="5" r="2"/><path d="M6 19h8a5 5 0 0 0 0-10H9a4 4 0 0 1 0-8h9"/></symbol>
<symbol id="i-globe" viewBox="0 0 24 24"><circle cx="12" cy="12" r="10"/><path d="M2 12h20M12 2c6 7 6 13 0 20M12 2c-6 7-6 13 0 20"/></symbol>
<symbol id="i-chevron" viewBox="0 0 24 24"><path d="m6 9 6 6 6-6"/></symbol>
<symbol id="i-menu" viewBox="0 0 24 24"><path d="M4 6h16M4 12h16M4 18h16"/></symbol>
<symbol id="i-close" viewBox="0 0 24 24"><path d="M5 5l14 14M19 5 5 19"/></symbol>
<symbol id="i-info" viewBox="0 0 24 24"><circle cx="12" cy="12" r="10"/><path d="M12 11v6m0-10h.01"/></symbol>
<symbol id="i-check" viewBox="0 0 24 24"><circle cx="12" cy="12" r="10"/><path d="m7 12 3 3 7-7"/></symbol>
<symbol id="i-shield" viewBox="0 0 24 24"><path d="M12 2 21 6v6c0 6-4 9-9 10-5-1-9-4-9-10V6z"/><path d="m8 12 3 3 5-5"/></symbol>
<symbol id="i-sliders" viewBox="0 0 24 24"><path d="M3 5h18M3 12h18M3 19h18"/><circle cx="8" cy="5" r="2" fill="#092943"/><circle cx="16" cy="12" r="2" fill="#092943"/><circle cx="10" cy="19" r="2" fill="#092943"/></symbol>
<symbol id="i-radar" viewBox="0 0 24 24"><circle cx="12" cy="12" r="10"/><circle cx="12" cy="12" r="6"/><path d="M12 12 19 5"/><circle cx="12" cy="12" r="1.5"/></symbol>
<symbol id="i-map" viewBox="0 0 24 24"><path d="m3 6 6-3 6 3 6-3v15l-6 3-6-3-6 3zM9 3v15m6-12v15"/></symbol>
<symbol id="i-light" viewBox="0 0 24 24"><path d="M9 18h6m-5 3h4M9 14c-5-4-4-10 0-12a8 8 0 0 1 6 0c4 2 5 8 0 12l-1 3h-4z"/></symbol>
<symbol id="i-layers" viewBox="0 0 24 24"><path d="m12 2 10 6-10 6L2 8zM2 12l10 6 10-6M2 16l10 6 10-6"/></symbol>
<symbol id="i-book" viewBox="0 0 24 24"><path d="M12 5c-3-2-6-2-10-1v16c4-1 7-1 10 1 3-2 6-2 10-1V4c-4-1-7-1-10 1zM12 5v16"/></symbol>
<symbol id="i-train" viewBox="0 0 24 24"><rect x="5" y="2" width="14" height="17" rx="4"/><path d="M5 11h14M8 22l2-3m6 0 2 3M8 7h2m4 0h2"/></symbol>
<symbol id="i-spark" viewBox="0 0 24 24"><path d="m12 1 2 8 8 3-8 3-2 8-3-8-8-3 8-3z"/></symbol>
<symbol id="i-calendar" viewBox="0 0 24 24"><rect x="3" y="5" width="18" height="16" rx="2"/><path d="M7 2v6m10-6v6M3 10h18"/></symbol>
</defs></svg>`;}
function header(){return `<header class="site-header"><nav class="shell nav-wrap" aria-label="Main navigation"><a class="brand" href="index.html" aria-label="Flight Delay Intelligence home"><span class="brand-mark">${I('airplane','lg')}</span><span><span class="brand-title">Flight Delay Intelligence</span><span class="brand-sub">Aviation analytics · Research</span></span></a><div class="nav-links">${nav.map(n=>`<a href="${n.href}" class="${page===n.key?'active':''}" ${page===n.key?'aria-current="page"':''}>${n.label}</a>`).join('')}</div><div class="nav-right"><span class="nav-pill">HISTORICAL DATA · 2023–26</span><button id="menu-btn" class="mobile-menu-button" type="button" aria-controls="mobile-menu" aria-expanded="false" aria-label="Open menu">${I('menu')}</button></div></nav><div id="mobile-menu" class="mobile-panel" aria-label="Mobile navigation">${nav.map(n=>`<a href="${n.href}" class="${page===n.key?'active':''}" ${page===n.key?'aria-current="page"':''}>${n.label}</a>`).join('')}</div></header>`;}
function footer(){return `<footer class="site-footer"><div class="shell"><div class="footer-grid"><div><a href="index.html" class="brand"><span class="brand-mark">${I('airplane','lg')}</span><span><span class="brand-title">Flight Delay Intelligence</span><span class="brand-sub">Decode the skies</span></span></a><p>Turning US aviation data into meaningful insights through exploratory analytics, machine learning, and distributed computing.</p><span class="tag">CSE 587 · University at Buffalo</span></div><div><h4>Discover</h4>${nav.slice(0,3).map(n=>`<a href="${n.href}">${n.label}</a>`).join('')}</div><div><h4>Research</h4>${nav.slice(3).map(n=>`<a href="${n.href}">${n.label}</a>`).join('')}<a href="${sourceUrl}" target="_blank" rel="noopener noreferrer">BTS source data ↗</a></div><div><h4>The team</h4><p>Aashima Kathuria<br>Chinmay Jambhale<br>Kiana Williams</p><p>University at Buffalo<br>Data Intensive Computing</p></div></div><div class="footer-end"><span>© 2026 Flight Delay Intelligence · Academic research showcase</span><span>Historical data only · No live flight status · Research estimates are not travel guarantees</span></div></div></footer>`;}
const badge=(txt,cls='')=>`<span class="tag ${cls}">${txt}</span>`;
function pageHero(title,overline,desc){return `<section class="page-hero"><div class="shell"><div class="breadcrumb"><a href="index.html">Home</a> ${I('arrow','sm')} <span>${safe(title.replace(/<[^>]*>/g,''))}</span></div><span class="eyebrow">${overline}</span><h1>${title}</h1><p>${desc}</p></div></section>`;}
function statCard(ico,value,label,note='',count=false){return `<div class="stat-card"><span class="stat-ico">${I(ico)}</span><div><div class="stat-value mono" ${count?'data-count="'+safe(value)+'"':''}>${value}</div><div class="stat-label">${label}</div>${note?`<div class="stat-note">${note}</div>`:''}</div></div>`;}
function note(txt,warning=false){return `<div class="note ${warning?'warn':''}">${I('info')}<div>${txt}</div></div>`;}
function kpi(label,value,info=''){return `<div class="kpi"><div class="kpi-value mono">${value}</div><div class="kpi-label">${label}</div>${info?`<div class="kpi-info">${info}</div>`:''}</div>`;}
function lineChart(rows,height=240){
 const w=620,h=height,plot={x:42,y:20,w:560,h:h-58},max=40;
 const loc=r=>({x:plot.x+(r.hour/23)*plot.w,y:plot.y+plot.h*(1-r.rate/max)});
 const pts=rows.map(loc),path=pts.map((pt,i)=>`${i?'L':'M'} ${pt.x.toFixed(2)} ${pt.y.toFixed(2)}`).join(' ');
 const area=`${path} L ${plot.x+plot.w} ${plot.y+plot.h} L ${plot.x} ${plot.y+plot.h} Z`;
 return `<svg viewBox="0 0 ${w} ${h}" class="chart-svg" role="img" aria-label="Line chart of actual departure delays by departure hour. Lowest rates near 5 and 6 AM; increases toward evening."><defs><linearGradient id="lineFill" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="#2ddff0" stop-opacity=".4"/><stop offset="100%" stop-color="#2ddff0" stop-opacity=".01"/></linearGradient></defs>${[0,10,20,30,40].map(v=>`<line class="chart-grid" x1="${plot.x}" x2="${plot.x+plot.w}" y1="${plot.y+plot.h*(1-v/max)}" y2="${plot.y+plot.h*(1-v/max)}"/><text class="chart-axis" x="${plot.x-11}" y="${plot.y+plot.h*(1-v/max)+4}" text-anchor="end">${v}%</text>`).join('')}<path d="${area}" class="chart-area"/><path d="${path}" class="chart-trend"/>${pts.map((pt,i)=>`<circle class="chart-dot" cx="${pt.x}" cy="${pt.y}" r="${i%2?3.1:3.8}" tabindex="0"><title>${rows[i].hour}:00 — ${rows[i].rate.toFixed(2)}% of ${number(rows[i].eligible)} flights (${number(rows[i].delayed)} delayed departures)</title></circle>`).join('')}${[0,5,10,15,20,23].map(v=>`<text class="chart-axis" x="${plot.x+v/23*plot.w}" y="${h-11}" text-anchor="middle">${v.toString().padStart(2,'0')}:00</text>`).join('')}</svg>`;
}
function flightVolumeChart(rows){
 const data=[...rows].sort((a,b)=>a.hour-b.hour),peak=Math.max(...data.map(r=>r.eligible));
 const w=690,h=290,pad=12,plotH=230,plotY=13,baseY=plotY+plotH,step=(w-pad*2)/24;
 return `<svg class="chart-svg volume-chart" viewBox="0 0 ${w} ${h}" role="img" aria-label="Verified number of eligible departures for each of 24 scheduled departure hours">
  ${[0,.5,1].map(f=>`<line class="chart-grid" x1="${pad}" x2="${w-pad}" y1="${baseY-f*plotH}" y2="${baseY-f*plotH}"/><text class="chart-axis" x="${pad}" y="${baseY-f*plotH-5}">${f===1?'Peak '+number(peak):f===0?'0':number(Math.round(peak/2))}</text>`).join('')}
  ${data.map((r,i)=>{const barH=(r.eligible/peak)*plotH;return `<rect class="volume-bar" tabindex="0" x="${pad+i*step+4}" width="${step-8}" y="${baseY-barH}" height="${barH}" rx="3"><title>${String(r.hour).padStart(2,'0')}:00 — ${number(r.eligible)} eligible departures, ${number(r.delayed)} delayed departures (${r.rate.toFixed(2)}%)</title></rect>`}).join('')}
  ${[0,4,8,12,16,20,23].map(i=>`<text class="chart-axis" text-anchor="middle" x="${pad+(i+.5)*step}" y="${h-21}">${String(i).padStart(2,'0')}:00</text>`).join('')}
 </svg>`;
}
function barChart(rows,selected='',limit=7,sort='rate',button=false){
 const sorted=[...rows].sort((a,b)=>sort==='volume'?b.eligible-a.eligible:b.rate-a.rate).slice(0,limit);
 const max=sort==='volume'?Math.max(...sorted.map(r=>r.eligible)):40;
 return `<div class="bar-list">${sorted.map(r=>{
 let n=sort==='volume'?r.eligible:r.rate; let pct=(n/max*100).toFixed(2);
 let label=`${r.name}: ${r.rate.toFixed(2)}% departure delayed, ${number(r.delayed)} / ${number(r.eligible)} eligible flights`;
 return `<${button?'button':'div'} ${button?'type="button" data-airline="'+r.code+'"':''} class="bar-row ${button?'bar-row-button':''} ${selected===r.code?'selected':''}" title="${label}" ${button?'aria-label="Focus '+r.name+'"':''}><span class="bar-name">${safe(r.name)}</span><span class="bar-track"><span class="bar-fill" style="display:block;width:${pct}%"></span></span><span class="bar-percent mono">${sort==='volume'?number(r.eligible):r.rate.toFixed(1)+'%'}</span></${button?'button':'div'}>`;}).join('')}</div>`;
}
function chartPanel(title,description,content,footer=''){return `<section class="panel panel-pad"><div class="panel-toolbar"><div><h3 class="panel-title">${title}</h3><p class="panel-sub">${description}</p></div>${I('chart','lg')}</div><div class="chart-shell">${content}</div>${footer?`<p class="fineprint mt-12 mb-0">${footer}</p>`:''}</section>`;}
function home(){
 const homeHour=chartPanel('The day makes a difference','Departure delay rate by hour · 15+ minutes',lineChart(D.hours,232),'Actual Phase 3 Gold departure-hour summary · 24 hours.');
 const homeAir=chartPanel('Airline delay comparison','Share of eligible departures delayed 15+ minutes',barChart(D.airlines,'',7),'Seven of 15 carriers; all reported rates from the Gold airline summary.');
 return `<main id="main"><section class="hero"><div class="hero-route"></div><img class="hero-photo" src="assets/img/aircraft-hero.webp" width="765" height="515" alt="Commercial passenger aircraft ascending against a dusky blue sky" fetchpriority="high"><div class="shell hero-shell"><div class="hero-copy"><span class="eyebrow">Flight Delay Intelligence · 2023–2026</span><h1>Decode the Skies.<span>Understand the Delays.</span></h1><p>Explore over 21 million US flight records, uncover patterns behind flight delays, and discover how machine learning helps assess delay risk.</p><div class="hero-actions"><a class="btn btn-primary" href="explore.html">${I('chart')} Explore Flight Data ${I('arrow')}</a><a class="btn btn-outline" href="methodology.html">${I('book')} Discover Our Research ${I('arrow')}</a></div><div class="hero-meta">${I('shield')} <span>Research-powered analytics · US Bureau of Transportation Statistics</span></div></div></div></section>
 <div class="shell stats-overlap"><div class="stats-grid">${statCard('database','21M+','Original flight records','July 2023–June 2026',true)}${statCard('layers','18.7M','Gold modeling records','Prepared with Spark',true)}${statCard('brain','3','Spark MLlib models','Two classifiers + K-Means',true)}${statCard('target','70.4%','Random Forest recall','27.7% precision on test data',true)}</div></div>
 <section class="shell section"><div class="section-head"><div><span class="eyebrow">01 · Historical insights</span><h2>See the patterns behind<br>every delay.</h2><p>From early departures to congested evening schedules, explore insights grounded in our actual Gold Layer summaries.</p></div><a class="btn btn-quiet" href="explore.html">Open Analytics Dashboard ${I('arrow')}</a></div><div class="grid-2">${homeHour}${homeAir}</div><div class="note mt-18">${I('info')}<div><strong>Different measures, clearly labeled.</strong> These two charts show <strong>departure delays</strong> from Gold summaries. Our machine learning target is <strong>arrival delays</strong>. Rates refer to flights with a valid respective delay indicator.</div></div></section>
 <section class="shell section"><div class="panel panel-pad split-cta"><div><span class="eyebrow">02 · Predictive intelligence</span><h2 style="font-size:clamp(30px,4vw,45px);margin:13px 0">Your flight.<br><span class="cyan">Your route. Your risk.</span></h2><p>Explore the expanded flight details form or use the proven route-and-date Spark MLlib predictor.</p><p class="fineprint">The offline V2 classifications remain available. Six-input Random Forest inference requires the verified Phase 3 model export.</p><a class="btn btn-primary mt-18" href="predict.html">Explore the Predictor ${I('arrow')}</a></div><div class="panel" style="padding:20px;background:linear-gradient(140deg,rgba(19,80,115,.78),rgba(9,39,65,.8))"><div class="panel-toolbar"><strong class="panel-title">Flight Risk Assessment</strong>${badge('MLLIB V2 · OFFLINE','green')}</div><div class="route-visual"><div class="airport-code"><span>ORIGIN</span><strong>BUF</strong><span>Buffalo</span></div>${I('airplane','lg')}<div class="airport-code"><span>DESTINATION</span><strong>JFK</strong><span>New York</span></div></div><div class="divider"></div><div class="flex-center" style="justify-content:space-between;font-size:12px;color:#c9e3ee"><span>Risk model</span><strong>V2 · route and date</strong></div><div class="flex-center mt-12" style="justify-content:space-between;font-size:12px;color:#c9e3ee"><span>Significant delay definition</span><strong>≥ 15 min arrival</strong></div></div></div></section>
 <section class="shell section"><div class="section-head"><div><span class="eyebrow">03 · Behind the research</span><h2>Three phases. One mission.</h2><p>Follow our investigation from millions of raw flight records to distributed machine learning at scale.</p></div><a href="methodology.html" class="link-arrow">Explore our approach ${I('arrow')}</a></div><div id="home-phases" class="flight-path"></div><div id="home-phase-detail" class="panel phase-detail" aria-live="polite"></div></section>
 <section class="shell section"><div class="section-head"><div><span class="eyebrow">04 · What we learned</span><h2>Research that connects the dots.</h2><p>Our analyses reveal where delay risk accumulates, why model evaluation requires care, and what operational research might teach us.</p></div></div><div class="grid-3">${[['clock','Time matters','Departure delays generally increase through the day, with much lower rates near early morning.'],['target','The tradeoff is real','Tuned Random Forest recall reached 70.4% in testing, with 27.7% precision.'],['globe','Think beyond borders','Japan offers research questions about punctuality, scheduling, and high-speed rail alternatives.']].map(x=>`<div class="panel preview-card">${I(x[0],'lg')}<h3>${x[1]}</h3><p>${x[2]}</p></div>`).join('')}</div></section>
 <section class="shell section section-end"><div class="section-head"><div><span class="eyebrow">05 · Global perspectives</span><h2>Beyond borders.<br>Better questions.</h2><p>Compare our US flight research with external evidence about Japan's aviation and transportation system, without treating different datasets as equivalent.</p></div></div><div class="country-hero"><div class="country-card"><span class="country-illustration">${I('airplane','xl')}</span><span class="country-flag">UNITED STATES · OUR BTS ANALYSIS</span><h2>Explore the patterns.</h2><p>Historical flight-level research across airlines, airports, schedules, and delays.</p></div><div class="country-card jp"><span class="country-illustration">${I('train','xl')}</span><span class="country-flag">JAPAN · EXTERNAL RESEARCH</span><h2>Explore the possibilities.</h2><p>Published punctuality studies and the role of efficient rail connections.</p></div></div><div class="flex-center mt-18" style="justify-content:space-between;flex-wrap:wrap">${badge('Research comparison · Not a controlled experiment')}<a href="japan.html" class="link-arrow">Explore US vs Japan ${I('arrow')}</a></div></section></main>`;
}
const homePhases=[{id:1,name:'Explore',title:'Explore & understand',sub:'Pandas · data cleaning · EDA',metric:'21,076,403',label:'source records',desc:'We cleaned and explored years of BTS flight data, discovering differences across airlines, airports, and times of day.'},{id:2,name:'Predict',title:'Learn & predict',sub:'Scikit-learn · XGBoost · SHAP',metric:'0.687',label:'XGBoost ROC AUC',desc:'We benchmarked traditional machine learning models on roughly 300,000 flight records and examined cost and explainability tradeoffs.'},{id:3,name:'Scale',title:'Scale & engineer',sub:'Databricks · Delta Lake · Spark',metric:'18,729,374',label:'Gold records',desc:'We built Bronze, Silver, and Gold datasets and evaluated Spark MLlib models for distributed flight delay research.'}];
function initHomePhases(){
 const list=$('home-phases'),detail=$('home-phase-detail');if(!list)return;
 const set=(id)=>{list.innerHTML=homePhases.map((p,i)=>`${i?`<div class="flight-line">${I('arrow')}</div>`:''}<button type="button" class="phase-tab ${p.id===id?'active':''}" data-phase="${p.id}" aria-pressed="${p.id===id}"><span class="phase-num">PHASE 0${p.id}</span><div class="phase-title">${p.name}</div><div class="phase-sub">${p.sub}</div></button>`).join('');const p=homePhases[id-1];detail.innerHTML=`<div><span class="panel-kicker">PHASE 0${p.id} IN FOCUS</span><h3>${p.title}</h3><p>${p.desc}</p></div><div class="phase-metric"><b class="mono">${p.metric}</b><span>${p.label}</span></div>`;list.querySelectorAll('[data-phase]').forEach(el=>el.addEventListener('click',()=>set(Number(el.dataset.phase))));};set(1);
}
function setupCounters(){
 if(!('IntersectionObserver' in window)||matchMedia('(prefers-reduced-motion: reduce)').matches)return;
 const els=document.querySelectorAll('[data-count]');const ob=new IntersectionObserver((ents)=>ents.forEach(ent=>{if(!ent.isIntersecting)return;ob.unobserve(ent.target);const el=ent.target,target=el.dataset.count;
 const found=target.match(/^(\d+(?:\.\d+)?)(.*)$/);if(!found)return;const end=Number(found[1]),suffix=found[2];const start=performance.now(),duration=950;
 const tick=(now)=>{const t=Math.min(1,(now-start)/duration),v=1-Math.pow(1-t,3);el.textContent=(Number.isInteger(end)?Math.round(end*v).toString():(end*v).toFixed(1))+suffix;if(t<1)requestAnimationFrame(tick);else el.textContent=target;};requestAnimationFrame(tick);
 }),{threshold:.65});els.forEach(e=>ob.observe(e));
}
const airports=[
 {code:'SEA',city:'Seattle, WA',lat:47.4502,lon:-122.3088},
 {code:'SFO',city:'San Francisco, CA',lat:37.6213,lon:-122.3790},
 {code:'LAX',city:'Los Angeles, CA',lat:33.9416,lon:-118.4085},
 {code:'DEN',city:'Denver, CO',lat:39.8561,lon:-104.6737},
 {code:'DFW',city:'Dallas–Fort Worth, TX',lat:32.8998,lon:-97.0403},
 {code:'ORD',city:'Chicago, IL',lat:41.9742,lon:-87.9073},
 {code:'ATL',city:'Atlanta, GA',lat:33.6407,lon:-84.4277},
 {code:'MIA',city:'Miami, FL',lat:25.7954,lon:-80.2906},
 {code:'BUF',city:'Buffalo, NY',lat:42.9405,lon:-78.7322},
 {code:'JFK',city:'New York, NY',lat:40.6413,lon:-73.7781},
 {code:'BOS',city:'Boston, MA',lat:42.3656,lon:-71.0052},
 {code:'CLT',city:'Charlotte, NC',lat:35.2144,lon:-80.9431}
];
// Offline fallback: 12 coordinates verified in the previous release. Extra airport
// coordinates are loaded from the public-domain CC0 airport directory only when online.
// No coordinates are guessed from city names or fabricated for unsupported locations.
const airportLocations=new Map(airports.map(a=>[a.code,a]));
for(const [code,pos] of Object.entries(window.FDI_AIRPORT_COORDS||{})){
 if(!airportSummary.has(code)||airportLocations.has(code))continue;
 if(Number.isFinite(pos[0])&&Number.isFinite(pos[1]))airportLocations.set(code,{code,city:airportPlace(code),lat:pos[0],lon:pos[1]});
}
const projectPoint=(a)=>({x:24+(a.lon+126)/60*930,y:28+(50.5-a.lat)/27*424});
function mapPoint(a){
 const {lat,lon}=a;
 if(lat>=23&&lat<=50.5&&lon>=-126&&lon<=-66)return {...projectPoint(a),area:'CONUS'};
 if(lat>=50&&lat<=72&&lon>=-180&&lon<=-129)return {x:70+(lon+180)/51*175,y:382+(72-lat)/22*64,area:'AK'};
 if(lat>=18&&lat<=24&&lon>=-162&&lon<=-153)return {x:284+(lon+162)/9*95,y:397+(24-lat)/6*44,area:'HI'};
 if(lat>=17&&lat<=19.5&&lon>=-68.5&&lon<=-64)return {x:813+(lon+68.5)/4.5*78,y:414+(19.5-lat)/2.5*37,area:'PR/VI'};
 if(lat>=12&&lat<=16&&lon>=140&&lon<=147)return {x:688+(lon-140)/7*92,y:413+(16-lat)/4*36,area:'PACIFIC'};
 if(lat>=-17&&lat<=-12&&lon>=-173&&lon<=-167)return {x:688+(lon+173)/6*92,y:413+(-12-lat)/5*36,area:'PACIFIC'};
 return null;
}
function airportSvg(selected='ATL',route=null){
 const known=[...airportLocations.values()].filter(a=>airportSummary.has(a.code));
 const locs=known.map(a=>({...a,pt:mapPoint(a)})).filter(a=>a.pt);
 const withCoords=locs.length;
 const displayLabels=new Set(['SEA','SFO','LAX','DEN','DFW','ORD','ATL','MIA','BUF','JFK','BOS','CLT',selected]);
 const nodes=locs.map(a=>{
  const {x,y}=a.pt,active=selected===a.code,metric=airportSummary.get(a.code);
  const tooltip=`${a.code} · ${airportPlace(a.code)} · ${number(metric.departuresEligible)} eligible departures · ${delayRate(metric.departuresDelayed,metric.departuresEligible)} delayed`;
  return `<g class="airport-button ${active?'airport-selected':''}" role="button" tabindex="${active||displayLabels.has(a.code)?0:-1}" data-pick-airport="${a.code}" aria-label="Select ${safe(tooltip)}"><circle class="${active?'map-dot-active':'map-dot'}" cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${active?7:withCoords>50?2.9:4.7}"/>${displayLabels.has(a.code)?`<text class="map-airport-code ${withCoords>50?'map-label-compact':''}" x="${(x+8).toFixed(1)}" y="${(y-9).toFixed(1)}">${a.code}</text>`:''}<title>${safe(tooltip)}</title></g>`;
 }).join('');
 let path='';
 if(route){const from=airportLocations.get(route[0]),to=airportLocations.get(route[1]);
  if(from&&to&&from!==to){const a=mapPoint(from),b=mapPoint(to);
    if(a&&b){const dy=Math.min(90,Math.abs(b.x-a.x)*.14+26);
     path=`<path d="M${a.x.toFixed(1)} ${a.y.toFixed(1)} Q${((a.x+b.x)/2).toFixed(1)} ${((a.y+b.y)/2-dy).toFixed(1)} ${b.x.toFixed(1)} ${b.y.toFixed(1)}" stroke="#7df1f0" stroke-width="2.8" fill="none" stroke-dasharray="8 5" opacity=".9"><title>Visual connection only, not a flight track</title></path>`;}
  }
 }
 const zoom=explorer.mapZoom||1;
 const insetAreas=new Set(locs.map(a=>a.pt.area));
 const insetDefs=[['AK',47,360,208,107,'ALASKA · INSET',57,379],['HI',269,375,133,92,'HAWAII',281,391],['PR/VI',797,391,112,76,'PR / USVI',807,407],['PACIFIC',672,391,113,76,'PACIFIC',681,407]];
 const insetHtml=insetDefs.filter(d=>insetAreas.has(d[0])).map(d=>`<rect x="${d[1]}" y="${d[2]}" width="${d[3]}" height="${d[4]}" rx="10"/><text x="${d[6]}" y="${d[7]}">${d[5]}</text>`).join('');
 return `<div class="map-stage map-stage-v7"><div class="map-actions" aria-label="Map zoom controls"><button type="button" data-map-zoom="in" aria-label="Zoom in">+</button><button type="button" data-map-zoom="out" aria-label="Zoom out">−</button><button type="button" data-map-zoom="reset" aria-label="Reset map zoom">Reset</button></div><div class="map-viewport"><div class="map-canvas" style="--map-zoom:${zoom}"><svg class="us-map" viewBox="0 0 980 500" role="img" aria-label="Historical geographic US airport map with ${withCoords} reference positions. Insets use separate map scales."><image href="assets/img/us-contiguous-geographic.svg" width="980" height="500"/><g class="map-insets">${insetHtml}</g>${path}${nodes}</svg></div></div><span class="map-legend">${withCoords} airport locations · ${airportSummary.size} searchable airports · Insets not to scale · Not live tracking</span><div class="map-tooltip" id="map-tooltip" role="status" aria-live="polite" hidden></div></div>`;
}
// Lightweight online enhancement. The small public CC0 directory covers airports
// with scheduled services. No location is accepted if its code is absent from the
// project's own 363-airport Silver summary. Offline functionality is unchanged.
async function enrichAirportCoordinates(){
 if(!('fetch' in window)||airportLocations.size>=airportSummary.size)return;
 try{
  let data;
  // Either public CC0 mirror may be used; the site never sends flight inputs.
  for(const url of ['https://airportmiles.com/downloads/airports.json','https://raw.githubusercontent.com/tine-current/airport-codes/main/data/airports.json']){
   try{const response=await fetch(url,{mode:'cors',cache:'force-cache',signal:AbortSignal.timeout(9000)});
    if(response.ok){const candidate=await response.json();if(Array.isArray(candidate.airports)){data=candidate;break;}}
   }catch(_){/* Try the other public-data mirror. */}
  }
  if(!data)return;
  for(const r of data.airports){
   const code=r.iata,lat=Number(r.latitude),lon=Number(r.longitude);
   if(!airportSummary.has(code)||!['US','PR','GU','VI','AS','MP'].includes(r.country)||!Number.isFinite(lat)||!Number.isFinite(lon))continue;
   if(!airportLocations.has(code))airportLocations.set(code,{code,city:airportPlace(code),lat,lon});
  }
  if(document.getElementById('airport-map'))renderAirport();
 }catch(_){/* Keep fast, truthful 12-location offline fallback. */}
}
let explorer={airline:'all',sort:'rate',selectedAirport:'ATL',airportRankSort:'volume',mapMode:'airport',routeFrom:'BUF',routeTo:'JFK',advanced:false,mapZoom:1};
function explore(){return `<main id="main">${pageHero('Explore flight delay patterns.','Historical aviation analytics','Explore real Gold Layer summaries of departure delays across airlines and scheduled departure hours. Dive deeper into the research, without simulated data.')}
<div class="shell page-content page-stack"><section class="panel filter-panel" aria-label="Dashboard filters"><div class="panel-toolbar"><div><h2 class="panel-title">${I('sliders')} &nbsp;Explore historical flights</h2><p class="panel-sub">Available summaries cover July 2023 through June 2026.</p></div>${badge('VERIFIED BTS DATA')}</div><div class="filter-grid"><div class="field"><label for="year-filter">Year</label><select id="year-filter" class="control" disabled title="Year-specific summaries have not been exported"><option>All years (2023–26)</option></select><small>Needs year-level export</small></div><div class="field"><label for="airline-filter">Airline</label><select class="control" id="airline-filter"><option value="all">All 15 airlines</option>${[...D.airlines].sort((a,b)=>a.name.localeCompare(b.name)).map(a=>`<option value="${a.code}">${safe(a.name)} (${a.code})</option>`).join('')}</select><small>Filters the airline summary</small></div><div class="field"><label for="origin-filter">Origin airport</label><select id="origin-filter" class="control" disabled title="Airport-level data is available below; combined airline/hour filters need a joint export"><option>All airports</option></select><small>See airport explorer below; combined chart filters need additional exports</small></div><div class="field"><label for="day-filter">Day type</label><select id="day-filter" class="control" disabled title="Weekday and weekend aggregates have not been exported"><option>All days</option></select><small>Needs day-type export</small></div></div><div class="filter-footer"><button type="button" class="text-button" id="advanced-toggle" aria-expanded="false">${I('sliders','sm')} Advanced filters ${I('chevron','sm')}</button><button type="button" class="text-button" id="reset-filters">Reset selection ${I('arrow','sm')}</button></div><div class="advanced-fields hidden" id="advanced-fields"><div class="filter-grid"><div class="field"><label>Month</label><select class="control" disabled><option>All months · export required</option></select></div><div class="field"><label>Destination</label><select class="control" disabled><option>All destinations · export required</option></select></div><div class="field"><label>Distance</label><select class="control" disabled><option>All distances · export required</option></select></div><div class="field"><label>Season</label><select class="control" disabled><option>All seasons · export required</option></select></div></div><p class="fineprint mb-0">To avoid inaccurate combined filters, controls are disabled until multidimensional aggregates can be exported from Databricks. The airline filter below is genuine.</p></div></section>
<div id="explore-kpis" class="kpi-row"></div>
<div class="analytics-split"><div class="analytics-stack"><section class="panel panel-pad"><div class="panel-toolbar"><div><h2 class="panel-title">Departure delays by hour</h2><p class="panel-sub">Share of departures delayed by 15+ minutes</p></div>${badge('ALL CARRIERS')}</div>${lineChart(D.hours,305)}<p class="fineprint mb-0">24 scheduled departure hours · ${number(18779894)} eligible departures. All airlines pooled; the airline picker does not change this chart.</p></section><section class="panel panel-pad hourly-volume-panel"><div class="panel-toolbar"><div><h2 class="panel-title">Flight volume by departure hour</h2><p class="panel-sub">Actual number of eligible departures · Gold summary</p></div>${badge('24 HOURS')}</div>${flightVolumeChart(D.hours)}<p class="fineprint mb-0">More departures do not automatically imply a higher delay percentage. Hover or focus on each bar to inspect verified counts.</p></section></div><section class="panel panel-pad analytics-airline-panel"><div class="panel-toolbar"><div><h2 class="panel-title">Airline performance</h2><p class="panel-sub">Compare rate of delayed departures with total operations</p></div><label class="visually-hidden" for="sort-airlines">Sort airlines</label><select class="sort-select" id="sort-airlines"><option value="rate">Delay Rate (%) — Highest to Lowest</option><option value="volume">Total Flights — Highest to Lowest</option></select></div><div class="metric-definition"><strong>Delay rate:</strong> percentage of eligible departures at least 15 minutes late. <strong>Total flights:</strong> eligible departures recorded for the airline, not delayed flights.</div><div id="explore-airline-bars"></div><div class="divider"></div><div id="selected-airline-note" class="fineprint"></div></section></div>
${note('<strong>Definitions matter.</strong> The hourly and airline charts use Gold <code>DEP_DEL15</code> summaries, while airport, route and heatmap metrics use separately exported Silver aggregates. The Phase 3 predictive models use <code>ARR_DEL15</code> arrival-delay classification. Counts exclude cancelled flights or missing relevant indicators.')}
<section class="panel panel-pad"><div class="panel-toolbar"><div><span class="panel-kicker">Airport & route explorer</span><h2 class="panel-title" style="font-size:24px;margin-top:6px">Discover the US flight network</h2><p class="panel-sub">Explore verified airport delay rates and 4,000 exported high-volume routes.</p></div>${I('map','lg')}</div><div class="tab-row" role="tablist" aria-label="Airport explorer view" style="max-width:360px;margin-bottom:19px"><button type="button" class="tab active" data-map-tab="airport" role="tab" aria-selected="true">Airports</button><button type="button" class="tab" data-map-tab="route" role="tab" aria-selected="false">Routes</button></div><div class="map-layout"><div class="map-column"><div id="airport-map"></div><div id="map-bottom" class="panel panel-pad map-route-insights"></div></div><div class="panel" style="padding:19px" id="airport-side"></div></div><p class="fineprint mt-18 mb-0">The map always works offline with its 12 built-in reference points. When online, it supplements them with positions from a public-domain airport directory (scheduled airports only); unsupported or unlocated airports remain searchable. Alaska, Hawaii and territories appear in separately scaled insets when location data exists. Routes are illustrative links, not flown tracks or live flight status.</p></section>
<section class="panel panel-pad"><div class="panel-toolbar"><div><h2 class="panel-title">Weekly delay patterns</h2><p class="panel-sub">Day of week × 4 departure periods · verified counts</p></div>${E?.heatmap?badge('VERIFIED AGGREGATES','green'):badge('AWAITING DATA EXPORT','amber')}</div><div id="weekly-heatmap"></div></section>
<section class="panel panel-pad"><div class="grid-2" style="align-items:center"><div><span class="eyebrow">One finding, many implications</span><h2 style="font-size:30px;margin:12px 0">Early departures tend to perform better.</h2><p>Our saved hourly summary records a departure-delay rate of ${D.hours.find(x=>x.hour===5).rate.toFixed(2)}% at 05:00, compared with ${D.hours.find(x=>x.hour===20).rate.toFixed(2)}% at 20:00. These are descriptive historical patterns, not causal explanations.</p><a class="link-arrow" href="methodology.html">Explore our methodology ${I('arrow')}</a></div><div class="note">${I('chart')}<div><strong>For deeper analysis:</strong> The Databricks export script included with this website can produce the additional airport, route, and temporal aggregations required for future dashboard filtering.</div></div></div></section>
</div></main>`;}
function renderExploreDynamic(){
 const selected=explorer.airline==='all'?null:D.airlines.find(a=>a.code===explorer.airline);
 const eligible=selected?selected.eligible:D.airlines.reduce((s,r)=>s+r.eligible,0);
 const delayed=selected?selected.delayed:D.airlines.reduce((s,r)=>s+r.delayed,0);
 $('explore-kpis').innerHTML=kpi('Eligible departures',number(eligible),selected?selected.name:'All 15 airlines')+kpi('Delayed departures',number(delayed),'Departure delay ≥ 15 min')+kpi('Departure delay rate',delayRate(delayed,eligible),'Valid departure indicators')+kpi('Airlines represented',selected?'1':'15',selected?'Selected carrier':'Gold airline summary');
 $('explore-airline-bars').innerHTML=barChart(D.airlines,selected?.code||'',15,explorer.sort,true);
 $('selected-airline-note').innerHTML=selected?`<strong>${safe(selected.name)} (${selected.code})</strong>: ${number(selected.delayed)} delayed departures out of ${number(selected.eligible)} eligible departures (${selected.rate.toFixed(2)}%). Hourly chart remains all-carrier data.`:`Click an airline to focus its historical departure-delay summary. ${number(eligible)} eligible departures are represented by all 15 carriers.`;
 $('explore-airline-bars').querySelectorAll('[data-airline]').forEach(b=>b.addEventListener('click',()=>{explorer.airline=b.dataset.airline;const sel=$('airline-filter');sel.value=explorer.airline;renderExploreDynamic()}));
}
function renderMapRoutes(){
 const el=$('map-bottom');if(!el)return;
 const code=explorer.mapMode==='route'?explorer.routeFrom:explorer.selectedAirport;
 const outgoing=(routesByOrigin.get(code)||[]).slice(0,5);
 const info=airportSummary.get(code);
 el.innerHTML=`<div class="panel-toolbar"><div><span class="panel-kicker">VERIFIED ROUTE RESEARCH</span><h3 class="panel-title" style="font-size:19px;margin-top:7px">Frequent departures from ${safe(code)}</h3><p class="panel-sub">Up to five busiest exported nonstop airport pairs</p></div>${I('route','lg')}</div>
 <div class="map-outbound-list">${outgoing.length?outgoing.map((r,i)=>`<button type="button" class="outbound-row" data-outbound="${safe(r.dest)}" aria-label="Inspect route ${safe(r.origin)} to ${safe(r.dest)}"><span class="outbound-rank">${i+1}</span><span class="outbound-main"><strong>${safe(r.origin)} ${I('arrow','sm')} ${safe(r.dest)}</strong><small>${safe(airportPlace(r.dest))} · ${number(r.eligible)} flights</small></span><span class="outbound-rate">${delayRate(r.delayed,r.eligible)}</span></button>`).join(''):'<p class="fineprint">No route from this airport appears in our limited 4,000-route export. That does not mean nonstop service never existed.</p>'}</div><p class="fineprint mt-12 mb-0">Rates are historical 15-minute <strong>departure</strong> delay shares; the export is truncated to 4,000 high-volume routes.</p>`;
 el.querySelectorAll('[data-outbound]').forEach(btn=>btn.addEventListener('click',()=>{
  explorer.mapMode='route';explorer.routeFrom=code;explorer.routeTo=btn.dataset.outbound;
  document.querySelectorAll('[data-map-tab]').forEach(b=>{const on=b.dataset.mapTab==='route';b.classList.toggle('active',on);b.setAttribute('aria-selected',String(on));});
  renderAirport();
 }));
}
function renderAirport({centerMap=false}={}){
 const map=$('airport-map'),side=$('airport-side');if(!map)return;
 const oldViewport=map.querySelector('.map-viewport');
 // Store the center as a fraction of the scrollable range, on both axes.
 const position=(offset,range)=>range>0?offset/range:.5;
 const x=oldViewport&&!centerMap?position(oldViewport.scrollLeft,oldViewport.scrollWidth-oldViewport.clientWidth):.5;
 const y=oldViewport&&!centerMap?position(oldViewport.scrollTop,oldViewport.scrollHeight-oldViewport.clientHeight):.5;
 const route=explorer.mapMode==='route'?[explorer.routeFrom,explorer.routeTo]:null;
 map.innerHTML=airportSvg(explorer.selectedAirport,route);
 const viewport=map.querySelector('.map-viewport');
 const a=airportLocations.get(explorer.selectedAirport);
 const airportMetrics=airportSummary.get(explorer.selectedAirport);
 const airportsForSelect=[...airportSummary.values()].sort((a,b)=>a.code.localeCompare(b.code));
 const airportOptions=airportsForSelect.map(r=>`<option value="${safe(r.code)}">${safe(r.code)} · ${safe(airportPlace(r.code))}</option>`).join('');
 if(explorer.mapMode==='airport'){
   const ranked=[...airportSummary.values()].filter(v=>v.departuresEligible>=10000).sort((x,y)=>
     explorer.airportRankSort==='volume' ? y.departuresEligible-x.departuresEligible :
     y.departuresDelayed/y.departuresEligible-x.departuresDelayed/x.departuresEligible
   ).slice(0,12);
   side.innerHTML=`<div class="panel-kicker">Verified historical origin-airport statistics</div>
    <h3 style="font-size:25px;margin:10px 0 2px">${safe(explorer.selectedAirport)} <span class="cyan">${I('map','sm')}</span></h3>
    <p class="panel-sub" style="margin-bottom:15px">${safe(airportPlace(explorer.selectedAirport))}${a?'':' · Location not yet in available map reference'}</p>
    <div class="field" style="margin:12px 0 15px"><label for="airport-picker">Choose from all ${number(airportSummary.size)} airports</label><select class="control" id="airport-picker">${airportOptions}</select></div>
    <div class="panel-list">
    <div class="line-item"><span>Eligible origin departures</span><b>${airportMetrics?number(airportMetrics.departuresEligible):'Not available'}</b></div>
    <div class="line-item"><span>Delayed departures (≥15 min)</span><b>${airportMetrics?number(airportMetrics.departuresDelayed):'Not available'}</b></div>
    <div class="line-item"><span>Departure delay rate</span><b>${airportMetrics?delayRate(airportMetrics.departuresDelayed,airportMetrics.departuresEligible):'Not available'}</b></div>
    <div class="line-item"><span>Arrival-delay rate for flights from this origin</span><b>${airportMetrics?delayRate(airportMetrics.arrivalsDelayed,airportMetrics.arrivalsEligible):'Not available'}</b></div></div>
    <div class="divider"></div>
    <div class="field"><label for="airport-rank-sort">Airport rankings (minimum 10,000 eligible departures)</label>
    <select id="airport-rank-sort" class="sort-select" style="max-width:100%;width:100%"><option value="volume" ${explorer.airportRankSort==='volume'?'selected':''}>Highest flight volume</option><option value="rate" ${explorer.airportRankSort==='rate'?'selected':''}>Highest departure-delay rate</option></select></div>
    <div style="max-height:250px;overflow-y:auto;display:grid;gap:7px;margin-top:13px">${ranked.map(r=>`<button type="button" class="airport-item ${r.code===explorer.selectedAirport?'active':''}" data-choose-airport="${safe(r.code)}"><span><strong>${safe(r.code)}</strong> <span class="airport-city">${safe(airportPlace(r.code))} · ${number(r.departuresEligible)} flights</span></span><strong>${delayRate(r.departuresDelayed,r.departuresEligible)}</strong></button>`).join('')}</div>
    <p class="fineprint mt-12 mb-0">Ranking is descriptive and limited to airports with ≥10,000 eligible origin departures. It does not adjust for route mix or operational conditions.</p>`;
   side.querySelector('#airport-picker').value=explorer.selectedAirport;
   side.querySelector('#airport-picker').addEventListener('change',e=>{explorer.selectedAirport=e.target.value;renderAirport()});
   side.querySelector('#airport-rank-sort').addEventListener('change',e=>{explorer.airportRankSort=e.target.value;renderAirport()});
 } else {
   const r=routeSummary.get(`${explorer.routeFrom}|${explorer.routeTo}`);
   const metricLine=explorer.routeFrom===explorer.routeTo
     ? 'Choose two different airports to inspect a route.'
     : r ? `Verified Silver summary: <strong>${number(r.eligible)}</strong> eligible departures, <strong>${number(r.delayed)}</strong> delayed departures (≥15 minutes), and <strong>${delayRate(r.delayed,r.eligible)}</strong> departure delay rate.`
         : 'This route is not in the 4,000 highest-volume exported routes. No rate is shown; absence from the export does not mean there were zero flights.';
   side.innerHTML=`<div class="panel-kicker">Historical route explorer</div><h3 style="font-size:21px;margin:10px 0 5px">${safe(explorer.routeFrom)} ${I('arrow','sm')} ${safe(explorer.routeTo)}</h3><p class="panel-sub" style="margin-bottom:15px">${safe(airportPlace(explorer.routeFrom))} → ${safe(airportPlace(explorer.routeTo))}</p>
   <div class="field mt-12"><label for="route-from">Origin airport</label><select id="route-from" class="control">${airportOptions}</select></div>
   <div class="field mt-12"><label for="route-to">Destination airport</label><select id="route-to" class="control">${airportOptions}</select></div>
   <div class="divider"></div>${badge(r?'VERIFIED ROUTE DATA':'LIMITED EXPORT',r?'green':'amber')}
   <p class="fineprint mt-12 mb-0">${metricLine}</p><p class="fineprint mt-12 mb-0">Route records measure 15-minute <strong>departure</strong> delays. A route link is drawn only when both airports have mapped reference coordinates. Arcs are schematic connections, not flown tracks or live flights.</p>`;
   side.querySelector('#route-from').value=explorer.routeFrom;
   side.querySelector('#route-to').value=explorer.routeTo;
   side.querySelector('#route-from').addEventListener('change',e=>{explorer.routeFrom=e.target.value;renderAirport()});
   side.querySelector('#route-to').addEventListener('change',e=>{explorer.routeTo=e.target.value;renderAirport()});
 }
 map.querySelectorAll('[data-pick-airport]').forEach(el=>{
  const handler=()=>{explorer.selectedAirport=el.dataset.pickAirport;if(explorer.mapMode==='route')explorer.routeFrom=el.dataset.pickAirport;renderAirport()};
  el.addEventListener('click',handler);el.addEventListener('keydown',e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();handler()}});
 });
 side.querySelectorAll('[data-choose-airport]').forEach(el=>el.addEventListener('click',()=>{explorer.selectedAirport=el.dataset.chooseAirport;renderAirport()}));
 renderMapRoutes();
 map.querySelectorAll('[data-map-zoom]').forEach(btn=>btn.addEventListener('click',()=>{
  const direction=btn.dataset.mapZoom;explorer.mapZoom=direction==='reset'?1:Math.max(1,Math.min(2.2,Math.round((explorer.mapZoom+(direction==='in'?.25:-.25))*100)/100));renderAirport({centerMap:direction==='reset'});
 }));
 // Restore after the sidebar and route cards have completed layout.
 // A new or reset map opens centered; selection does not change the viewport.
 viewport.scrollLeft=(viewport.scrollWidth-viewport.clientWidth)*x;
 viewport.scrollTop=(viewport.scrollHeight-viewport.clientHeight)*y;
 const tooltip=map.querySelector('#map-tooltip');
 map.querySelectorAll('[data-pick-airport]').forEach(el=>{
  const title=el.querySelector('title')?.textContent||'';
  el.addEventListener('pointerenter',e=>{tooltip.textContent=title;tooltip.hidden=false});
  el.addEventListener('pointermove',e=>{const b=map.getBoundingClientRect();tooltip.style.left=`${Math.max(8,Math.min(e.clientX-b.left+14,b.width-260))}px`;tooltip.style.top=`${Math.max(50,e.clientY-b.top-45)}px`});
  el.addEventListener('pointerleave',()=>tooltip.hidden=true);
  el.addEventListener('focus',()=>{tooltip.textContent=title;tooltip.hidden=false;tooltip.style.left='14px';tooltip.style.top='52px'});
  el.addEventListener('blur',()=>tooltip.hidden=true);
 });
}

function renderHeatmap(){
 const holder=$('weekly-heatmap');if(!holder)return;
 if(heatmapSummary.size!==168){holder.innerHTML='<p class="fineprint">Weekly flight summaries are not available.</p>';return;}
 const weekdays=['Mon','Tue','Wed','Thu','Fri','Sat','Sun'];
 const periods=[{name:'Early morning',start:0,end:5,label:'12:00 AM–5:59 AM'}, {name:'Morning',start:6,end:11,label:'6:00 AM–11:59 AM'}, {name:'Afternoon',start:12,end:17,label:'12:00 PM–5:59 PM'}, {name:'Evening',start:18,end:23,label:'6:00 PM–11:59 PM'}];
 const grouped=[];for(const p of periods){for(let day=1;day<=7;day++){
  let eligible=0,delayed=0;for(let hour=p.start;hour<=p.end;hour++){const r=heatmapSummary.get(`${day}|${hour}`);if(r){eligible+=r.eligible;delayed+=r.delayed;}}
  grouped.push({day,period:p.name,time:p.label,eligible,delayed,rate:eligible?delayed/eligible:0});
 }}
 const valid=grouped.filter(r=>r.eligible);const low=Math.min(...valid.map(r=>r.rate)),high=Math.max(...valid.map(r=>r.rate));
 const delta=Math.max(.001,high-low);
 const grid=periods.map(p=>`<div class="period-row"><div class="period-label"><strong>${p.name}</strong><span>${p.label}</span></div>${weekdays.map((w,index)=>{
  const r=grouped.find(g=>g.period===p.name&&g.day===index+1);
  if(!r.eligible)return '<div class="period-cell no-data">—</div>';
  const intensity=(r.rate-low)/delta,alpha=(.22+intensity*.72).toFixed(2);
  const tip=`${w} · ${p.name} (${p.label}): ${delayRate(r.delayed,r.eligible)} delayed; ${number(r.delayed)} of ${number(r.eligible)} eligible departures`;
  return `<div role="img" tabindex="0" class="period-cell" title="${tip}" aria-label="${tip}" style="--period-alpha:${alpha}"><strong>${(r.rate*100).toFixed(1)}%</strong></div>`;
 }).join('')}</div>`).join('');
 const highCell=valid.reduce((a,b)=>a.rate>=b.rate?a:b),lowCell=valid.reduce((a,b)=>a.rate<=b.rate?a:b);
 const pTotals=periods.map(p=>{const rows=grouped.filter(r=>r.period===p.name);const n=rows.reduce((sum,r)=>sum+r.eligible,0);return {name:p.name,n}}),busiest=pTotals.reduce((a,b)=>a.n>=b.n?a:b);
 const cellInfo=(x)=>`${weekdays[x.day-1]} · ${x.period}`;
 holder.innerHTML=`<div class="period-heatmap-wrap"><div class="period-heatmap" aria-label="Verified 28-cell weekly departure-delay heatmap"><div class="period-header"><span>Departure period</span>${weekdays.map(w=>`<strong>${w}</strong>`).join('')}</div>${grid}</div><div class="period-heatmap-foot"><span>Lower delay share</span><div class="heatmap-gradient"></div><span>Higher delay share</span><strong>${percent(low)} – ${percent(high)}</strong></div><p class="fineprint">Each cell combines six hours by summing eligible and delayed departures first. Percentages are weighted by flight counts, not averages of six hourly rates. Hover or keyboard-focus for underlying counts. All carriers and years pooled.</p></div><div class="heatmap-insights"><div class="heatmap-insight"><span>Highest delay share</span><strong>${cellInfo(highCell)}</strong><em>${percent(highCell.rate)} · ${number(highCell.eligible)} departures</em></div><div class="heatmap-insight"><span>Lowest delay share</span><strong>${cellInfo(lowCell)}</strong><em>${percent(lowCell.rate)} · ${number(lowCell.eligible)} departures</em></div><div class="heatmap-insight"><span>Busiest departure period</span><strong>${busiest.name}</strong><em>${number(busiest.n)} eligible departures</em></div></div>`;
}

function initExplore(){
 $('airline-filter').addEventListener('change',e=>{explorer.airline=e.target.value;renderExploreDynamic()});
 $('sort-airlines').addEventListener('change',e=>{explorer.sort=e.target.value;renderExploreDynamic()});
 $('advanced-toggle').addEventListener('click',()=>{explorer.advanced=!explorer.advanced;$('advanced-fields').classList.toggle('hidden',!explorer.advanced);$('advanced-toggle').setAttribute('aria-expanded',String(explorer.advanced))});
 $('reset-filters').addEventListener('click',()=>{explorer.airline='all';explorer.sort='rate';$('airline-filter').value='all';$('sort-airlines').value='rate';renderExploreDynamic()});
 document.querySelectorAll('[data-map-tab]').forEach(t=>t.addEventListener('click',()=>{explorer.mapMode=t.dataset.mapTab;document.querySelectorAll('[data-map-tab]').forEach(b=>{b.classList.toggle('active',b===t);b.setAttribute('aria-selected',String(b===t))});renderAirport()}));
 renderExploreDynamic();renderAirport();renderHeatmap();enrichAirportCoordinates();
}
// Only verified route examples are offered; these counts describe historical departures,
// not model-training support or any ML prediction. The negative candidates must be
// independently checked against all Silver records before claiming no nonstop service.
const positiveRouteExamples=[['JFK','LAX'],['LAX','SFO'],['ORD','LGA'],['DEN','PHX'],['ATL','MCO'],['DFW','LAX'],['SEA','SFO'],['BOS','JFK'],['BUF','JFK'],['MIA','JFK']];
const missingExportExamples=[['JFK','LGA'],['EWR','LGA'],['BUF','HNL']];
// Five actual flight rows preserved in phase3-mllib.ipynb, cell 2 output.
const notebookFlights=[
 ['FAT','SLC','OO','2025-09-08','17:15','19:54'],
 ['TVC','DTW','OO','2025-09-08','18:40','19:50'],
 ['LAX','AUS','OO','2025-09-08','18:52','23:55'],
 ['COS','IAH','OO','2025-09-08','07:40','11:08'],
 ['ORD','LNK','OO','2025-09-08','12:45','14:38']
];
function predict(){
 const rf=window.FDI_ADVANCED?.readyModel();
 const flightExamples=rf?rf.examples.map(r=>[r.origin,r.destination,r.airline,r.date,r.departure,r.arrival]):notebookFlights;
 const carrierNames=Object.fromEntries(D.airlines.map(x=>[x.code,x.name]));
 const carrierCodes=rf?Object.keys(rf.categories.OP_UNIQUE_CARRIER):Object.keys(carrierNames);
 const airlineOptions=carrierCodes.sort().map(code=>`<option value="${safe(code)}">${safe(code)} · ${safe(carrierNames[code]||code)}</option>`).join('');
 const flightChips=flightExamples.map((r,i)=>`<button type="button" class="route-chip flight-example" data-flight-example="${i}"><span>${safe(r[0])} ${I('arrow','sm')} ${safe(r[1])}</span><small>${safe(carrierNames[r[2]]||r[2])} · ${safe(r[3])}</small><small>${safe(r[4])} → ${safe(r[5])} (local)</small></button>`).join('');
 // All training-supported airports are selectable. The small map-only list is not sufficient:
 // route examples such as ORD→LGA, DEN→PHX and ATL→MCO need these airports.
 const allCodes=new Set([...(window.FDI_ROUTE_DATE_V2?.airportCodes||airports.map(a=>a.code)),...positiveRouteExamples.flat(),...missingExportExamples.flat(),...flightExamples.flatMap(r=>r.slice(0,2)),...Object.keys(rf?.categories.ORIGIN||{}),...Object.keys(rf?.categories.DEST||{})]);
 const options=[...allCodes].sort().map(code=>`<option value="${safe(code)}">${safe(code)} · ${safe(airportPlace(code))}</option>`).join('');
 const chips=(pairs,kind)=>pairs.map(([from,to])=>`<button class="route-chip" type="button" data-example-origin="${from}" data-example-dest="${to}">${from} ${I('arrow','sm')} ${to}</button>`).join('');
 return `<main id="main">${pageHero('Your flight. Your schedule. <span class="cyan">Your risk.</span>','Spark MLlib · Flight delay research','Enter scheduled flight details for advanced assessment, or use the existing offline route-and-date model. Neither mode provides live flight status.')}
 <div class="shell page-content page-stack">
 <div class="note" id="advanced-service-note">${I(rf?'check':'info')}<div>${rf?'<strong>Phase 3 Random Forest connected.</strong> The exported fitted model runs locally in the browser.':'<strong>Advanced model not connected yet.</strong> The six-input form is ready. Its genuine Random Forest export must be supplied from Databricks before an advanced prediction can be calculated. Use the separate route-and-date button for existing V2 results.'}</div></div>
 <div class="note" id="predict-service-note">${I('check')}<div><strong>Real MLlib V2 outputs are available offline.</strong> The model already classified these route/date patterns in Databricks. The separate V2 button uses only the origin, destination, month and weekday.</div></div>
 <div class="predict-layout">
  <section class="panel predict-card"><div class="predict-head"><h2>${I('airplane')} &nbsp;Flight details</h2>${badge('6 INPUTS')}</div>
    <form id="flight-form" novalidate><div class="predict-route"><span>FROM<b id="preview-from">—</b><small id="preview-from-name">Choose origin</small></span>${I('airplane','lg')}<span style="text-align:right">TO<b id="preview-to">—</b><small id="preview-to-name">Choose destination</small></span></div>
      <div class="flight-form-grid"><div class="field"><label for="f-from">Origin airport *</label><select class="control" id="f-from" required><option value="">Choose origin</option>${options}</select></div>
      <div class="field"><label for="f-to">Destination airport *</label><select class="control" id="f-to" required><option value="">Choose destination</option>${options}</select></div>
      <div class="field"><label for="f-airline">Operating airline *</label><select class="control" id="f-airline" required><option value="">Choose airline</option>${airlineOptions}</select></div>
      <div class="field"><label for="f-date">Scheduled flight date *</label><input class="control" type="date" id="f-date" required></div>
      <div class="field"><label for="f-dep">Scheduled departure *</label><input class="control" type="time" id="f-dep" step="60" required><small>Origin airport local time</small></div>
      <div class="field"><label for="f-arr">Scheduled arrival *</label><input class="control" type="time" id="f-arr" step="60" required><small>Destination airport local time</small></div></div>
      <div class="predict-actions"><button class="btn btn-primary" id="advanced-predict" type="submit">${I('radar')} Predict arrival delay risk ${I('arrow')}</button><p class="fineprint mb-0">${rf?'Advanced mode uses all six inputs plus historical distance.':'Advanced inference requires the original fitted Random Forest export. No advanced result will be invented.'} Local clock times are used independently; overnight flights are allowed.</p><button class="btn btn-outline" id="v2-predict" type="submit">Use route-and-date prediction (V2)</button><p class="fineprint mb-0">V2 ignores airline, departure and arrival times. Its outputs are unchanged.</p></div>
    </form>
  </section>
  <section class="panel predict-card"><div class="predict-head"><h2>${I('radar')} &nbsp;Flight delay risk assessment</h2>${badge('SPARK MLLIB')}</div>
    <div id="flight-response" class="empty-result" role="status" aria-live="polite">${I('radar')}<h3>Choose your flight</h3><p>Enter all six fields for advanced analysis, or use the separate V2 route-and-date prediction.</p></div>
    <div class="divider"></div><h3 class="panel-title">How to interpret the result</h3><p class="panel-sub">Arrival delay of 15 minutes or more</p>
    <div class="panel-list mt-18"><div class="line-item"><span>Advanced inputs</span><b>Airports · Airline · Date · Times</b></div><div class="line-item"><span>ML task</span><b>Arrival-delay classification</b></div><div class="line-item"><span>Phase 3 Random Forest</span><b>${rf?"Verified export ready":"Export required"}</b></div><div class="line-item"><span>Route-date ML model</span><b id="route-model-status">Precomputed V2 available</b></div></div>
    <p class="fineprint mt-18 mb-0">The original Phase 3 model's 70.4% recall / 27.7% precision must <strong>not</strong> be attributed to this new route-and-date model. V2 was independently tested on later flights: precision 25.7%, recall 74.5%, ROC AUC 0.591. Many delay alerts are false positives.</p><a href="models.html" class="link-arrow mt-18">View the original Phase 2 / Phase 3 evaluations ${I('arrow')}</a>
  </section></div>
 <section class="panel panel-pad" aria-labelledby="example-flights-title"><div class="section-head" style="margin:0 0 15px"><div><span class="eyebrow">REAL HISTORICAL FLIGHTS</span><h2 id="example-flights-title" style="font-size:29px">Try a flight from our historical data.</h2><p>Click a flight to populate all six fields, including the original historical date and both local scheduled times. ${rf?'Examples are exported from the Random Forest training data.':'These five records are actual rows displayed in the Phase 3 MLlib notebook, not fabricated schedules. Advanced model support is not yet verified.'}</p></div></div><div class="route-chip-grid flight-example-grid">${flightChips}</div></section>
 <section class="panel panel-pad" aria-labelledby="example-routes-title"><div class="section-head" style="margin:0 0 15px"><div><span class="eyebrow">REAL HISTORICAL ROUTES</span><h2 id="example-routes-title" style="font-size:29px">Try a route with the V2 model.</h2><p>Click to prefill the airports; flight-specific fields are cleared because the route export has no airline or schedule times. The ten routes below each appear in our 4,000-route historical departure export. All ten routes also have confirmed support in the V2 training data.</p></div></div>
  <div class="route-chip-grid">${chips(positiveRouteExamples,'positive')}</div><div class="divider"></div><h3 class="panel-title">Examples unsupported by the V2 model</h3><p class="fineprint">These three pairs are <strong>not supported by the trained V2 model</strong>. The search will display an unavailable result; this does not prove that nonstop service never existed.</p><div class="route-chip-grid route-chip-grid-alt">${chips(missingExportExamples,'candidate')}</div>
 </section>
 <section class="panel panel-pad"><span class="eyebrow">WHY THE FLIGHT DATE HELPS</span><h2 style="font-size:27px;margin:10px 0 18px">Two different model feature sets.</h2><div class="grid-3">
 ${[['route','Route airports','Origin and destination encode geographic and airport-level historical patterns.'],['calendar','Calendar patterns','The selected date contributes month and ISO weekday; year and day-of-month have no independent effect on the saved V2 output.'],['brain','Separate MLlib evaluation','This independent route/date V2 model used a chronological test: ROC AUC 0.591 and precision 25.7%.']].map(x=>`<article class="detail-card">${I(x[0],'lg')}<h3 style="font-size:17px;margin:14px 0 8px">${x[1]}</h3><p>${x[2]}</p></article>`).join('')}</div><div class="note mt-18">${I('info')}<div><strong>Important limitation:</strong> V2 classifies only a route and calendar pattern. The advanced model, when connected, considers scheduled flight details, but neither model knows live weather, flight number or aircraft rotation.</div></div></section>
 </div></main>`;
}
function initPredict(){
 const form=$('flight-form'),response=$('flight-response');if(!form)return;
 const exported=window.FDI_ROUTE_DATE_V2;
 const rf=window.FDI_ADVANCED?.readyModel();
 const flightExamples=rf?rf.examples.map(r=>[r.origin,r.destination,r.airline,r.date,r.departure,r.arrival]):notebookFlights;
 const ready=Boolean(exported?.routes && exported?.modelVersion==='route-date-logreg-v2' && exported?.predictionCount===550872);
 const update=()=>{const from=$('f-from').value,to=$('f-to').value;$('preview-from').textContent=from||'—';$('preview-to').textContent=to||'—';$('preview-from-name').textContent=from?airportPlace(from):'Choose origin';$('preview-to-name').textContent=to?airportPlace(to):'Choose destination';};
 function showError(title,detail){response.className='analysis-result';response.dataset.status='error';response.innerHTML=`<strong class="amber">${safe(title)}</strong><p>${safe(detail)}</p>`;}
 function reset(){response.className='empty-result';response.dataset.status='changed';response.innerHTML=`${I('radar')}<h3>Ready to search</h3><p>Enter flight details for advanced analysis, or use the V2 route-and-date button.</p>`;}
 ['f-from','f-to','f-date','f-airline','f-dep','f-arr'].forEach(id=>$(id).addEventListener('change',()=>{update();reset()}));
 const today=new Date();today.setDate(today.getDate()+7);
 $('f-date').value=`${today.getFullYear()}-${String(today.getMonth()+1).padStart(2,'0')}-${String(today.getDate()).padStart(2,'0')}`;
 document.querySelectorAll('[data-example-origin]').forEach(btn=>btn.addEventListener('click',()=>{
  $('f-from').value=btn.dataset.exampleOrigin;$('f-to').value=btn.dataset.exampleDest;['f-airline','f-dep','f-arr'].forEach(id=>$(id).value='');update();reset();$('f-from').focus();
 }));
 document.querySelectorAll('[data-flight-example]').forEach(btn=>btn.addEventListener('click',()=>{const r=flightExamples[Number(btn.dataset.flightExample)];['f-from','f-to','f-airline','f-date','f-dep','f-arr'].forEach((id,i)=>$(id).value=r[i]);update();reset();$('f-from').focus();}));
 if(!ready){$('route-model-status').textContent='Export unavailable';$('route-model-status').classList.add('amber');
   $('predict-service-note').innerHTML=`${I('info')}<div><strong>Classification data unavailable.</strong> The V2 export could not load. Check assets/js/route-date-v2.js; no prediction will be invented.</div>`;}
 form.addEventListener('submit',e=>{
  e.preventDefault();const a=$('f-from').value,b=$('f-to').value,date=$('f-date').value;
  if(e.submitter?.id!=='v2-predict'){
   const input={origin:a,destination:b,date,airline:$('f-airline').value,departure:$('f-dep').value,arrival:$('f-arr').value};
   if(Object.values(input).some(v=>!v)){showError('Complete all six fields.','Select two airports, an operating airline, date, departure and arrival times.');return;}
   if(a===b){showError('Choose two different airports.','Origin and destination must be different.');return;}
   if(!rf){showError('Advanced ML model not connected.','The saved Phase 3 Random Forest and fitted preprocessing are not included in this release. No six-input prediction is available. Use the V2 route-and-date button for a genuine separate result.');return;}
   try{
    const result=window.FDI_ADVANCED.predict(rf,input);
    response.dataset.status='advanced-predicted';response.className='analysis-result';
    response.innerHTML=`${badge('PHASE 3 RANDOM FOREST','green')}<h3 style="font-size:23px;margin:12px 0">${safe(a)} ${I('arrow','sm')} ${safe(b)}</h3><p>${safe(date)} · ${safe(input.airline)} · ${safe(input.departure)} → ${safe(input.arrival)} (local)</p><div class="risk-result ${result.delayed?'risk-elevated':'risk-lower'}"><span>${result.delayed?'Model classifies this pattern as DELAYED':'Model classifies this pattern as NOT DELAYED'}</span><small>Target: arrival delay ≥ 15 minutes.</small></div><div class="panel-list mt-18"><div class="line-item"><span>Uncalibrated model score</span><b>${result.score.toFixed(4)}</b></div><div class="line-item"><span>Classification threshold</span><b>${rf.threshold.toFixed(2)}</b></div><div class="line-item"><span>Historical distance estimate</span><b>${result.distance} mi</b></div><div class="line-item"><span>Training observations for carrier/route</span><b>${number(result.count)}</b></div></div><p class="fineprint mt-18">All six inputs are transformed into the original Phase 3 feature vector. Distance is the training-set modal distance for the carrier and route. The score is not a calibrated probability; this is not live flight status or a schedule validation.</p>`;
   }catch(err){showError('Advanced assessment unavailable.',err.message);}
   return;
  }
  if(!a||!b||!date){showError('Complete all three fields.','Select an origin, destination, and flight date.');return;}
  if(a===b){showError('Choose two different airports.','Origin and destination must be different.');return;}
  // ISO UTC avoids a local timezone conversion changing the chosen weekday.
  const d=new Date(`${date}T12:00:00Z`);
  if(!/^\d{4}-\d{2}-\d{2}$/.test(date)||Number.isNaN(d.getTime())||d.toISOString().slice(0,10)!==date){showError('Enter a valid flight date.','Choose a valid calendar date.');return;}
  if(!ready){showError('ML classification export unavailable.','The verified V2 classifications did not load. No result can be generated.');return;}
  const record=exported.routes[a+b];
  if(!record){showError('No supported historical route in the training data.',`The trained route-and-date model does not have enough historical training observations for ${a} → ${b}. No ML classification is available. This does not mean no nonstop flight exists in real life.`);return;}
  // Each route has an 84-bit classification mask, grouped by month and ISO weekday.
  // Bytes are LSB-first; each lookup is O(1) time and O(1) auxiliary memory.
  const month=d.getUTCMonth()+1;
  const weekday=d.getUTCDay()||7;
  const bit=(month-1)*7+(weekday-1);
  let mask;try{mask=atob(record[1]);}catch(_){showError('Invalid saved model data.','The verified classification record is unreadable.');return;}
  if(mask.length!==11){showError('Invalid saved model data.','The saved route classification length is invalid.');return;}
  const delayed=Boolean(mask.charCodeAt(bit>>3)&(1<<(bit&7)));
  const count=record[0];
  response.dataset.status='predicted';response.className='analysis-result';
  response.innerHTML=`${badge('REAL MLLIB V2 OUTPUT','green')}<h3 style="font-size:23px;margin:12px 0">${safe(a)} ${I('arrow','sm')} ${safe(b)}</h3><p>${safe(airportPlace(a))} → ${safe(airportPlace(b))}</p><p>${safe(date)} · Month ${month} · ${['Mon','Tue','Wed','Thu','Fri','Sat','Sun'][weekday-1]}</p><div class="risk-result ${delayed?'risk-elevated':'risk-lower'}"><span>${delayed?'Model classifies this pattern as DELAYED':'Model classifies this pattern as NOT DELAYED'}</span><small>${delayed?'Arrival delay of 15 minutes or more is the model’s flagged class.':'The model does not flag an arrival delay of 15 minutes or more.'}</small></div><div class="divider"></div><div class="panel-list"><div class="line-item"><span>Model</span><b>${safe(exported.modelVersion)}</b></div><div class="line-item"><span>Model threshold</span><b>${exported.threshold.toFixed(2)} (not a probability)</b></div><div class="line-item"><span>Historical training observations on route</span><b>${number(count)}</b></div><div class="line-item"><span>Test precision</span><b>25.7% (many false alerts)</b></div><div class="line-item"><span>Test ROC AUC</span><b>0.591</b></div></div><p class="fineprint mt-18">Airline and flight times were not used by this model. Genuine precomputed Spark MLlib V2 classification, generated in Databricks and selected by origin, destination, month and weekday. The trained model is <strong>experimental</strong> and has limited predictive performance. This is not the probability or verified status of a scheduled flight. Dates with the same month and weekday produce the same result for the same route; neither live conditions nor the year are model features.</p>`;
 });
}
// Native-resolution images were extracted from the original reports with no invented data.
const researchFigures={
 phase1:[
  {id:'phase1-delay-distribution',title:'Departure delay distribution',fig:'Phase 1 · Fig. 2',page:4,source:'phase1-report.pdf',desc:'The pronounced right tail demonstrates that a small number of flights experience extremely large departure delays.'},
  {id:'phase1-class-imbalance',title:'Delayed vs on-time flights',fig:'Phase 1 · Fig. 4',page:4,source:'phase1-report.pdf',desc:'The original sampled-data plot documents why a high overall classification accuracy can be misleading.'},
  {id:'phase1-hourly-delay',title:'Average delay by departure hour',fig:'Phase 1 · Fig. 7',page:5,source:'phase1-report.pdf',desc:'A plot of average delay minutes by time of day, distinct from the Gold departure-delay percentage shown elsewhere.'},
  {id:'phase1-airport-comparison',title:'Delay share across ten airports',fig:'Phase 1 · Fig. 10',page:5,source:'phase1-report.pdf',desc:'The original airport-level comparison establishes that delays differ across locations.'}
 ],
 phase2:[
  {id:'phase2-shap',title:'SHAP feature impact for XGBoost',fig:'Phase 2 · Fig. 10',page:6,source:'phase2-figures.pdf',desc:'The original beeswarm reveals the distribution and direction of feature contributions; importance is not proof of causation.'},
  {id:'phase2-clusters',title:'K-Means grouping: time and distance',fig:'Phase 2 · Fig. 2',page:2,source:'phase2-figures.pdf',desc:'The original scatter plot visualizes operational clusters using departure hour and distance; it does not classify delay outcomes.'}
 ],
 model:[
  {id:'phase2-roc',title:'Original multi-model ROC curves',fig:'Phase 2 · Fig. 7',page:5,source:'phase2-figures.pdf',desc:'These original curves summarize discrimination across the Phase 2 classification models under that experiment’s conditions.'},
  {id:'phase2-cost',title:'Cost versus classification threshold',fig:'Phase 2 · Fig. 11',page:7,source:'phase2-figures.pdf',desc:'A hypothetical optimization curve using assumed false-alarm and missed-delay costs, not measured airline savings.'},
  {id:'phase2-duration',title:'Actual versus predicted delay duration',fig:'Phase 2 · Fig. 1',page:2,source:'phase2-figures.pdf',desc:'The original regression diagnostic illustrates why exact delay-minute predictions were challenging, especially for extreme events.'}
 ]
};
function figureCard(f){
 const filename=`assets/img/research/${f.id}`;
 return `<figure class="research-figure"><button type="button" class="figure-open" data-figure-id="${f.id}" aria-label="Enlarge original research figure: ${safe(f.title)}"><img loading="lazy" decoding="async" src="${filename}-thumb.webp" alt="Original research chart: ${safe(f.title)}"><span class="figure-overlay">${I('external','sm')} Enlarge original</span></button><figcaption><span class="panel-kicker">${safe(f.fig)}</span><h4>${safe(f.title)}</h4><p>${safe(f.desc)}</p><a href="research/${f.source}#page=${f.page}" target="_blank" rel="noopener noreferrer">View source report, p. ${f.page} ${I('external','sm')}</a></figcaption></figure>`;
}
function evidenceGallery(figures,title,desc){return `<section class="research-evidence" aria-label="${safe(title)}"><div class="evidence-heading"><div><span class="eyebrow">FROM THE ORIGINAL REPORT</span><h3>${safe(title)}</h3><p>${safe(desc)}</p></div>${badge('ORIGINAL FIGURES','green')}</div><div class="evidence-grid">${figures.map(figureCard).join('')}</div></section>`;}
function notebookEvidence(){
 const proofs=[
   {title:'Bronze · Source parity',file:'phase3-bronze.ipynb',text:'Source rows: 19076201\nBronze rows: 19076201\nBronze columns: 33\nRow counts match: True\nSchemas match: True\nTable format: delta'},
   {title:'Silver · Cleansed table',file:'phase3-silver.ipynb',text:'Silver Delta Table Verification\nTable Name: workspace.default.dic_phase3_silver\nTotal Records: 19076194\nTotal Columns: 33\nSilver Delta table verification successful.'},
   {title:'Gold · Modeling dataset',file:'phase3-gold.ipynb',text:'Gold Dataset Verification\nTable Name: workspace.default.dic_phase3_gold_features\nTotal Records: 18729374\nTotal Columns: 12\nGold Delta table verification successful.'}
 ];
 return `<section class="research-evidence"><div class="evidence-heading"><div><span class="eyebrow">RECORDED DATABRICKS OUTPUT</span><h3>Notebook verification evidence</h3><p>These snippets are copied from saved cell outputs in the original executed notebooks, not fabricated screenshots.</p></div>${badge('VERIFIABLE OUTPUT','green')}</div><div class="notebook-grid">${proofs.map(p=>`<article class="notebook-proof"><div class="notebook-proof-head"><span class="notebook-indicator"></span><strong>${safe(p.title)}</strong></div><pre>${safe(p.text)}</pre><a href="research/notebooks/${p.file}" download>Get original .ipynb ${I('external','sm')}</a></article>`).join('')}</div><p class="fineprint">The notebook export confirms saved table values. The original run loaded Bronze and Silver independently from the working source table; the displayed Medallion sequence describes the target architecture. Spark MLlib evaluation is a separate modeling stage.</p></section>`;
}
function figureDialog(){return `<dialog class="figure-dialog" id="research-figure-dialog" aria-label="Original research figure viewer"><div class="figure-dialog-inner"><div class="figure-dialog-header"><div><span class="panel-kicker" id="figure-dialog-source"></span><h2 id="figure-dialog-title"></h2></div><button class="figure-close" type="button" id="figure-close" aria-label="Close figure">${I('close')}</button></div><div class="figure-dialog-body"><img id="figure-dialog-image" alt=""></div><p id="figure-dialog-desc" class="fineprint"></p><a id="figure-dialog-link" href="#" target="_blank" rel="noopener noreferrer">Open original source report ${I('external','sm')}</a></div></dialog>`;}
function initFigureDialog(){
 const dlg=document.getElementById('research-figure-dialog');if(!dlg)return;
 const all=Object.values(researchFigures).flat();const lookup=new Map(all.map(f=>[f.id,f]));
 document.addEventListener('click',event=>{
   const el=event.target.closest('[data-figure-id]');if(!el)return;
   const f=lookup.get(el.dataset.figureId);if(!f)return;
   $('figure-dialog-source').textContent=f.fig;$('figure-dialog-title').textContent=f.title;
   $('figure-dialog-desc').textContent=f.desc;
   $('figure-dialog-image').src=`assets/img/research/${f.id}.png`;
   $('figure-dialog-image').alt=`Original research figure: ${f.title}`;
   $('figure-dialog-link').href=`research/${f.source}#page=${f.page}`;
   dlg.showModal();
 });
 $('figure-close').addEventListener('click',()=>dlg.close());
 dlg.addEventListener('click',e=>{if(e.target===dlg)dlg.close()});
 dlg.addEventListener('close',()=>{$('figure-dialog-image').removeAttribute('src')});
}

const phaseContent=[
 {id:1,title:'Explore & understand',sub:'Data preparation and exploratory analysis',icon:'database',stat:'21,076,403',statlabel:'Original flight records',objective:'Understand when and where delays occur and prepare a trustworthy dataset for subsequent modeling.',work:'Using Python and Pandas, we processed multiple years of BTS data in approximately one-million-row chunks. We cleaned records, engineered time features, and analyzed airlines, airports, scheduled departure times, and delay distributions.',outcome:'Approximately 21% of the analyzed Phase 1 sample was delayed by at least 15 minutes. Our analysis also found higher delay rates later in the day.',tools:['Python','Pandas','Chunked CSV processing','Feature engineering'],visual:()=>`<div class=\"method-img evidence-intro\"><span class=\"panel-kicker\">WHY EXPLORATION MATTERED</span><p>Before modeling, we investigated skewed delay distributions, imbalance, departure timing and airport differences. The original report figures below document these findings.</p></div>`},
 {id:2,title:'Build & predict',sub:'Traditional ML, explanation and thresholds',icon:'brain',stat:'0.687',statlabel:'XGBoost ROC AUC',objective:'Explore the predictive power and limitations of pre-departure flight information.',work:'We evaluated classification, regression, and clustering on an approximately 300,000-flight sample using scikit-learn, Random Forest, XGBoost, and Ridge. We used SHAP to examine factors such as departure hour and season and considered a hypothetical cost-sensitive decision scenario.',outcome:'Phase 2 XGBoost achieved ROC AUC 0.687, precision 34.7%, recall 62.7%, and F1 0.447. A simulated cost threshold of about 0.43 was scenario-specific, not validated operational savings.',tools:['Scikit-learn','XGBoost','Random Forest','Ridge','SHAP','K-Means'],visual:()=>`<div class=\"method-img evidence-intro\"><span class=\"panel-kicker\">HOW WE EXPLAINED OUR MODELS</span><p>We interpreted feature contributions with SHAP and studied flight groupings with K-Means. Full classifier scores, ROC curves and threshold analysis remain in the dedicated <a href=\"models.html\">Models page</a>.</p></div>`},
 {id:3,title:'Scale & engineer',sub:'Databricks, Delta Lake and Spark MLlib',icon:'layers',stat:'18,729,374',statlabel:'Gold feature records',objective:'Build scalable data processing and distributed model evaluation workflows.',work:'We preserved source data in Bronze, cleaned records in Silver, prepared model features and aggregations in Gold, then trained and evaluated Logistic Regression, Random Forest, and K-Means with Spark MLlib.',outcome:'The tuned Spark Random Forest achieved 70.4% recall and 27.7% precision. Spark MLlib is the modeling stage after the three Medallion layers, not a fourth Medallion layer.',tools:['Databricks','PySpark','Delta Lake','Spark MLlib'],visual:()=>`<div class="method-img"><h3 style="font-size:16px;margin:0 0 15px">Verified saved Delta records</h3><div class="pipeline"><div class="pipe-step"><b>Bronze</b><span>${number(D.meta.bronzeRecords)} records</span></div><span class="pipe-arrow">${I('arrow')}</span><div class="pipe-step"><b>Silver</b><span>${number(D.meta.silverRecords)} records</span></div><span class="pipe-arrow">${I('arrow')}</span><div class="pipe-step"><b>Gold</b><span>${number(D.meta.goldRecords)} records</span></div></div><div style="text-align:center;color:var(--cyan);margin:10px 0">${I('arrow')}</div><div class="pipe-step" style="max-width:320px;margin:auto"><b>Spark MLlib</b><span>Logistic Regression · Random Forest · K-Means</span></div><p class="fineprint mt-18 mb-0">Architecture intent: Bronze → Silver → Gold. In the original verified notebook run, Bronze and Silver both read the imported source table independently; Gold read Silver. This diagram illustrates the conceptual Medallion progression, not a claim that Silver was run from Bronze.</p></div>`}
];
function comparisonBars(models,k1,k2,scale=1){return `<div class="cmp-chart">${models.map(m=>`<div class="cmp-entry"><span>${safe(m.name)}</span><div class="cmp-lines"><div class="cmp-line" style="width:${Math.max(.15,m[k1]/scale*100)}%" title="${k1}: ${percent(m[k1])}"></div><div class="cmp-line secondary" style="width:${Math.max(.15,m[k2]/scale*100)}%" title="${k2}: ${percent(m[k2])}"></div></div></div>`).join('')}</div><div class="chart-legend mt-12"><span><i class="legend-key"></i>${k1==='auc'?'ROC AUC':'Precision'}</span><span><i class="legend-key secondary"></i>${k2==='f1'?'F1 score':'Recall'}</span></div>`;}
function methodology(){return `<main id="main">${pageHero('From data to <span class="cyan">intelligence.</span>','Research methodology','Explore original report charts, recorded Databricks notebook outputs, and the methods behind every research phase.')}
<div class="shell page-content page-stack"><div class="note">${I('info')}<div>Our three phases form one connected research story. Open each phase to explore its methods, verified results, and supporting visualizations.</div></div><div class="flex-center" style="justify-content:space-between;flex-wrap:wrap"><div class="panel-kicker">THREE PHASES · ONE RESEARCH OBJECTIVE</div><div class="flex-center">${['01 · Explore','02 · Predict','03 · Scale'].map((x,i)=>`<button class="text-button" data-jump="${i+1}" type="button">${x}</button>`).join('')}</div></div><div id="method-timeline" class="timelines"></div>
<section class="panel panel-pad"><span class="eyebrow">What ties it together</span><h2 style="font-size:29px;margin:13px 0">From understanding patterns to assessing risk.</h2><p class="prose-max">The project combines exploratory analysis, traditional machine learning, and distributed computing. These phases were not a controlled experiment comparing identical models and data conditions. Each phase was designed around different practical constraints and goals.</p><div class="grid-3 mt-18">${[['21M+','Original source records'],['18.7M','Prepared Gold records'],['3','Spark MLlib models']].map(x=>kpi(x[1],x[0])).join('')}</div></section>
<section class="panel panel-pad"><div class="grid-2" style="align-items:center"><div><h2 style="font-size:30px">Continue into the Model Lab.</h2><p>View classification comparisons, the precision-recall tradeoff, clustering, explainability, and decision thresholds.</p></div><div style="display:flex;justify-content:center"><a href="models.html" class="btn btn-primary">Explore Model Performance ${I('arrow')}</a></div></div></section></div></main>`;}
function renderMethod(active){
 const el=$('method-timeline');if(!el)return;
 el.innerHTML=phaseContent.map(p=>`<section class="timeline-entry"><div class="timeline-index">${p.id}</div><div class="panel timeline-card"><button class="timeline-toggle" type="button" aria-controls="phase-body-${p.id}" aria-expanded="${active===p.id}" data-toggle-phase="${p.id}"><span><span class="panel-kicker">PHASE 0${p.id}</span><h2>${p.title}</h2><p>${p.sub}</p></span>${I('chevron','lg')}</button><div class="timeline-body ${active===p.id?'':'hidden'}" id="phase-body-${p.id}"><div class="detail-grid"><div class="detail-card"><h4>OBJECTIVE</h4><p>${p.objective}</p></div><div class="detail-card"><h4>WHAT WE DID</h4><p>${p.work}</p></div><div class="detail-card"><h4>KEY OUTCOME</h4><p>${p.outcome}</p></div></div><div class="flex-center" style="flex-wrap:wrap">${p.tools.map(t=>badge(t)).join('')}</div><div class="grid-2" style="align-items:center"><div class="phase-metric"><b class="mono">${p.stat}</b><span>${p.statlabel}</span></div><div><h3 class="panel-title">Research findings</h3><p style="font-size:12px;margin:8px 0 0">${p.outcome}</p></div></div>${p.visual()}${p.id===1?evidenceGallery(researchFigures.phase1,'Exploratory analysis, exactly as reported','Original images extracted from our Phase 1 report. Click a chart to inspect it at full resolution.'):p.id===2?evidenceGallery(researchFigures.phase2,'Inside our Phase 2 experiments','Two original plots that explain the modeling process, without repeating the model leaderboard.'):notebookEvidence()}</div></div></section>`).join('');
 el.querySelectorAll('[data-toggle-phase]').forEach(b=>b.addEventListener('click',()=>{
  const id=Number(b.dataset.togglePhase),before=b.getBoundingClientRect().top;
  renderMethod(id===active?0:id);
  const after=el.querySelector(`[data-toggle-phase="${id}"]`);
  if(after){const change=after.getBoundingClientRect().top-before;if(Math.abs(change)>.5)window.scrollBy({top:change,left:0,behavior:'instant'});}
  after?.focus({preventScroll:true});
 }));
 document.querySelectorAll('[data-jump]').forEach(b=>{b.onclick=()=>{renderMethod(Number(b.dataset.jump));const t=document.getElementById('phase-body-'+b.dataset.jump);if(t)t.closest('.timeline-entry').scrollIntoView({behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'auto':'smooth',block:'start'})}});
}
let lab={phase:'phase3',model:'rf3'};
function modelsPage(){return `<main id="main">${pageHero('Inside the <span class="cyan">intelligence.</span>','Machine learning · Evaluation center','Investigate the classifiers, clustering methods, model metrics, and tradeoffs behind our flight delay research.')}
<div class="shell page-content page-stack"><section class="panel panel-pad"><div class="panel-toolbar"><div><h2 class="panel-title" style="font-size:24px">Interactive Model Lab</h2><p class="panel-sub">Choose a research phase and an evaluated classifier.</p></div>${badge('HISTORICAL TEST RESULTS')}</div><div class="tab-row" role="tablist" aria-label="Model research phase"><button class="tab" role="tab" data-model-phase="phase2" aria-selected="false">Phase 2 · Traditional ML</button><button class="tab active" role="tab" data-model-phase="phase3" aria-selected="true">Phase 3 · Spark MLlib</button></div><div class="divider"></div><div id="lab-model-options" class="model-option"></div><div id="lab-selected"></div></section>
<section class="panel panel-pad"><div class="panel-toolbar"><div><h2 class="panel-title" style="font-size:23px">Side-by-side model comparisons</h2><p class="panel-sub">Only models evaluated within the selected phase share the same chart.</p></div>${I('chart','lg')}</div><div id="lab-comparison"></div></section>
<section class="panel panel-pad"><div class="evidence-heading"><div><span class="eyebrow">ORIGINAL PHASE 2 OUTPUTS</span><h2>From the experiments, not just the summary.</h2><p>Alongside the interactive metric comparisons, inspect the original ROC and diagnostic figures from the Phase 2 report.</p></div>${badge('SOURCE FIGURES','green')}</div><div class="evidence-grid">${researchFigures.model.map(figureCard).join('')}</div><p class="fineprint mt-18 mb-0">Phase 2 figures document a different sample and workflow from Phase 3 Spark MLlib. The cost curve models assumed expenses and does not establish realized cost savings.</p></section>
<div class="grid-2"><section class="panel panel-pad"><div class="panel-toolbar"><div><h2 class="panel-title">K-Means clustering</h2><p class="panel-sub">Unsupervised structure, not delay classification</p></div>${I('route','lg')}</div><div class="grid-2">${kpi('Phase 2 silhouette','0.357','Four clusters')}${kpi('Phase 3 silhouette','0.297','187,713 sampled flights')}</div><p class="fineprint mt-18 mb-0">Silhouette scores describe cluster separation and cannot be compared to classifier ROC AUC or accuracy. Phase 2 materials contain a slightly different clustering figure in one earlier report; 0.357 follows the final notebook comparison.</p></section>
<section class="panel panel-pad"><div class="panel-toolbar"><div><h2 class="panel-title">What SHAP revealed</h2><p class="panel-sub">Phase 2 XGBoost explainability</p></div>${I('spark','lg')}</div><div class="detail-card"><h4>FACTORS DISCUSSED IN OUR ANALYSIS</h4><p>Scheduled departure hour and seasonal timing were among the influential features identified in the Phase 2 SHAP analysis.</p></div><p class="fineprint mt-18 mb-0">This summary discusses model-level feature importance; it is not a per-flight causal explanation. See the <a href="methodology.html?phase=2">original SHAP beeswarm in Our Approach</a>.</p></section></div>
<div class="grid-2"><section class="panel panel-pad"><h2 class="panel-title" style="font-size:22px">Threshold tuning and false alerts</h2><div class="panel-list mt-18"><div class="line-item"><span>Phase 3 Random Forest threshold</span><b>0.20</b></div><div class="line-item"><span>Recall at test evaluation</span><b>70.4%</b></div><div class="line-item"><span>Precision at test evaluation</span><b>27.7%</b></div></div><p style="font-size:13px;margin:14px 0 0">Lowering the threshold increased delay detection but also produced many false positives. The score is a decision input, not a calibrated delay probability.</p></section><section class="panel panel-pad"><div class="panel-toolbar"><div><span class="panel-kicker">PHASE 2 · SCENARIO MODELING</span><h2 class="panel-title" style="font-size:22px;margin-top:8px">Cost-sensitive threshold analysis</h2></div>${I('chart','lg')}</div><p class="panel-sub" style="font-size:13px">An experiment comparing the tradeoff between missed delays and false alerts using assumed operational costs.</p><div class="scenario-metrics"><div><b>$1,113</b><span>Assumed cost per missed delay</span></div><div><b>$250</b><span>Assumed cost per false alert</span></div><div><b>0.43</b><span>Scenario-selected threshold</span></div></div><p class="scenario-disclaimer">${I('info','sm')} Research assumption only. These costs were hypothetical; no actual airline savings were measured.</p></section></div>
<section class="panel panel-pad"><div class="section-head" style="margin:0 0 18px"><div><h2 style="font-size:27px">Beyond classification</h2><p>We also studied delay duration and flight grouping, but these require distinct evaluation criteria.</p></div></div><div class="grid-2"><div class="detail-card"><h4>RIDGE REGRESSION · PHASE 2</h4><p>A regression prototype estimated delay minutes. Without verified evaluation outputs and an integrated backend, this website does not publish estimated minutes or claim a validated duration forecast.</p></div><div class="detail-card"><h4>CAUSE INTERPRETATION</h4><p>The Phase 2 likely-cause component was rule based. It should not be presented as a trained or validated cause-prediction model.</p></div></div></section>
${note('<strong>Comparison caveat.</strong> Phase 2 and Phase 3 used different data samples, training setups, feature pipelines, and compute environments. Differences in metrics do not isolate the impact of Spark or prove one workflow universally superior.')}
</div></main>`;}
function renderLab(){
 const models=D.models[lab.phase];const active=models.find(m=>m.key===lab.model)||models[0];
 document.querySelectorAll('[data-model-phase]').forEach(b=>{const yes=b.dataset.modelPhase===lab.phase;b.classList.toggle('active',yes);b.setAttribute('aria-selected',String(yes))});
 const holder=$('lab-model-options');holder.innerHTML=models.map(m=>`<button type="button" class="${active.key===m.key?'active':''}" data-model-key="${m.key}" aria-pressed="${active.key===m.key}">${safe(m.name)}</button>`).join('');
 holder.querySelectorAll('[data-model-key]').forEach(b=>b.addEventListener('click',()=>{lab.model=b.dataset.modelKey;renderLab()}));
 const message=lab.phase==='phase3'?(active.key==='rf3'?'Tuned Random Forest caught many actual delays (70.4% recall) but issued many false alerts (27.7% precision). The selected threshold is 0.20.':'Logistic Regression obtained 78.31% accuracy but identified only 0.18% of delayed flights at its evaluated threshold. High accuracy alone is misleading for imbalanced targets.'):
 (active.key==='xgb2'?'XGBoost achieved the best reported Phase 2 ROC AUC and F1, although performance was close to Random Forest.':active.key==='rf2'?'Phase 2 Random Forest delivered results close to XGBoost across ROC AUC and F1.':'Logistic Regression provided a useful Phase 2 baseline with higher recall than its precision.');
 const cards=[['Precision',percent(active.precision,1)],['Recall',percent(active.recall,active.recall<.01?2:1)],['ROC AUC',active.auc.toFixed(3)],['F1 score',active.f1.toFixed(active.f1<.01?4:3)]];
 $('lab-selected').innerHTML=`<div class="panel" style="padding:22px;margin-top:18px;background:rgba(29,88,119,.41)"><div class="panel-toolbar"><div><span class="panel-kicker">SELECTED EVALUATION</span><h3 style="font-size:25px;margin:6px 0 4px">${safe(active.name)}</h3><p class="panel-sub">${lab.phase==='phase3'?'Spark MLlib model':'Traditional machine learning'}</p></div>${I('brain','xl')}</div><div class="kpi-row">${cards.map(m=>kpi(m[0],m[1])).join('')}</div><div class="panel-list mt-18"><div class="line-item"><span>Accuracy</span><b>${active.accuracy===null?'Not reported':percent(active.accuracy,2)}</b></div><div class="line-item"><span>Decision threshold</span><b>${active.key==='rf3'?'0.20':active.key==='lr3'?'Default evaluation':active.key==='xgb2'?'Scenario analysis: 0.43':'As evaluated'}</b></div></div><div class="note mt-18">${I('light')}<div><strong>Research takeaway</strong><br>${message}</div></div></div>`;
 const scale=1;
 $('lab-comparison').innerHTML=`<div class="grid-2"><div class="panel" style="padding:22px"><h3 class="panel-title">Precision vs recall</h3><p class="panel-sub" style="margin-bottom:21px">Shares from historical test evaluation</p>${comparisonBars(models,'precision','recall',scale)}<p class="fineprint mt-18 mb-0">Precision: correct among delay flags. Recall: delays captured among actual delays.</p></div><div class="panel" style="padding:22px"><h3 class="panel-title">ROC AUC vs F1 score</h3><p class="panel-sub" style="margin-bottom:21px">Ranking performance and precision-recall balance</p>${comparisonBars(models,'auc','f1',scale)}<p class="fineprint mt-18 mb-0">Both scores range from 0 to 1. Their meanings differ; avoid interpreting them as interchangeable percentages.</p></div></div><div class="scroll-table mt-18"><table class="metric-table"><thead><tr><th>Model</th><th>Accuracy</th><th>Precision</th><th>Recall</th><th>F1</th><th>ROC AUC</th></tr></thead><tbody>${models.map(m=>`<tr><td>${safe(m.name)}</td><td>${m.accuracy===null?'Not reported':percent(m.accuracy,2)}</td><td>${percent(m.precision,2)}</td><td>${percent(m.recall,2)}</td><td>${m.f1.toFixed(4)}</td><td>${m.auc.toFixed(4)}</td></tr>`).join('')}</tbody></table></div>`;
}
function initLab(){document.querySelectorAll('[data-model-phase]').forEach(b=>b.addEventListener('click',()=>{lab.phase=b.dataset.modelPhase;lab.model=lab.phase==='phase3'?'rf3':'xgb2';renderLab()}));renderLab()}
const ciriumData={
 '2024':[ {airline:'Delta Air Lines',region:'US',rate:83.46},{airline:'Japan Airlines (JAL)',region:'Japan',rate:80.90},{airline:'All Nippon Airways (ANA)',region:'Japan',rate:80.62}],
 '2025':[ {airline:'Delta Air Lines',region:'US',rate:80.90},{airline:'All Nippon Airways (ANA)',region:'Japan',rate:78.88},{airline:'Japan Airlines (JAL)',region:'Japan',rate:78.25}]
};
const ciriumSources={
 '2024':'https://www.cirium.com/thoughtcloud/most-on-time-airlines-airports-2024-revealed-cirium/',
 '2025':'https://www.cirium.com/thoughtcloud/most-on-time-airlines-airports-2025-revealed-cirium/'
};
let countryTheme='punctuality',countryYear='2025';
function japan(){return `<main id="main">${pageHero('Two nations. One goal.<br><span class="cyan">Better aviation.</span>','Global aviation · Comparative research','Explore US flight insights, published Japanese airline punctuality, operational research, and high-speed rail alternatives.')}
 <div class="shell page-content page-stack"><div class="country-hero" style="margin-top:0">
 <article class="country-card country-us"><span class="country-illustration">${I('airplane','xl')}</span><span class="country-flag">UNITED STATES · BTS DATA</span><h2>Patterns at scale.</h2><p>Our analysis: 21 million original flight records, July 2023–June 2026, with flight-delay analytics and Spark MLlib research.</p></article>
 <article class="country-card jp country-japan"><span class="country-illustration">${I('train','xl')}</span><span class="country-flag">JAPAN · PUBLISHED RESEARCH</span><h2>Reliability in context.</h2><p>Externally published airline punctuality results, operating practices and Japan’s intercity high-speed rail network.</p></article></div>
 <div class="comparison-note">${I('info','sm')} <span>Our flight-level experiment covers the United States. The Japan comparison uses published external data—not a matched national study. Airline-specific numbers cannot rank entire countries.</span></div>
 <section class="panel panel-pad"><div class="panel-toolbar"><div><span class="panel-kicker">INTERACTIVE INTERNATIONAL RESEARCH</span><h2 style="font-size:27px;margin:7px 0 0">Compare the evidence.</h2><p class="panel-sub">Explore one topic at a time; sourced figures are labeled by year.</p></div>${I('globe','lg')}</div><div class="tab-row" role="tablist" aria-label="US Japan comparison themes">${[['punctuality','Punctuality'],['operations','Operations'],['rail','Rail alternatives']].map(([key,label])=>`<button type="button" class="tab" data-country-tab="${key}" role="tab" aria-selected="${countryTheme===key}">${label}</button>`).join('')}</div><div id="country-detail" class="country-detail" aria-live="polite"></div></section>
 <section class="panel panel-pad"><div class="section-head"><div><span class="eyebrow">RESEARCH IMPLICATIONS</span><h2>Ideas worth testing.</h2><p>Our observational research motivates experiments, not proven remedies.</p></div></div><div class="takeaway-grid">${[['calendar','Schedule resilience','Test buffers that could help reduce later-day delay propagation.'],['airplane','Operational coordination','Study turnaround consistency and resource planning without assuming causation.'],['train','Air–rail connections','Examine suitable corridors where high-speed rail might complement air travel.']].map(x=>`<div class="detail-card takeaway">${I(x[0],'lg')}<h3>${x[1]}</h3><p>${x[2]}</p></div>`).join('')}</div></section>
 <section class="panel panel-pad"><span class="eyebrow">EVIDENCE & METHODOLOGY</span><h2 style="font-size:29px;margin:13px 0 19px">Sources and limitations.</h2><div class="source-list">
 ${[['US Bureau of Transportation Statistics','Source records analyzed in our research',sourceUrl],['Cirium · 2024 annual punctuality','Published Delta, ANA and JAL on-time arrivals',ciriumSources['2024']],['Cirium · 2025 annual punctuality','Published Delta, ANA and JAL on-time arrivals',ciriumSources['2025']],['JR Central · Tokaido Shinkansen','Tokyo–Shin-Osaka service time and operating speed','https://global.jr-central.co.jp/en/company/about_shinkansen/'],['Japan Airlines · operational quality','External operations background, not measured US causality','https://www.jal.com/en/safety/quality/information/']].map(([name,sub,url])=>`<a class="source-item" href="${url}" target="_blank" rel="noopener noreferrer"><span><b>${name}</b><span>${sub}</span></span>${I('external')}</a>`).join('')}</div><p class="fineprint mt-18">These selected airlines operate different networks. Even when reported with Cirium's consistent arrival-punctuality definition, values do not establish national averages or causal effects. BTS Gold arrival-delay labels and Cirium's flight coverage are also distinct study populations.</p></section></div></main>`;}
function ciriumChart(year){
 const rows=ciriumData[year];const maximum=100;
 return `<div class="cirium-bars">${rows.map(r=>`<div class="cirium-bar-entry"><div><strong>${r.airline}</strong><span>${r.region==='US'?'United States':'Japan'}</span></div><div class="cirium-track"><div class="cirium-bar ${r.region==='US'?'from-us':'from-japan'}" style="width:${r.rate/maximum*100}%" aria-hidden="true"></div></div><b class="mono">${r.rate.toFixed(2)}%</b></div>`).join('')}</div>`;
}
function renderCountry(){
 document.querySelectorAll('[data-country-tab]').forEach(b=>{const yes=b.dataset.countryTab===countryTheme;b.classList.toggle('active',yes);b.setAttribute('aria-selected',String(yes))});
 let content='';
 if(countryTheme==='punctuality'){
  const source=ciriumSources[countryYear],rows=ciriumData[countryYear],best=rows[0];
  content=`<div class="country-section-head"><div><span class="panel-kicker">CIRIUM · SELECTED AIRLINE RESULTS</span><h3>On-time arrivals, ${countryYear}</h3><p>Comparison of specific airlines using published annual review figures.</p></div><div class="year-toggle" role="group" aria-label="Select punctuality report year"><button type="button" data-cirium-year="2024" aria-pressed="${countryYear==='2024'}" class="${countryYear==='2024'?'active':''}">2024</button><button type="button" data-cirium-year="2025" aria-pressed="${countryYear==='2025'}" class="${countryYear==='2025'?'active':''}">2025</button></div></div>
  ${ciriumChart(countryYear)}<div class="external-insight"><strong>What this tells us</strong><p>Among these selected carriers in ${countryYear}, ${best.airline} recorded ${best.rate.toFixed(2)}% on-time arrivals. This is not a comparison of nationwide averages.</p><a href="${source}" target="_blank" rel="noopener noreferrer">View original Cirium ${countryYear} results ${I('external','sm')}</a></div>
  <div class="evidence-pair"><div><span class="panel-kicker">OUR EXPERIMENT · BTS</span><b>21,076,403</b><p>Original US flight records from July 2023 to June 2026; our research analyzed US delay patterns and trained models.</p></div><div><span class="panel-kicker">EXTERNAL REFERENCE · CIRIUM</span><b>${countryYear}</b><p>Calendar-year airline on-time arrivals. Published scope and methods differ from our US research samples.</p></div></div>`;
 }else if(countryTheme==='operations'){
  content=`<div class="country-section-head"><div><span class="panel-kicker">OPERATIONS & SCHEDULE RESILIENCE</span><h3>Why do delays build up?</h3><p>Connect observed US delay patterns with international operational questions.</p></div>${I('sliders','lg')}</div><div class="evidence-pair"><div><span class="panel-kicker">US · WHAT OUR DATA ACTUALLY SHOWS</span><h4>Delays accumulate later in the day</h4><p>Our hourly departure-delay summaries show an increasing share of significantly delayed flights as the day progresses. These patterns are observational.</p></div><div><span class="panel-kicker">JAPAN · EXTERNAL TOPIC</span><h4>Coordination and schedule reliability</h4><p>Explore published operational quality and coordination practices as possible hypotheses; we did not measure their impact in US airports.</p></div></div><div class="external-insight"><strong>Research question</strong><p>Could carefully tested schedule buffers, turnaround processes or airport coordination reduce knock-on departure delays?</p><a target="_blank" rel="noopener noreferrer" href="https://www.jal.com/en/safety/quality/information/">Explore Japan Airlines' information ${I('external','sm')}</a></div>`;
 }else{
  content=`<div class="country-section-head"><div><span class="panel-kicker">RAIL ALTERNATIVES · JAPAN</span><h3>When might rail complement air?</h3><p>High-speed rail offers a different transportation context to investigate.</p></div>${I('train','lg')}</div><div class="rail-scene" role="img" aria-label="Stylized high-speed rail visual, an illustrative diagram rather than a photograph"><div class="rail-horizon"></div><div class="rail-train"><span></span></div><div class="rail-track"></div></div><div class="rail-metric-grid"><div><b>2h 21m</b><span>Fastest Tokyo–Shin-Osaka journey</span></div><div><b>285 km/h</b><span>Tokaido Shinkansen maximum operating speed</span></div></div><div class="external-insight"><strong>What we can investigate</strong><p>Compare door-to-door journey times and practical availability before proposing air–rail substitution. Our study does not establish that rail reduces flight delays.</p><a href="https://global.jr-central.co.jp/en/company/about_shinkansen/" target="_blank" rel="noopener noreferrer">Verify figures with JR Central ${I('external','sm')}</a></div>`;
 }
 $('country-detail').innerHTML=content;
 $('country-detail').querySelectorAll('[data-cirium-year]').forEach(b=>b.addEventListener('click',()=>{countryYear=b.dataset.ciriumYear;renderCountry()}));
}
function initCountry(){document.querySelectorAll('[data-country-tab]').forEach(b=>b.addEventListener('click',()=>{countryTheme=b.dataset.countryTab;renderCountry()}));renderCountry();}

function boot(){
 const content=({index:home,explore,predict,methodology,models:modelsPage,japan})[page];
 document.getElementById('site').innerHTML=icons()+header()+(content?content():home())+footer();
 const btn=$('menu-btn'),menu=$('mobile-menu');btn.addEventListener('click',()=>{let open=btn.getAttribute('aria-expanded')!=='true';btn.setAttribute('aria-expanded',String(open));btn.setAttribute('aria-label',open?'Close menu':'Open menu');btn.innerHTML=I(open?'close':'menu');menu.classList.toggle('open',open)});
 if(page==='index'){initHomePhases();setupCounters()}
 if(page==='explore')initExplore();
 if(page==='predict')initPredict();
 if(page==='methodology'){const phase=Number(new URLSearchParams(location.search).get('phase'));renderMethod([1,2,3].includes(phase)?phase:0);document.body.insertAdjacentHTML('beforeend',figureDialog());initFigureDialog();}
 if(page==='models'){initLab();document.body.insertAdjacentHTML('beforeend',figureDialog());initFigureDialog();}
 if(page==='japan')initCountry();
}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',boot);else boot();
})();
