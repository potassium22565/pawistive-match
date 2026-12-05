export const WEIGHTS = Object.freeze({energy:30,alone:25,training:20,medical:15,space:10});
export function discussionPoints(a){
 const points=[];
 if(a.permission!=='yes')points.push('Confirm that your housing permits a dog before pursuing adoption.');
 if(a.housing==='apartment')points.push('Discuss apartment-specific routines, shared spaces and any building restrictions.');
 if(a.housing==='other')points.push('Explain your living arrangement so staff can assess the environment.');
 if(a.support!=='yes')points.push('Make a dependable backup-care plan for longer days.');
 if(a.experience==='new')points.push('Ask about first-time dog-owner guidance and settling-in support.');
 if(a.grooming==='regular')points.push('Review likely grooming frequency and costs.');
 if(a.grooming==='flexible')points.push('Review each dog’s grooming needs before deciding.');
 if(a.settling!=='yes')points.push('Discuss a realistic gradual settling-in plan.');
 if(a.care!=='yes')points.push('Review routine and unexpected care costs with staff.');
 if(a.meet!=='yes')points.push('Ask staff how introductions with household members and pets are arranged.');
 if(a.medical==='discuss')points.push('Discuss what ongoing medical care would involve, if applicable.');
 if(a.exercise!=='yes')points.push('Create a realistic daily exercise and enrichment plan.');
 return [...new Set(points)];
}
export function match(d,a){
 const blocked=[],concerns=[],strengths=[];
 for(const [field,present,label] of [['children',a.children==='yes','children'],['cats',a.cats==='yes','cats'],['dogs',a.dogs==='yes','other dogs']]){
  if(!present)continue;
  if(d[field]==='no')blocked.push(`Documented incompatibility with ${label}.`);
  else if(d[field]!=='yes')concerns.push(`Compatibility with ${label} is unknown; staff assessment required.`);
  else strengths.push(`Documented compatibility with ${label}.`);
 }
 if(d.medical&&a.medical==='no')blocked.push('Care needs exceed the medical support you selected.');
 if(d.status!=='available')blocked.push('Not currently available.');
 const factors={energy:Math.max(0,1-Math.abs(d.energy-Number(a.activity))/2),alone:Number(a.alone)<=d.maxAlone?1:Math.max(0,1-(Number(a.alone)-d.maxAlone)/6),training:Number(a.training)>=d.training?1:Math.max(0,1-(d.training-Number(a.training))/3),medical:d.medical?(a.medical==='yes'?1:0.5):1,space:a.exercise==='yes'?1:0.3};
 if(factors.energy===1)strengths.push('Daily activity preferences align.');else concerns.push('Discuss exercise expectations with staff.');
 if(factors.alone===1)strengths.push('Planned alone time fits the recorded routine.');else concerns.push('Arrange additional daytime companionship or care.');
 if(factors.training===1)strengths.push('Training commitment meets recorded needs.');else concerns.push('Additional training support may be needed.');
 if(a.exercise!=='yes')concerns.push('A reliable daily exercise plan needs discussion.');
 if(a.medical==='discuss'&&d.medical)concerns.push('Review the specific medical care plan with staff.');
 const score=Math.round(Object.entries(WEIGHTS).reduce((n,[k,v])=>n+factors[k]*v,0));
 return {dog:d,score,blocked,concerns,strengths,factors,discussion:discussionPoints(a),review:concerns.length>0||discussionPoints(a).length>0};
}
export function rank(dogs,a){return dogs.map(d=>match(d,a)).filter(m=>!m.blocked.length).sort((x,y)=>y.score-x.score||x.dog.id.localeCompare(y.dog.id));}
export function evaluate(cases){
 const rows=cases.map(c=>{const r=rank(c.dogs,c.adopter),i=r.findIndex(m=>m.dog.id===c.adoptedDogId);return {caseId:c.id,rank:i<0?null:i+1,top3:i>=0&&i<3,top5:i>=0&&i<5,candidates:r.length};});
 return {rows,cases:rows.length,top3:rows.length?rows.filter(r=>r.top3).length/rows.length:null,top5:rows.length?rows.filter(r=>r.top5).length/rows.length:null};
}
const safePhoto=v=>typeof v==="string"&&(!v||/^https:\/\//i.test(v)||/^data:image\/(png|jpeg|webp);base64,/i.test(v)||(/^images\/[\w.-]+\/[\w.-]+$/i.test(v)&&!v.split("/").includes("..")));
export function validateDogs(v){
 if(!Array.isArray(v)||v.length>500)throw Error('Use an array with at most 500 dog records.');
 const ids=new Set();
 for(const d of v){
  if(!d||typeof d.id!=='string'||!d.id||ids.has(d.id))throw Error('Every dog needs a unique ID.');ids.add(d.id);
  for(const k of ['name','bio','care','adoption','source','updated','size'])if(typeof d[k]!=='string'||!d[k].trim())throw Error(`Missing text field: ${k}`);
  for(const k of ['energy','training'])if(![1,2,3].includes(d[k]))throw Error(`Invalid ${k}.`);
  if(!Number.isFinite(d.maxAlone)||d.maxAlone<0||d.maxAlone>12||!Number.isFinite(d.age)||d.age<0||d.age>30)throw Error('Invalid age or alone time.');
  for(const k of ['children','cats','dogs'])if(!['yes','no','unknown'].includes(d[k]))throw Error(`Invalid ${k} compatibility.`);
  if(typeof d.medical!=='boolean'||!['available','adopted','hold'].includes(d.status))throw Error('Invalid care or status field.');
  if(!safePhoto(d.photo??''))throw Error('Photo must be HTTPS, a local images/ path, or an uploaded PNG/JPEG/WebP.');
  if(d.photos!==undefined&&(!Array.isArray(d.photos)||d.photos.length>8||!d.photos.every(safePhoto)))throw Error('A dog may have up to 8 valid photographs.');
 }
 return v;
}
