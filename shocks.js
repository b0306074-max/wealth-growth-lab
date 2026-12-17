const categories=['政治冲击','金融冲击','生活冲击']
const channels=['境外','场内','全部渠道']
const types={
 annual:[0,'年度投资限额'],limit:[0,'月度购买限额'],close:[0,'渠道关闭'],freeze:[0,'冻结或限制卖出'],force:[0,'强制出售'],
 crash:[1,'巨大回撤'],bear:[1,'持续熊市'],flat:[1,'长期横盘'],lower:[1,'收益率下降'],fx:[1,'汇率冲击'],recover:[1,'市场恢复'],
 job:[2,'失业与收入中断'],cut:[2,'降薪'],stall:[2,'暂停调薪与升职'],ill:[2,'疾病、事故与灾害'],family:[2,'家庭负担'],spend:[2,'非计划消费'],loss:[2,'赌博、投机或诈骗损失'],habit:[2,'消费习惯恶化'],loan:[2,'新增债务与利息']
}
function cleanEvent(raw={}){
  const type=Object.hasOwn(types,raw.type)?raw.type:'annual'
  const num=(k,d,min,max)=>Math.max(min,Math.min(max,Number.isFinite(raw[k])?raw[k]:d))
  const rate=['bear','lower','recover'].includes(type)
  return {type,name:String(raw.name||types[type][1]).slice(0,40),enabled:raw.enabled===true,
    age:Math.round(num('age',30,0,100)),months:Math.round(num('months',12,1,1200)),
    permanent:raw.permanent===true,channel:Math.round(num('channel',type==='annual'?0:type==='limit'?1:2,0,2)),
    amount:num('amount',10000,0,1e10),percent:num('percent',type==='freeze'?100:30,0,100),
    relative:raw.relative===true,repeat:raw.repeat===true,interest:num('interest',5,0,100),
    n:num('n',rate?(type==='bear'?-20:type==='recover'?12:2):-30,rate?-99:-100,100),
    s:type==='fx'?num('n',-30,-100,100):num('s',rate?(type==='bear'?-15:type==='recover'?10:3):-20,rate?-99:-100,100),
    policy:['pause','extra'].includes(raw.policy)?raw.policy:'normal',
    threshold:num('threshold',15,0,100),extra:num('extra',1000,0,1e9)}
}
function scheduleEvents(p){
  return (p.events||[]).filter(e=>e?.enabled).map(raw=>{
    const e=cleanEvent(raw),begin=(e.age-p.age)*12
    return {...e,kind:types[e.type][0],begin,end:e.permanent?Infinity:begin+e.months,used:0}
  }).filter(e=>e.begin>=0&&(e.begin<(p.end-p.age)*12||e.type==='freeze'&&e.begin===(p.end-p.age)*12))
}
// Exogenous market factors. A historical adapter may replace the two monthly gross factors.
function marketFactors(p,events,m,history,observed,historicalFX){
  let rates=[p.ndx,p.sp],multipliers=[1,1],pause=false
  let fxShock,marketSkipped=false,fxSkipped=false
  for(const e of events){
    if(e.kind!==1)continue
    if(e.policy==='pause')pause=true
    // Orders may change during observed months, but the price path is authoritative.
    if(e.type==='fx'){
      if(e.begin===m){
        if(historicalFX!=null)fxSkipped=true
        else fxShock=1+e.n/100
      }
      continue
    }
    if(observed){
      if(e.type!=='crash'||e.begin===m)marketSkipped=true
      continue
    }
    if(['bear','flat','lower','recover'].includes(e.type)){
      rates=e.type==='flat'?[0,0]:[e.n,e.s]
    }else if(e.begin===m){
      multipliers[0]*=1+e.n/100
      multipliers[1]*=1+e.s/100
    }
  }
  const gross=observed??(history?history(m,rates):rates.map(x=>(1+x/100)**(1/12)))
  return {pause,fxShock,marketSkipped,fxSkipped,factors:gross.map((x,i)=>x*multipliers[i])}
}
if(typeof module!=='undefined')module.exports={scheduleEvents,marketFactors,cleanEvent,types}
