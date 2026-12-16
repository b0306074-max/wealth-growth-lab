const sim=require('./engine'),demo=require('./config'),assert=require('node:assert/strict')
const near=(a,b)=>assert.ok(Math.abs(a-b)<1e-5,a+' != '+b)
const base={...demo,end:23,fee:0,ndx:10,sp:10,cpi:0,save:100}
const last=p=>sim({...base,...p}).last
const i=1.1**(1/12)-1
near(last({}).total,55000+5500*.1/i)
near(last({fee:1,save:0}).fund,54450)
near(last({ndx:0,sp:0}).total,116000)
near(last({mix:0,sp:0}).profit,0)
near(last({mix:100,sp:0}).total,last({}).total)
near(last({period:1}).salary,11330)
near(last({period:1,cap:11000}).salary,11000)
near(last({period:0}).salary,10300)
near(last({cpi:5}).expense,4725)
near(last({cpi:5,link:false,living:0}).expense,4500)
near(last({cpi:5}).real,last({cpi:5}).total/1.05)
near(last({start:23,seed:0}).total,-54000)
near(last({start:23,seed:0}).salary,10000)
assert.equal(sim({...base,seed:994500,ndx:0,sp:0}).hits[0],265)
for(const p of [demo,{...demo,start:28},{...demo,ndx:-10,initial:35},{...demo,cost:30000}]){
 for(const r of sim(p).rows)near(r.total,r.cash+r.paid+r.profit-r.drawn)
}
console.log('OK',sim(demo).last)
