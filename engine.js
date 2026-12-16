function simulate(p){
  const rows=[], hits=[null,null,null], weight=p.mix/100
  const monthly=r=>(1+r/100)**(1/12)
  const factor=(weight*monthly(p.ndx)+(1-weight)*monthly(p.sp))*(1-p.fee/100)**(1/12)
  let paid=p.seed*p.initial/100, fund=paid, cash=p.seed-paid, profit=0, drawn=0, gap=false
  for(let m=0;m<=(p.end-p.age)*12;m++){
    const age=p.age+m/12, total=cash+fund, price=monthly(p.cpi)**m
    ;[1e6,5e6,1e7].forEach((goal,i)=>{if(total>=goal-1e-7) hits[i]??=p.age*12+m})
    const years=Math.floor(m/12)+p.age-p.start
    const salary=years<0?0:Math.min(p.cap||Infinity,p.salary*(1+p.raise/100)**years*(1+p.bonus/100)**(p.period?Math.floor(years/p.period):0))
    const expense=p.cost*monthly(p.link?p.cpi:p.living)**m
    const surplus=salary-expense
    const buy=Math.max(0,surplus+Math.min(cash,0))*p.save/100
    if(m%12===0) rows.push({age,total,real:total/price,paid,profit,salary,actual:salary/price,expense,buy,cash,fund,drawn})
    if(m===(p.end-p.age)*12) break
    profit+=fund*(factor-1)
    fund=fund*factor+buy
    paid+=buy
    cash+=surplus-buy
    const sell=Math.min(fund,Math.max(0,-cash))
    fund-=sell
    cash+=sell
    drawn+=sell
    if(cash<-.005) gap=true
  }
  return {rows,hits,gap,last:rows.at(-1)}
}
if(typeof module!=='undefined') module.exports=simulate
