function coefficient(stages,age){
  return stages.find(s=>s.from<=age && age<=s.to)?.factor ?? 1
}

function simulate(p){
  const rows=[], hits=[null,null,null]
  const monthly=r=>(1+r/100)**(1/12)
  const fee=monthly(-p.fee)
  const seed=p.seed*p.initial/100
  const seedN=seed*p.seedMix/100
  const account=(initial,rate)=>({
    value:initial,paid:initial,profit:0,drawn:0,factor:monthly(rate)*fee
  })
  const n=account(seedN,p.ndx),s=account(seed-seedN,p.sp)
  function invest(a,buy){
    const gain=a.value*(a.factor-1)
    a.profit+=gain
    a.paid+=buy
    a.value+=gain+buy
  }
  let cash=p.seed-seed,gap=false,wage=p.salary
  // Reconstruct salary only. Past savings are already part of the starting assets.
  function anniversary(age){
    wage*=1+p.raise*coefficient(p.growth,age)/100
    if(p.period && (age-p.start)%p.period===0)wage*=1+p.bonus/100
  }
  for(let a=p.start+1;a<p.age;a++)anniversary(a)
  const months=(p.end-p.age)*12
  const inflation=monthly(p.cpi),living=monthly(p.link?p.cpi:p.living)
  let salary=0,ratio=0
  for(let m=0;m<=months;m++){
    const age=p.age+Math.floor(m/12)
    if(m%12===0){
      if(age>p.start)anniversary(age)
      salary=age<p.start?0:Math.min(p.cap||Infinity,wage)
      ratio=Math.min(100,Math.max(0,p.save*coefficient(p.saving,age)))
    }
    const fund=n.value+s.value,total=cash+fund
    ;[1e6,5e6,1e7].forEach((goal,i)=>{if(total>=goal-1e-7)hits[i]??=p.age*12+m})
    const expense=p.cost*living**m,surplus=salary-expense
    const buy=Math.max(0,surplus+Math.min(cash,0))*ratio/100
    const buyN=buy*p.flowMix/100,buyS=buy-buyN
    if(m%12===0){
      const price=inflation**m
      rows.push({age,total,real:total/price,paid:n.paid+s.paid,profit:n.profit+s.profit,
        salary,actual:salary/price,expense,buy,cash,fund,drawn:n.drawn+s.drawn,
        ndxValue:n.value,spValue:s.value,buyN,buyS,paidN:n.paid,paidS:s.paid,
        profitN:n.profit,profitS:s.profit,drawnN:n.drawn,drawnS:s.drawn,ratio})
    }
    if(m===months)break
    invest(n,buyN)
    invest(s,buyS)
    cash+=surplus-buy
    if(cash<0){
      const available=n.value+s.value
      const sell=Math.min(available,-cash)
      if(sell>0){
        const fraction=sell/available
        for(const a of [n,s]){
          a.drawn+=a.value*fraction
          a.value*=1-fraction
        }
        cash+=sell
      }
      if(cash<-.005)gap=true
    }
  }
  return {rows,hits,gap,last:rows.at(-1)}
}
if(typeof module!=='undefined') module.exports=simulate
