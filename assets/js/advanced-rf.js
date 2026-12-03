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
function predict(m,r){
 if(r.origin===r.destination)throw Error('Choose different airports.');
 const d=new Date(r.date+'T12:00:00Z');if(!/^\d{4}-\d{2}-\d{2}$/.test(r.date)||!Number.isFinite(d.getTime())||d.toISOString().slice(0,10)!==r.date)throw Error('Choose a valid calendar date.');
 const key=[r.airline,r.origin,r.destination].join('|');if(!own(m.support,key))throw Error('This carrier/route combination is not supported by the advanced training export. This does not establish that the flight never operated.');
 const [distance,count]=m.support[key];if(!(distance>0&&count>0))throw Error('Invalid route distance or training support.');
 const day=d.getUTCDay()||7;
 const row={OP_UNIQUE_CARRIER:r.airline,ORIGIN:r.origin,DEST:r.destination,MONTH:d.getUTCMonth()+1,DAY_OF_WEEK:day,YEAR:d.getUTCFullYear(),DAY_OF_MONTH:d.getUTCDate(),DISTANCE:distance,IS_WEEKEND:Number(day>=6),CRS_DEP_MINUTES:minutes(r.departure),CRS_ARR_MINUTES:minutes(r.arrival)};
 const v=score(m,vector(m,row));if(!Number.isFinite(v)||v<0||v>1)throw Error('Invalid model output.');return {score:v,delayed:v>=m.threshold,distance,count};
}
window.FDI_ADVANCED=Object.freeze({readyModel,predict,vector,score});
})();
