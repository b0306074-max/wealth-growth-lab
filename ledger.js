// Purchases use integer cents at starting purchasing power. Dates are absolute age in months.
const Spending=(()=>{
  const sum=a=>a.reduce((n,x)=>n+x,0)
  function split(total,limits){
    return limits.map(cap=>{
      const n=Math.min(total,cap)
      total-=n
      return n
    })
  }
  function replay(p,orders){
    const owned=new Map(),byMonth=new Map(),months=new Map(),report=new Map()
    for(const tx of orders){
      if(!byMonth.has(tx.t))byMonth.set(tx.t,[])
      byMonth.get(tx.t).push(tx)
      report.set(tx.id,{error:'不在推演区间'})
    }
    const book={byMonth,
      check(tx,before){
        const item=owned.get(tx.item)
        let error=''
        if(tx.sale){
          if(!item||item.id!==tx.source||item.price!==tx.price)error='原购买未生效或已出售'
          else owned.delete(tx.item)
        }else{
          const total=tx.price*100
          if(tx.legacy&&!tx.pay){
            tx.pay=split(total,before)
            tx.pay[0]+=total-sum(tx.pay)
          }
          const a=tx.pay
          if(item)error='该月已持有'
          else if(!Array.isArray(a)||a.length!==3||!a.every(n=>Number.isSafeInteger(n)&&n>=0)||sum(a)!==total)error='支付金额不符'
          else if(a.some((n,i)=>n>before[i]))error='资金不足或持仓受限'
          else owned.set(tx.item,tx)
        }
        report.set(tx.id,{error,before})
        return error
      },
      snapshot(t,balances,free,debt){
        const physical=sum([...owned.values()].map(tx=>tx.price))
        months.set(t,{balances,free,debt,owned:new Map(owned),physical,net:sum(balances)+physical-debt})
      }
    }
    const run=typeof module==='undefined'?simulate:require('./engine')
    run(p,null,book)
    return {months,report}
  }
  return {replay,split,sum}
})()
if(typeof module!=='undefined')module.exports=Spending
