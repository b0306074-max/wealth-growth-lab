const sim=require('./engine'),demo=require('./config'),assert=require('node:assert/strict')
const near=(a,b)=>assert.ok(Math.abs(a-b)<1e-5,a+' != '+b)
const base={...demo,end:23,fee:0,ndx:10,sp:10,cpi:0,save:100}
const last=p=>sim({...base,...p}).last
const i=1.1**(1/12)-1
near(last({}).total,55000+5500*.1/i)
near(last({fee:1,save:0}).fund,54450)
near(last({ndx:0,sp:0}).total,116000)
near(last({seedMix:0,flowMix:0,sp:0}).profit,0)
near(last({seedMix:100,flowMix:100,sp:0}).total,last({}).total)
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

const separate=last({seedMix:100,flowMix:0,sp:0})
near(separate.ndxValue,55000)
near(separate.spValue,66000)
near(separate.paidN,50000)
near(separate.paidS,66000)
const drift=last({seedMix:50,save:0,sp:0,initial:80})
near(drift.ndxValue,22000)
near(drift.spValue,20000)
near(drift.cash,76000)
const growth=[{from:23,to:24,factor:1.5}]
near(last({growth,raise:5,end:25}).salary,10000*1.075**2*1.05)
near(last({growth,raise:5,age:25,end:26}).salary,10000*1.075**2*1.05**2)
const saving=[{from:23,to:23,factor:2}]
near(last({saving,save:80}).buy,5800)
near(last({saving,save:80,end:24}).buy,(10609-4500)*.8)
near(last({saving:[{from:23,to:23,factor:0}]}).buy,0)
const sale=last({salary:0,cost:1000,ndx:0,sp:0,seedMix:75})
near(sale.ndxValue,28500)
near(sale.spValue,9500)
for(const row of sim({...demo,start:24,flowMix:10,seedMix:70}).rows){
  near(row.total,row.cash+row.ndxValue+row.spValue)
  near(row.ndxValue,row.paidN+row.profitN-row.drawnN)
  near(row.spValue,row.paidS+row.profitS-row.drawnS)
}
