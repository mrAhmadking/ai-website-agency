const fs=require('fs'),{same,day,merge}=require('./core.js');
const CITIES=[['New York','USA',40.7128,-74.006],['London','UK',51.5074,-.1278],['Toronto','Canada',43.6532,-79.3832],['Chicago','USA',41.8781,-87.6298],['Manchester','UK',53.4808,-2.2426],['Vancouver','Canada',49.2827,-123.1207],['Houston','USA',29.7604,-95.3698],['Birmingham','UK',52.4862,-1.8904],['Calgary','Canada',51.0447,-114.0719]];
const CATS=[['Dental clinic','amenity','dentist'],['Hospital','amenity','hospital'],['Hotel','tourism','hotel'],['Restaurant','amenity','restaurant'],['Salon','shop','hairdresser|beauty']];
const read=f=>fs.existsSync(f)?JSON.parse(fs.readFileSync(f)):[];
const save=(f,d)=>fs.writeFileSync(f,JSON.stringify(d,null,1));
const UA={'User-Agent':'ai-website-agency (github.com/mrAhmadking/ai-website-agency)'};
async function check(url,net){
 if(!url)return 'No website listed in OpenStreetMap';
 if(!/^https?:\/\//i.test(url))url='https://'+url;
 try{const r=await net(url,{headers:UA,signal:AbortSignal.timeout(15000)});
  if([401,403,429].includes(r.status))return 'Could not check (site blocks automated visits)';
  if(!r.ok)return `Possibly broken: HTTP ${r.status}`;
  const h=(await r.text()).slice(0,500000),s=[];
  if(r.url&&r.url.startsWith('http:'))s.push('no HTTPS');
  if(!/name=["']?viewport/i.test(h))s.push('no mobile viewport tag');
  const y=[...h.matchAll(/(?:©|&copy;|copyright)[^<]{0,20}?(20\d\d(?:\s*[-–]\s*20\d\d)?)/gi)].flatMap(m=>m[1].match(/20\d\d/g)).map(Number);
  if(y.length&&Math.max(...y)<=new Date().getFullYear()-3)s.push('old copyright year '+Math.max(...y));
  return s.length?'Possibly outdated: '+s.join(', '):'Loads, no warning signs found';
 }catch(e){return 'Possibly broken: did not load'}
}
async function run(net=fetch,wait=3000){
 let leads=read('leads.json'),left=50-leads.filter(l=>l.createdAt==day()).length,ok=0,errors=0;
 const n=Math.floor(Date.now()/864e5),fresh=[];
 for(let i=0;i<8&&fresh.length<left;i++){
  const k=(n*8+i)%45,[city,country,lat,lon]=CITIES[k%9],[category,key,val]=CATS[k%5];
  try{const q=`[out:json][timeout:60];nwr(around:10000,${lat},${lon})["${key}"~"^(${val})$"][name];out tags 400;`;
   const r=await net('https://overpass-api.de/api/interpreter',{method:'POST',headers:UA,body:new URLSearchParams({data:q}),signal:AbortSignal.timeout(70000)});
   if(!r.ok)throw new Error('HTTP '+r.status);
   const found=(await r.json()).elements.map(e=>{const t=e.tags;return {id:`osm-${e.type}-${e.id}`,name:t.name,category,city,country,
    email:t.email||t['contact:email']||'',phone:t.phone||t['contact:phone']||'',website:t.website||t['contact:website']||'',source:`https://www.openstreetmap.org/${e.type}/${e.id}`,createdAt:day()}})
    .sort((a,b)=>!!a.website-!!b.website);
   ok++;let took=0;
   for(const l of found){if(took>=10||fresh.length>=left)break;
    if([...leads,...fresh].some(x=>x.id==l.id||same(x,l)))continue;fresh.push(l);took++}
  }catch(e){errors++;console.error(`${category}, ${city}: ${e.message}`)}
  await new Promise(r=>setTimeout(r,wait));
 }
 for(const l of fresh)l.hint=await check(l.website,net);
 save('leads.json',[...leads,...fresh]);
 const gkey=process.env.GOOGLE_PLACES_KEY;
 if(gkey){const ids=read('google-ids.json');
  for(let i=0;i<5;i++){const k=(n*5+i)%45,[city,country]=CITIES[k%9],query=`${CATS[k%5][0]} in ${city}, ${country}`;
   try{const r=await net('https://places.googleapis.com/v1/places:searchText',{method:'POST',headers:{'Content-Type':'application/json','X-Goog-Api-Key':gkey,'X-Goog-FieldMask':'places.id'},body:JSON.stringify({textQuery:query,pageSize:10}),signal:AbortSignal.timeout(20000)});
    if(!r.ok)throw new Error('HTTP '+r.status);
    for(const p of (await r.json()).places||[])if(!ids.some(x=>x.placeId==p.id))ids.push({placeId:p.id,query,found:day()});
   }catch(e){console.error('Google: '+e.message);break}}
  save('google-ids.json',ids)}
 console.log(`Added ${fresh.length} leads. Queries ok ${ok}, failed ${errors}.`);
 if(!ok&&errors)process.exitCode=1;
 return fresh;
}
module.exports={run,check};
if(require.main===module)run();
