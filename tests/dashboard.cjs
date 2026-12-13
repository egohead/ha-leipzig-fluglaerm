const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const source = fs.readFileSync('custom_components/leipzig_fluglaerm/dashboard.js','utf8');
const context = { HTMLElement:class {}, customElements:{get:()=>true} };
const {night,dayKey,hour}=vm.runInNewContext(source+'\n;({night,dayKey,hour})',context);
const now = new Date('2026-12-13T21:30:00Z');
const days = {
  '2026-12-12':{events:[['21:59:59',70],['22:00:00',60]]},
  '2026-12-13':{events:[['05:59:59',61],['06:00:00',80],['22:09:00',51]]},
};
assert.equal(night(days,now).events.length,2);
assert.equal(night(days,new Date('2026-12-14T01:00Z')).events.length,2);
assert.equal(night({},now).events,null);
assert.equal(dayKey(-1,new Date('2026-03-29T22:15Z')),'2026-03-29');
assert.equal(hour(new Date('2026-12-13T23:10Z')),0);
const {hoursOf,draft}=vm.runInNewContext('({hoursOf,draft})',context);
const slots=hoursOf({events:[['06:00:00',70],['22:01:00',61],['22:30:00',61]]},[70,60]);
assert.equal(slots[6].flag,false);
assert.equal(slots[22].flag,true);
const mail=decodeURIComponent(draft({name:'Lindenthal',code:'055'},'2026-12-13',slots[22]));
for(const field of ['flsb@smil.sachsen.de','13.12.2026','22:01:00, 22:30:00','61 dB(A)','StatNr=055']) assert(mail.includes(field));
