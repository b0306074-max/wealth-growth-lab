const timelineModel=typeof module!=='undefined'?require('./timeline'):Timeline
const shockModel=typeof module!=='undefined'?require('./shocks'):{scheduleEvents,marketFactors}
function coefficient(stages,age){
  return stages.find(s=>s.from<=age && age<=s.to)?.factor ?? 1
}
function simulate(p,history,book){
  const events=shockModel.scheduleEvents(p)
  const monthly=r=>(1+r/100)**(1/12)
  const savings=monthly(p.deposit??0)-1
  let earned=0
  const fee=monthly(-p.fee),inflation=monthly(p.cpi),living=monthly(p.link?p.cpi:p.living)
  const tracks=timelineModel.compile(p)
  const fxDefault=monthly(p.fx||0)
  let deflator=1
  const months=(p.end-p.age)*12,rows=[],hits=[null,null,null]
  const stats={marketSkipped:0,fxSkipped:0,blocked:0,redeployed:0,forced:0,liquidated:0,unfilled:0,extra:0,interest:0,shortfall:0,empty:null,dd:[0,0],marketDD:0}
  const split=events.some(e=>e.kind===0)
  const share=split?(p.overseas??50)/100:1
  const pockets=[0,1].map(()=>({values:[0,0],pending:[0,0]}))
  const sums=()=>pockets[0].values.map((x,i)=>x+pockets[1].values[i])
  const price=[1,1],peak=[1,1],paid=[0,0],profit=[0,0],drawn=[0,0],loans=[]
  let cash=p.seed,gap=false,wage=p.salary,salary=0,ratio=0,marketPeak=1
  function anniversary(age){
    wage*=1+p.raise*coefficient(p.growth,age)/100
    if(p.period && (age-p.start)%p.period===0)wage*=1+p.bonus/100
  }
  for(let a=p.start+1;a<p.age;a++)anniversary(a)
  const sum=a=>a[0]+a[1]
  const matches=(e,c)=>e.channel===2||e.channel===c
  let active=[],limits=[],freezes=[]
  function buy(amount,mix,retry=false){
    const filled=[0,0]
    if(!retry&&amount<=0)return filled
    for(let c=0;c<2;c++){
      const a=pockets[c]
      const target=retry?Math.min(sum(a.pending),Math.max(0,cash)):amount*(c?1-share:share)
      if(!target)continue
      const rules=limits.filter(e=>matches(e,c))
      // Pending purchases wait for the original restrictions to expire.
      if(retry&&rules.length)continue
      let allowed=target
      for(const e of rules){
        if(e.type==='close')allowed=0
        else allowed=Math.min(allowed,Math.max(0,e.amount-e.used))
      }
      for(const e of rules)e.used+=allowed
      const weight=retry?a.pending[0]/sum(a.pending):mix/100
      const first=retry?allowed*weight:allowed*mix/100
      for(let i=0;i<2;i++){
        const part=i?allowed-first:first
        // Frozen units stay frozen until expiry, even after selling the liquid portion.
        for(const e of freezes)if(matches(e,c)&&e.locked)e.locked[c][i]+=part*e.percent/100
        a.values[i]+=part
        paid[i]+=part;filled[i]+=part
        a.pending[i]=Math.max(0,a.pending[i]+(retry?-part:(target-allowed)*(i?1-weight:weight)))
      }
      cash-=allowed
      if(retry)stats.redeployed+=allowed
      else stats.blocked+=target-allowed
    }
    return filled
  }
  // Locked lots must remain invested even if another index is fully redeemed.
  function liquid(a,c,i){
    let locked=0
    for(const e of freezes)if(matches(e,c))locked=Math.max(locked,e.locked[c][i])
    return Math.max(0,a.values[i]-locked)
  }
  function redeem(a,i,v){
    a.values[i]-=v
    drawn[i]+=v
  }
  function raiseCash(a,c,amount){
    const free=a.values.map((_,i)=>liquid(a,c,i))
    const take=Math.min(amount,sum(free))
    if(take>0)for(let i=0;i<2;i++)redeem(a,i,free[i]*(take/sum(free)))
    cash+=take
    return take
  }
  function settle(t,prices){
    // Available amounts in real cents, rounded down only at the payment boundary.
    const balances=()=>[cash,...sums()].map(x=>x/prices)
    const available=()=>[cash,...[0,1].map(i=>sum(pockets.map((a,c)=>liquid(a,c,i))))]
      .map(v=>Math.max(0,Math.floor(v/prices*100+1e-6)))
    for(const tx of book.byMonth.get(t)||[]){
      const before=available()
      const err=book.check(tx,before)
      if(err)continue
      if(tx.sale)cash+=tx.price*prices
      else{
        cash-=tx.pay[0]/100*prices
        for(let i=0;i<2;i++){
          const free=pockets.map((a,c)=>liquid(a,c,i))
          if(!sum(free))continue
          const share=Math.min(1,tx.pay[i+1]/100*prices/sum(free))
          pockets.forEach((a,c)=>redeem(a,i,free[c]*share))
        }
        trimPending()
      }
    }
    book.snapshot(t,balances(),available(),loans.reduce((n,l)=>n+l.balance,0)/prices)
  }
  function trimPending(){
    const held=pockets.reduce((v,a)=>v+sum(a.pending),0)
    if(held>Math.max(0,cash))for(const a of pockets){
      a.pending=a.pending.map(v=>v*Math.max(0,cash)/held)
    }
  }
  for(let m=0;m<=months;m++){
    const age=p.age+Math.floor(m/12)
    active=events.filter(e=>e.begin<=m&&m<e.end)
    limits=active.filter(e=>['annual','limit','close'].includes(e.type))
    for(const e of limits)if(e.type!=='annual'||(m-e.begin)%12===0)e.used=0
    freezes=active.filter(e=>e.type==='freeze')
    if(!m){
      buy(p.seed*p.initial/100,p.seedMix)
      if(cash<.005)stats.empty=p.age*12
    }
    for(const e of freezes)if(!e.locked)e.locked=pockets.map(a=>a.values.map(v=>v*e.percent/100))
    if(m%12===0){
      if(age>p.start&&!active.some(e=>e.type==='stall'))anniversary(age)
      salary=age<p.start?0:Math.min(p.cap||Infinity,wage)
      ratio=Math.min(100,Math.max(0,p.save*coefficient(p.saving,age)))
    }
    const prices=tracks.cpi.length?deflator:inflation**m
    if(book)settle(p.age*12+m,prices)
    const [nv,sv]=sums(),fund=nv+sv
    const debt=loans.reduce((v,l)=>v+l.balance,0)
    const total=cash+fund-debt
    ;[1e6,5e6,1e7].forEach((goal,i)=>{if(total>=goal-1e-7)hits[i]??=p.age*12+m})
    const basic=p.cost*(p.link?prices:living**m)
    let income=salary,expense=basic,newDebt=0
    for(const e of active){
      if(e.kind!==2)continue
      if(e.type==='job'){income=0;continue}
      if(e.type==='stall')continue
      if(e.type==='cut'){income=Math.max(0,income-(e.relative?income*e.percent/100:e.amount));continue}
      if(!e.repeat&&m!==e.begin)continue
      const base=['loss','loan'].includes(e.type)?Math.max(0,total):basic
      const cost=e.relative?base*e.percent/100:e.amount
      if(e.type==='loan'){
        newDebt+=cost
        loans.push({balance:cost,rate:monthly(e.interest)-1,end:e.end})
      }else expense+=cost
    }
    const surplus=income-expense
    const row={age,earned,prices,total,real:total/prices,paid:sum(paid),profit:sum(profit),salary:income,
      actual:income/prices,expense,cash,fund,drawn:sum(drawn),ndxValue:nv,spValue:sv,
      paidN:paid[0],paidS:paid[1],profitN:profit[0],profitS:profit[1],drawnN:drawn[0],drawnS:drawn[1],ratio,debt}
    if(m%12===0)rows.push(row)
    if(m===months){
      row.buy=Math.max(0,surplus+Math.min(cash,0)-debt)*ratio/100
      row.fromSalary=row.buy
      row.buyN=row.buy*p.flowMix/100;row.buyS=row.buy-row.buyN
      break
    }
    const credited=Math.max(0,cash)*savings
    cash+=credited
    earned+=credited
    deflator*=tracks.cpi[m]??inflation
    const {factors,pause,fxShock,marketSkipped,fxSkipped}=shockModel.marketFactors(p,active,m,history,tracks.market[m],tracks.fx[m])
    if(marketSkipped)stats.marketSkipped++
    if(fxSkipped)stats.fxSkipped++
    const conversion=tracks.fx[m]??fxShock??fxDefault
    factors[0]*=conversion
    factors[1]*=conversion
    for(let i=0;i<2;i++){
      price[i]*=factors[i]
      peak[i]=Math.max(peak[i],price[i])
      stats.dd[i]=Math.max(stats.dd[i],1-price[i]/peak[i])
      for(const e of freezes)for(const locked of e.locked)locked[i]*=factors[i]*fee
      for(const a of pockets){
        const gain=a.values[i]*(factors[i]*fee-1)
        a.values[i]+=gain;profit[i]+=gain
      }
    }
    const index=(price[0]*p.flowMix+price[1]*(100-p.flowMix))/100
    marketPeak=Math.max(marketPeak,index)
    const dd=Math.max(0,1-index/marketPeak)
    stats.marketDD=Math.max(stats.marketDD,dd)
    const accessible=pockets.map((a,c)=>{
      const force=active.reduce((n,e)=>e.type==='force'&&matches(e,c)&&e.begin===m?Math.max(n,e.percent/100):n,0)
      const request=force*sum(a.values)
      const sold=raiseCash(a,c,request)
      stats.unfilled+=request-sold
      stats.forced+=sold
      return liquid(a,c,0)+liquid(a,c,1)
    })
    let interest=0
    for(const l of loans)if(m<l.end){
      const charge=l.balance*l.rate
      l.balance+=charge;interest+=charge
    }
    stats.interest+=interest
    const budget=Math.max(0,surplus+Math.min(cash,0))
    cash+=surplus
    let repaid=0
    for(const l of loans){
      const pay=Math.min(l.balance,budget-repaid,Math.max(0,cash))
      l.balance-=pay;cash-=pay;repaid+=pay
    }
    if(cash<.005&&stats.empty===null)stats.empty=p.age*12+m+1
    if(cash<0){
      const available=accessible
      const need=Math.min(-cash,sum(available))
      if(need>0){
        const fraction=need/sum(available)
        pockets.forEach((a,c)=>{stats.liquidated+=raiseCash(a,c,available[c]*fraction)})
      }
    }
    if(cash<-.005)gap=true
    stats.shortfall=Math.max(stats.shortfall,-cash)
    trimPending()
    const planned=pause||age<p.start?0:Math.max(0,budget-repaid)*ratio/100
    const regular=buy(Math.min(planned,Math.max(0,cash)),p.flowMix)
    const retry=p.reinvest&&!pause?buy(0,0,true):[0,0]
    let extra=0
    if(!pause)for(const e of active){
      if(e.kind===1&&e.policy==='extra'&&dd*100+1e-9>=e.threshold)extra=Math.max(extra,e.extra)
    }
    const free=Math.max(0,cash-sum(pockets[0].pending)-sum(pockets[1].pending))
    const added=buy(Math.min(extra,free),p.flowMix)
    stats.extra+=sum(added)
    row.fromSalary=sum(regular)
    row.buyN=regular[0]+retry[0]+added[0]
    row.buyS=regular[1]+retry[1]+added[1]
    row.buy=row.buyN+row.buyS
    if(cash<.005&&stats.empty===null)stats.empty=p.age*12+m+1
    if(history?.audit){
      const net=cash+sum(sums())-loans.reduce((v,l)=>v+l.balance,0)
      history.audit({m,income,expense,fromSalary:row.fromSalary,net,expected:total+credited+surplus-newDebt-interest+sum(profit)-row.profit,cash})
    }
  }
  return {rows,hits,gap,last:rows.at(-1),stats}
}
if(typeof module!=='undefined')module.exports=simulate
