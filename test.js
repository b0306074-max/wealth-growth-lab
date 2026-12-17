const sim=require('./engine'),demo=require('./config'),assert=require('node:assert/strict')
const near=(a,b)=>assert.ok(Math.abs(a-b)<1e-5,a+' != '+b)
const base={...demo,age:22,start:22,end:23,fee:0,ndx:10,sp:10,cpi:0,save:100}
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

const flat={...demo,age:22,start:22,end:23,seed:10000,initial:100,salary:0,cost:0,
  raise:0,cpi:0,ndx:0,sp:0,fee:0,save:100,seedMix:60,flowMix:50,overseas:100}
const event=(type,props={})=>({type,age:22,months:12,channel:2,enabled:true,...props})
function check(changes,...events){
  const adapter=(m,rates)=>rates.map(r=>(1+r/100)**(1/12))
  adapter.audit=({net,expected})=>near(net,expected)
  const p={...flat,...changes,events}
  const r=sim(p,adapter)
  for(const a of r.rows){
    near(a.total,a.cash+a.paid+a.profit-a.drawn-a.debt)
    assert(a.ndxValue>=-1e-7&&a.spValue>=-1e-7)
  }
  return r
}
assert.deepEqual(sim({...demo,events:[event('job',{enabled:false})]}),sim(demo))
assert.deepEqual([demo.age,demo.start,demo.ndx,demo.sp],[20,25,14.5,10.5])
const capped=check({salary:1000,end:24},event('annual',{amount:12000,permanent:true}))
near(capped.last.fund,24000)
near(capped.last.cash,10000)
near(capped.stats.blocked,10000)
const local=check({salary:1000,overseas:50},event('close',{channel:0}),event('limit',{amount:200,channel:1}))
near(local.last.fund,2400);near(local.last.cash,19600)
const release=check({salary:1000,reinvest:true},event('close',{months:6}))
near(release.stats.redeployed,16000)
near(release.last.cash,0)
near(check({cost:1000,reinvest:true},event('close',{months:6})).last.total,-2000)
const crash=event('crash',{n:-50,s:-25})
const drop=check({},crash)
near(drop.last.total,6000);near(drop.stats.dd[0],.5);near(drop.stats.marketDD,.375)
near(check({},crash,event('fx',{n:-10,s:-10})).last.total,5400)
near(check({},event('bear',{n:-20,s:-10})).last.total,8400)
near(check({ndx:20,sp:20},event('flat')).last.total,10000)
near(check({end:24},crash,event('recover',{age:23,n:20,s:10})).last.total,6900)
near(check({salary:100},event('lower',{policy:'pause'})).last.cash,1200)
const more=check({initial:50},{...crash,policy:'extra',threshold:20,extra:3000})
near(more.stats.extra,5000);near(more.last.total,8000)
const locked=check({cost:100},event('freeze'),event('force',{percent:80}))
near(locked.stats.forced,0);near(locked.stats.unfilled,8000)
near(locked.stats.shortfall,1200);near(locked.last.total,8800)
near(check({},event('force',{percent:30})).stats.forced,3000)
near(check({salary:1000},event('job',{months:3})).last.total,19000)
near(check({salary:1000},event('cut',{relative:true,percent:20})).last.total,19600)
near(check({salary:1000,raise:10,end:24},event('stall',{age:23})).last.total,34000)
near(check({},event('loan',{amount:10000,interest:10})).last.total,-1000)
near(check({},event('loss',{relative:true,percent:50})).last.total,5000)
const compound=check({cost:1000},crash,event('freeze',{percent:100}),event('spend',{amount:5000}))
near(compound.last.total,-11000);near(compound.stats.shortfall,17000)
const wipe=check({cost:1000},event('crash',{n:-100,s:-100}),event('job'))
near(wipe.last.fund,0);near(wipe.last.total,-12000)


const partial=check({cost:1000},event('freeze',{percent:50}))
near(partial.last.fund,5000)
near(partial.last.cash,-7000)
near(partial.stats.liquidated,5000)

const monthlyLimit=check({salary:1000,seed:0},event('limit',{amount:300}))
near(monthlyLimit.stats.blocked,8400)
near(monthlyLimit.last.fund,3600)
near(check({salary:1000},{...crash,policy:'extra',threshold:0},event('flat',{policy:'pause'})).stats.extra,0)
near(check({salary:0},event('force',{percent:25}),event('force',{percent:40})).stats.forced,4000)
near(check({salary:1000},event('family',{repeat:true,amount:400})).last.total,17200)
near(check({salary:1000},event('loan',{amount:5000,interest:0})).last.debt,0)
near(check({salary:1000},event('loan',{amount:5000,interest:0})).last.total,17000)
near(check({salary:500,overseas:50},event('annual',{channel:0,amount:2000}),event('limit',{channel:1,amount:500}),event('job',{months:3}),crash).last.total,10000-(2000+500)*(.6*.5+.4*.25)+9*500)

console.log('Stress cases and monthly conservation passed')

const timeline=require('./timeline')
const clip=(track,year,age,len=180)=>({track,src:year*12,at:age*12,len})
const block=clip('market',2000,25)
const path={...demo,age:22,start:22,end:60,seed:100000,fee:0,salary:0,cost:0,initial:100,seedMix:60,ndx:9,sp:6,cpi:2}
const flatPath=sim(path)
assert.deepEqual(sim({...path,clips:[]}),flatPath)
const withBlock=sim({...path,clips:[block]})
const mapped=timeline.compile({...path,clips:[block]})
assert.equal(mapped.market.filter(Boolean).length,180)
assert.equal(mapped.market[35],undefined)
assert.equal(mapped.market[216],undefined)
assert.deepEqual(withBlock.rows.slice(0,4),flatPath.rows.slice(0,4))
for(const [i,k] of ['ndxValue','spValue'].entries()){
  const gross=1+timeline.series(block,i).total
  near(withBlock.rows[18][k]/flatPath.rows[3][k],gross)
  near(withBlock.rows[19][k]/withBlock.rows[18][k],i?1.06:1.09)
  const later=sim({...path,clips:[clip('market',2000,30)]})
  near(later.rows[8][k],flatPath.rows[8][k])
  near(later.rows[23][k]/later.rows[8][k],gross)
  const twice=sim({...path,clips:[block,clip('market',2000,40)]})
  near(twice.rows[33][k]/twice.rows[3][k],gross**2)
}
const pair=[clip('market',2000,25,60),clip('market',2005,30,120)]
assert.deepEqual(sim({...path,clips:pair}),withBlock)
assert(timeline.issue(clip('market',2001,27),[block]))
assert(timeline.issue(clip('market',1995,22)))
assert.equal(timeline.clean([block,block]).length,1)
const cpiClip=clip('cpi',2000,25),fxClip=clip('fx',2000,25)
const all=sim({...path,clips:[block,cpiClip,fxClip]})
const onlyCPI=sim({...path,clips:[cpiClip]})
const fxGrowth=1+timeline.series(fxClip).total
near(onlyCPI.last.total,flatPath.last.total)
near(onlyCPI.last.real,flatPath.last.total/(1.02**23*(1+timeline.series(cpiClip).total)))
near(all.last.total/withBlock.last.total,fxGrowth)
near(all.last.real/onlyCPI.last.real,all.last.total/flatPath.last.total)
near(sim({...path,fx:2,clips:[fxClip]}).last.total/flatPath.last.total,1.02**23*fxGrowth)
near(sim({...path,initial:0,clips:[block,fxClip]}).last.total,path.seed)
const shorter=sim({...path,end:30,clips:[block]})
near(shorter.last.total,withBlock.rows[8].total)
const shifted=timeline.compile({...path,age:31,clips:[block]})
assert.deepEqual(shifted.market[0],mapped.market[108])
const invest={...path,salary:4000,raise:0,period:0,cost:0,flowMix:70,save:100,clips:[block,fxClip,cpiClip]}
const series=timeline.compile(invest)
let nd=60000,sp=40000
for(let m=0;m<456;m++){
  const [a,b]=series.market[m]??[1.09**(1/12),1.06**(1/12)]
  nd=nd*a*(series.fx[m]??1)+2800
  sp=sp*b*(series.fx[m]??1)+1200
}
const invested=sim(invest)
near(invested.last.total,nd+sp)
for(const r of invested.rows)near(r.total,r.cash+r.paid+r.profit-r.drawn-r.debt)
for(const [i,expected] of [25.88,25.02].entries()){
  const actual=timeline.series(clip('market',2024,22,12),i).total
  assert.equal((actual*100).toFixed(2),String(expected))
}
for(const [key,source] of Object.entries(timeline.data)){
  for(const item of source.rows){
    assert.equal(Array.isArray(item),key==='market')
    assert([item].flat().every(v=>Number.isFinite(v)&&v>0))
  }
}
console.log('Timeline mapping, fees, currency, real value and monthly cash flows passed')
// Isolate units and timing from spending decisions.
const firstFive=sim({...demo,cost:0,end:25})
near(firstFive.last.ndxValue,30000*(1.145*.998)**5)
near(firstFive.last.spValue,20000*(1.105*.998)**5)
near(firstFive.last.paid,50000)
near(firstFive.last.salary,10000)
near(firstFive.last.real,firstFive.last.total/1.02**5)
near(firstFive.last.actual,10000/1.02**5)
const noCosts=sim({...demo,age:20,start:25,end:26,cost:0,fee:0,save:0})
near(noCosts.last.cash,120000)
near(noCosts.last.salary,10300)
near(noCosts.last.total,30000*1.145**6+20000*1.105**6+120000)
const direct=sim({...demo,start:20,age:25,end:26,cost:0,save:0})
near(direct.rows[0].salary,10000*1.03**5*1.10)
const book=[]
const observe=(_m,rates)=>rates.map(x=>(1+x/100)**(1/12))
observe.audit=entry=>{near(entry.net,entry.expected);book.push(entry)}
const standard=sim(demo,observe)
assert.equal(book.length,420)
assert(book.slice(0,60).every(m=>m.income===0&&m.fromSalary===0))
assert.equal(book[60].income,10000)
near(book[72].income,10300)
near(standard.rows[5].total,-230335.3750268251)
near(standard.rows[5].expense,4500*1.02**5)
const firstBuy=book.find(m=>m.fromSalary>0)
console.log('First salary investment, month offset',firstBuy.m,'amount',firstBuy.fromSalary)
assert.equal(firstBuy.m,103)
near(firstBuy.fromSalary,1293.902192958226)
near(standard.last.total,22413338.68998051)
near(standard.last.real,11207288.252564544)
for(const r of standard.rows){
  near(r.real,r.total/r.prices)
  near(r.actual,r.salary/r.prices)
  near(r.prices,1.02**(r.age-20))
  near(r.total,r.cash+r.paid+r.profit-r.drawn-r.debt)
}
const reference={...demo,link:false,living:1}
const uninflated=sim({...reference,cpi:0})
for(const r of sim({...reference,cpi:7}).rows){
  const ref=uninflated.rows[r.age-reference.age]
  near(r.total,ref.total)
  near(r.salary,ref.salary)
  near(r.expense,ref.expense)
  near(r.real,ref.total/1.07**(r.age-reference.age))
}
const stressYear={...flat,fee:1,fx:5,ndx:12,sp:8,cpi:3}
near(sim(stressYear).last.total,(6000*1.12+4000*1.08)*1.05*.99)
const observedYear={...stressYear,clips:['market','fx','cpi'].map(k=>clip(k,2024,22,12))}
const observedOnly=sim(observedYear)
const simultaneous=sim({...observedYear,events:[crash,event('bear'),event('fx',{n:-50,s:-50})]})
assert.deepEqual(simultaneous.rows,observedOnly.rows)
assert.equal(simultaneous.stats.marketSkipped,12)
assert.equal(simultaneous.stats.fxSkipped,1)
const historicalGross=(k,i=0)=>1+timeline.series(clip(k,2024,22,12),i).total
near(observedOnly.last.total,(6000*historicalGross('market')+4000*historicalGross('market',1))*historicalGross('fx')*.99)
near(observedOnly.last.real,observedOnly.last.total/historicalGross('cpi'))
near(sim({...observedYear,ndx:30,sp:-20,cpi:-5,fx:20}).last.real,observedOnly.last.real)
near(sim({...observedYear,events:[event('job')],salary:10000}).last.total,observedOnly.last.total)
const pauseRun=sim({...observedYear,salary:1000,events:[{...crash,policy:'pause'}]})
near(pauseRun.last.fund,observedOnly.last.fund)
near(pauseRun.last.cash,12000)
near(sim({...flat,clips:[clip('market',2024,22,12)],events:[event('fx',{n:-10})]}).last.total,
  (6000*historicalGross('market')+4000*historicalGross('market',1))*.9)
near(sim({...flat,clips:[clip('fx',2024,22,12)],events:[crash]}).last.total,6000*historicalGross('fx'))
near(sim({...flat,fx:12,events:[event('fx',{n:-10})]}).last.total,10000*.9*1.12**(11/12))
console.log('Age, gross return, fee, deflator, cash flow and overlap checks passed')

{
  const {replay}=require('./ledger')
  const p={...base,seed:100000,initial:60,seedMix:50,cost:0,salary:0,deposit:4,ndx:10,sp:6,fee:0,cpi:0}
  const at=22*12,end=at+12
  const purchase={item:'car',id:1,t:at,price:30000,pay:[1000000,1000000,1000000]}
  const sale={item:'car',id:2,t:at+6,price:30000,sale:true,source:1}
  const normal=replay(p,[]),run=replay(p,[purchase])
  near(sim(p).last.earned,1600)
  near(normal.months.get(end).net,sim(p).last.total)
  near(run.months.get(at).net,100000)
  near(normal.months.get(end).net-run.months.get(end).net,2000)
  const both=replay(p,[sale,purchase])
  assert.ok(both.months.get(at+5).owned.has('car'))
  assert.ok(!both.months.get(at+6).owned.size)
  near(both.months.get(end).net-run.months.get(end).net,30000*(Math.sqrt(1.04)-1))
  assert.ok(replay(p,[sale]).report.get(2).error)
  const moved=replay(p,[{...purchase,t:at+6}])
  near(normal.months.get(end).net-moved.months.get(end).net,10000*([1.04,1.10,1.06].reduce((s,x)=>s+Math.sqrt(x),0)-3))
  const high={...p,cpi:5}
  const late=replay(high,[{...purchase,t:end}]).months.get(end)
  near(late.net,sim(high).last.real)
  near(late.balances[1],33000/1.05-10000)
  const locked={...p,events:[event('freeze',{percent:75})]}
  const rejected=replay(locked,[purchase])
  assert.ok(rejected.report.get(1).error)
  near(rejected.months.get(end).net,sim(locked).last.real)
  const twice=replay(locked,[{...purchase,price:7500,pay:[0,750000,0]},
    {...purchase,item:'other',id:2,price:1,pay:[0,100,0]}])
  assert.ok(twice.report.get(2).error)
  near(twice.months.get(at).free[1],0)
  near(twice.months.get(at).free[2],750000)
  near(twice.months.get(end).balances[1],22500*1.10)
  const closed={...p,events:[event('close')]}
  near(sim(closed).last.cash,104000)
  near(sim({...p,seed:0,cost:100}).last.cash,-1200)
  assert.ok(replay({...p,seed:0},[purchase]).report.get(1).error)
  const long={...p,end:52,clips:[block],events:[event('crash',{age:25})]}
  const startTrade={...purchase,pay:[0,3000000,0]}
  const actual=replay(long,[startTrade]).months.get(52*12)
  near(actual.balances[1],0)
  near(actual.balances[2],sim(long).last.spValue)
  near(actual.net,actual.balances[0]+actual.balances[2]+30000)
  console.log('Savings, monthly settlement, restricted redemption, real net worth and 30-year replay passed')
}
