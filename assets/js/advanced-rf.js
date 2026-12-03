/* Portable inference for a verified Spark Random Forest export; never substitutes V2. */
(()=>{
'use strict';
const C=['OP_UNIQUE_CARRIER','ORIGIN','DEST','MONTH','DAY_OF_WEEK'];
const N=['YEAR','DAY_OF_MONTH','DISTANCE','IS_WEEKEND','CRS_DEP_MINUTES','CRS_ARR_MINUTES'];
const own=(o,k)=>Object.prototype.hasOwnProperty.call(o,k);
function vector(m,row){
 const x=new Array(m.numFeatures).fill(0);
 C.forEach(c=>{const map=m.categories[c];if(!own(map,String(row[c])))throw Error('Category not supported by the fitted model: '+c);const idx=map[String(row[c])];if(idx!==null)x[idx]=1;});
 N.forEach((c,i)=>{if(!Number.isFinite(row[c]))throw Error('Invalid numeric feature: '+c);x[m.numFeatures-N.length+i]=row[c];});
 return x;
}
function score(m,x){
 let a=0,b=0;
 for(const tree of m.trees){let n=tree;for(let depth=0; !n.leaf;depth++){
   if(depth>64)throw Error('Invalid decision tree');
   n=(n.categories? n.categories.includes(x[n.feature]):x[n.feature]<=n.threshold)?n.left:n.right;
 }
 const sum=n.leaf[0]+n.leaf[1];if(!(sum>0))throw Error('Invalid leaf statistics');a+=n.leaf[0]/sum;b+=n.leaf[1]/sum;
 }
 if(!(a+b>0))throw Error('Empty forest');return b/(a+b);
}
function readyModel(){
 const m=window.FDI_ADVANCED_RF;
 try{
  if(m?.version!=='phase3-rf-improved-v1'||m.threshold!==0.2||m.trees.length!==10||!Number.isInteger(m.numFeatures)||m.numFeatures<6||m.parity.length<10||!m.examples.length||!Object.keys(m.support).length)return null;
  for(const p of m.parity){const x=vector(m,p.row);if(x.length!==p.features.length||x.some((v,i)=>Math.abs(v-p.features[i])>1e-9))return null;const v=score(m,x);if(!Number.isFinite(v)||Math.abs(v-p.score)>1e-9||(v>=m.threshold)!==(p.score>=m.threshold))return null;}
  for(const r of m.examples)predict(m,r);
  return m;
 }catch(_){return null;}
}
function minutes(v){if(!/^([01]\d|2[0-3]):[0-5]\d$/.test(v))throw Error('Enter valid local times in HH:MM format.');const [h,min]=v.split(':').map(Number);return h*60+min;}
// Index real training distances once per fitted model. No invented coordinates.
const indexes=new WeakMap();
function coverage(m){
 if(indexes.has(m))return indexes.get(m);
 const origins=new Map(),pairs=new Map(),graph=new Map();
 for(const [key,[d,n]] of Object.entries(m.support)){
  const [c,a,b]=key.split('|');if(a===b||!(d>0&&n>0))continue;
  if(!origins.has(a))origins.set(a,new Map());const dests=origins.get(a);
  if(!dests.has(b))dests.set(b,new Set());dests.get(b).add(c);
  const k=[a,b].sort().join('|');if(!pairs.has(k))pairs.set(k,new Map());const votes=pairs.get(k);votes.set(d,(votes.get(d)||0)+n);
 }
 for(const [k,votes] of pairs){const d=[...votes].sort((a,b)=>b[1]-a[1]||a[0]-b[0])[0][0];pairs.set(k,d);const [a,b]=k.split('|');for(const [u,v] of [[a,b],[b,a]]){if(!graph.has(u))graph.set(u,new Map());graph.get(u).set(v,d);}}
 const out={origins,pairs,graph};indexes.set(m,out);return out;
}
function distanceFor(m,a,b,airline,custom){
 const key=[airline,a,b].join('|');if(own(m.support,key)){const [distance,count]=m.support[key];if(!(distance>0&&count>0))throw Error('Invalid route distance or training support.');return {distance,count,source:'carrier-route',supported:true};}
 if(!custom)throw Error('Choose a historically supported airline and route, or switch to Custom flight.');
 const {pairs,graph}=coverage(m),direct=pairs.get([a,b].sort().join('|'));
 if(direct)return {distance:direct,count:0,source:'other-carrier-or-direction',supported:false};
 const coords=window.FDI_AIRPORT_COORDS||{},x=coords[a],y=coords[b];
 if([x,y].every(p=>Array.isArray(p)&&p.length===2&&p.every(Number.isFinite)&&Math.abs(p[0])<=90&&Math.abs(p[1])<=180)){
  const rad=Math.PI/180, u=(y[0]-x[0])*rad,v=(y[1]-x[1])*rad,h=Math.sin(u/2)**2+Math.cos(x[0]*rad)*Math.cos(y[0]*rad)*Math.sin(v/2)**2;
  return {distance:Math.max(1,Math.round(3958.7613*2*Math.asin(Math.sqrt(Math.min(1,Math.max(0,h)))))),count:0,source:'great-circle',supported:false};
 }
 // Shortest sum of observed leg distances is a proxy, NOT direct geographic distance.
 const dist=new Map([[a,0]]),visited=new Set();
 while(true){let u=null,best=Infinity;for(const [k,d] of dist)if(!visited.has(k)&&d<best){u=k;best=d;}if(u===null)break;if(u===b)return {distance:best,count:0,source:'historical-path',supported:false};visited.add(u);for(const [v,d] of graph.get(u)||[])if(best+d<(dist.get(v)??Infinity))dist.set(v,best+d);}
 throw Error('No defensible distance estimate is available for these airports.');
}
function predict(m,r,custom=false){
 if(r.origin===r.destination)throw Error('Choose different airports.');
 const d=new Date(r.date+'T12:00:00Z');if(!/^\d{4}-\d{2}-\d{2}$/.test(r.date)||!Number.isFinite(d.getTime())||d.toISOString().slice(0,10)!==r.date)throw Error('Choose a valid calendar date.');
 for(const [c,v] of [['ORIGIN',r.origin],['DEST',r.destination],['OP_UNIQUE_CARRIER',r.airline]])if(!own(m.categories[c],v))throw Error('Category not supported by the fitted model: '+c);
 const info=distanceFor(m,r.origin,r.destination,r.airline,custom),{distance}=info;
 const day=d.getUTCDay()||7;
 const row={OP_UNIQUE_CARRIER:r.airline,ORIGIN:r.origin,DEST:r.destination,MONTH:d.getUTCMonth()+1,DAY_OF_WEEK:day,YEAR:d.getUTCFullYear(),DAY_OF_MONTH:d.getUTCDate(),DISTANCE:distance,IS_WEEKEND:Number(day>=6),CRS_DEP_MINUTES:minutes(r.departure),CRS_ARR_MINUTES:minutes(r.arrival)};
 const v=score(m,vector(m,row));if(!Number.isFinite(v)||v<0||v>1)throw Error('Invalid model output.');return {score:v,delayed:v>=m.threshold,...info};
}
window.FDI_ADVANCED=Object.freeze({readyModel,predict,vector,score,coverage,distanceFor});
})();
