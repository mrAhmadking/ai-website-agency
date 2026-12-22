// Pure logic, shared by the app and tests
const FIELDS=['id','name','category','country','city','email','phone','website','status','evidence','checkedAt','source','hint','doNotContact','createdAt'];
const STATUSES=['unchecked','working','missing','broken','outdated'];
const CATS=['Dental clinic','Hospital','Hotel','Restaurant','Salon','Other'];
const day=(d=new Date())=>`${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;
function parseCSV(t){const rows=[];let r=[],c='',q=false;t=t.replace(/^\uFEFF/,'');
 for(let i=0;i<t.length;i++){const x=t[i];
  if(q){if(x!='"')c+=x;else if(t[i+1]=='"'){c+='"';i++}else q=false}
  else if(x=='"')q=true;else if(x==','){r.push(c);c=''}
  else if(x=='\n'){r.push(c);rows.push(r);r=[];c=''}else if(x!='\r')c+=x}
 if(c||r.length){r.push(c);rows.push(r)}return rows.filter(a=>a.some(v=>v.trim()))}
function toCSV(list){const cell=v=>{v=String(v??'');if(/^[=+\-@]/.test(v))v="'"+v;return '"'+v.replace(/"/g,'""')+'"'};
 return [FIELDS.join(','),...list.map(l=>FIELDS.map(f=>cell(l[f])).join(','))].join('\n')}
const norm=s=>String(s||'').trim().toLowerCase();
const same=(a,b)=>(a.email&&norm(a.email)==norm(b.email))||(norm(a.name)==norm(b.name)&&norm(a.city)==norm(b.city)&&norm(a.country)==norm(b.country));
function clean(o){const l={};FIELDS.forEach(f=>l[f]=String(o[f]??'').trim().replace(/^'(?=[=+\-@])/,''));
 l.id=l.id||Date.now().toString(36)+Math.random().toString(36).slice(2,8);
 l.status=norm(l.status);if(!STATUSES.includes(l.status)||!l.evidence)l.status='unchecked';
 l.checkedAt=l.status=='unchecked'?'':l.checkedAt||day();
 l.doNotContact=/^(yes|true|1)$/i.test(l.doNotContact)?'yes':'';
 l.createdAt=l.createdAt||day();return l}
function importCSV(text,existing){const [h,...rows]=parseCSV(text);const keys=(h||[]).map(k=>norm(k));
 if(!keys.includes('name'))throw new Error('CSV needs a "name" column');
 const list=existing.map(l=>({...l}));let added=0,skipped=0;
 for(const r of rows){const o={};FIELDS.forEach(f=>{const i=keys.indexOf(f.toLowerCase());if(i>=0)o[f]=r[i]});delete o.id;
  const l=clean(o);if(!l.name){skipped++;continue}
  const old=list.find(x=>same(x,l));
  if(old){if(l.doNotContact)old.doNotContact='yes';skipped++}else{list.push(l);added++}}
 return {list,added,skipped}}
function merge(found,list,seen){const out=[...list],ids=new Set(seen);
 for(const o of found){if(ids.has(o.id))continue;ids.add(o.id);const l=clean(o);if(l.name&&!out.some(x=>same(x,l)))out.push(l)}
 return {list:out,seen:[...ids],added:out.length-list.length}}
if(typeof module!='undefined')module.exports={parseCSV,toCSV,importCSV,clean,same,day,merge};
