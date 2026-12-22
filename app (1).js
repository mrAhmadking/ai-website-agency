// Store is the only code that touches storage: swap it for a database later
const Store={key:'leads.v1',
 async load(){return JSON.parse(localStorage.getItem(this.key)||'[]')},
 async save(list){localStorage.setItem(this.key,JSON.stringify(list))}};
const $=id=>document.getElementById(id);
const esc=s=>String(s).replace(/[&<>"']/g,c=>`&#${c.charCodeAt(0)};`);
let leads=[],editing=null;
const opts=(a,sel,all)=>(all?`<option value="">${all}</option>`:'')+a.map(v=>`<option ${v==sel?'selected':''}>${esc(v)}</option>`).join('');
const uniq=(f,base=[])=>[...new Set([...base,...leads.map(l=>l[f]).filter(Boolean)])];
async function commit(next){try{await Store.save(next);leads=next;render();return true}catch(e){alert('Could not save: '+e.message);return false}}
function render(){
 const n=leads.filter(l=>l.createdAt==day()).length;
 $('today').textContent=`${n} of 50 leads added today`;$('bar').value=n;
 $('stats').textContent=`Total ${leads.length}. `+STATUSES.map(s=>`${s}: ${leads.filter(l=>l.status==s).length}`).join(', ')+`. Do not contact: ${leads.filter(l=>l.doNotContact).length}`;
 $('fc').innerHTML=opts(uniq('category',CATS),$('fc').value,'All categories');
 $('fn').innerHTML=opts(uniq('country',['USA','UK','Canada']),$('fn').value,'All countries');
 const q=$('q').value.toLowerCase();
 const shown=leads.filter(l=>(!q||[l.name,l.city,l.email].join(' ').toLowerCase().includes(q))&&(!$('fs').value||l.status==$('fs').value)&&(!$('fc').value||l.category==$('fc').value)&&(!$('fn').value||l.country==$('fn').value));
 $('list').innerHTML=shown.slice().reverse().slice(0,200).map(l=>`<article class="${l.status}"><b>${esc(l.name)}</b>
 <small>${esc([l.category,l.city,l.country].filter(Boolean).join(', '))}</small>
 <div>Website: ${l.status}${l.checkedAt?' (checked '+esc(l.checkedAt)+')':''}${l.doNotContact?'. <b>Do not contact</b>':''}</div>
 <small>${esc([l.email,l.phone].filter(Boolean).join(', '))}</small>
 ${l.hint?`<small>Auto check: ${esc(l.hint)}</small>`:''}${/^https:/.test(l.source)?`<a href="${esc(l.source)}" target="_blank" rel="noopener noreferrer">Source record</a>`:''}
 <div class="row">${/^https?:\/\//i.test(l.website)?`<a class="btn" target="_blank" rel="noopener noreferrer" href="${esc(l.website)}">Open site</a>`:''}
 <a class="btn" target="_blank" rel="noopener noreferrer" href="https://www.google.com/search?q=${encodeURIComponent([l.name,l.city,l.country].join(' '))}">Search Google</a>
 <button data-id="${esc(l.id)}">Edit</button></div></article>`).join('')||'<p>No leads to show. Add a lead, import a CSV or change the filters.</p>';
}
const LABEL={name:'Business name',category:'Category',country:'Country',city:'City',email:'Public email',phone:'Phone',website:'Website (https://…)',status:'Website status',evidence:'What you saw (needed for any status except unchecked)',source:'Where you found this business'};
function open(l){editing=l;$('fields').innerHTML=Object.keys(LABEL).map(f=>`<label>${LABEL[f]}${
 f=='status'?`<select name="${f}">${opts(STATUSES,l.status)}</select>`:f=='category'?`<select name="${f}">${opts(uniq('category',CATS),l.category)}</select>`:
 `<input name="${f}" value="${esc(l[f]||'')}" ${f=='name'?'required':''}>`}</label>`).join('')+
 `<label><input type="checkbox" name="doNotContact" style="width:auto" ${l.doNotContact?'checked':''}> Opted out: do not contact</label>`;
 $('del').hidden=!l.id||!!l.doNotContact;$('dlg').showModal()}
$('form').onsubmit=async e=>{e.preventDefault();const d=Object.fromEntries(new FormData(e.target));
 if(d.status!='unchecked'&&!d.evidence.trim())return alert('Write what you saw when checking the website.');
 const changed=d.status!=editing.status||d.website!=(editing.website||'');
 if(editing.id&&d.website!=editing.website&&d.status==editing.status)d.status='unchecked';
 const l=clean({...editing,...d,doNotContact:d.doNotContact?'yes':'',checkedAt:changed?'':editing.checkedAt});
 if(leads.some(x=>x.id!=editing.id&&same(x,l)))return alert('This lead is already in your list.');
 if(await commit(editing.id?leads.map(x=>x.id==l.id?l:x):[...leads,l]))$('dlg').close()};
$('add').onclick=()=>open({status:'unchecked'});
$('cancel').onclick=()=>$('dlg').close();
$('del').onclick=async()=>{if(confirm('Delete this lead?')&&await commit(leads.filter(x=>x.id!=editing.id)))$('dlg').close()};
$('list').onclick=e=>{const id=e.target.dataset.id;if(id)open(leads.find(l=>l.id==id))};
$('file').onchange=async e=>{const f=e.target.files[0];if(!f)return;try{const r=importCSV(await f.text(),leads);if(await commit(r.list))alert(`Added ${r.added}, skipped ${r.skipped} (duplicates or no name).`)}catch(x){alert(x.message)}e.target.value=''};
$('export').onclick=()=>{const a=document.createElement('a');a.href=URL.createObjectURL(new Blob(['\uFEFF'+toCSV(leads)],{type:'text/csv'}));a.download=`leads-${day()}.csv`;a.click()};
$('q').oninput=$('fs').onchange=$('fc').onchange=$('fn').onchange=render;
$('fs').innerHTML=opts(STATUSES,'','All statuses');
const RAW='https://raw.githubusercontent.com/mrAhmadking/ai-website-agency/main/';
const get=f=>fetch(RAW+f,{cache:'no-store'}).then(r=>r.ok?r.json():[]);
async function sync(){
 try{const r=merge(await get('leads.json'),leads,JSON.parse(localStorage.getItem('leads.seen')||'[]'));
  if(await commit(r.list)){localStorage.setItem('leads.seen',JSON.stringify(r.seen));$('sync').textContent=`Synced. ${r.added} new leads.`}
 }catch(e){$('sync').textContent='Could not load new leads. Check your internet and reload.'}
 try{const g=await get('google-ids.json');$('google').hidden=!g.length;
  $('glist').innerHTML=g.slice(-20).reverse().map(x=>`<p><a target="_blank" rel="noopener noreferrer" href="https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(x.query)}&query_place_id=${encodeURIComponent(x.placeId)}">${esc(x.query)}</a></p>`).join('')}catch(e){}}
Store.load().then(l=>{leads=l;render();sync()}).catch(()=>alert('Saved data could not be read.'));
