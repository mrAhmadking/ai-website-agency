const a=require('assert'),c=require('./core.js');
let r=c.importCSV('name,city,email,phone,status\n"A, ""B""",York,a@x.com,+44 1,broken\n',[]);
a.equal(r.added,1);a.equal(r.list[0].name,'A, "B"');a.equal(r.list[0].status,'unchecked');
const back=c.importCSV(c.toCSV(r.list),[]).list[0];a.equal(back.phone,'+44 1');a.equal(back.name,'A, "B"');
r=c.importCSV('name,email,doNotContact\nZ,A@X.com,yes',r.list);a.equal(r.skipped,1);a.equal(r.list[0].doNotContact,'yes');
a.throws(()=>c.importCSV('foo\n1',[]));
a.equal(c.merge([{id:'x',name:'N'}],[],['x']).added,0);
console.log('All tests passed');
