const splits={seedMix:'初始资金配置',flowMix:'后续定投配置'}
const groups={growth:'名义工资增长系数',saving:'结余投资系数'}
const indices=['纳斯达克 100','标普 500']
const evidence=(title,body)=>'<details class="evidence"><summary>'+title+'</summary><p>'+body+'</p>'+(['指数回报与回撤','通胀与实际购买力','定投与滚动收益'].includes(title)?'<a href="#research5">查看月度数据与来源 ↗</a>':'<p>待核验 · 数据来源、样本期、均值、中位数、分位数与极端情况尚未录入。</p>')+'</details>'
const clamp=(v,min,max)=>Math.min(max,Math.max(min,v))
const pct=v=>+v.toFixed(2)
function normalize(source={}){
  const p=structuredClone(demo)
  p.clips=Timeline.clean(source.clips)
  p.events=Array.isArray(source.events)?source.events.filter(Boolean).map(cleanEvent):[]
  p.reinvest=source.reinvest===true
  if(Number.isFinite(source.overseas))p.overseas=clamp(source.overseas,0,100)
  for(const [k,,v,min,max,u] of inputs){
    const value=Number.isFinite(source[k])?source[k]:v
    p[k]=clamp(u==='%'?pct(value):Math.round(value),min,max)
  }
  p.end=Math.max(p.age+1,p.end)
  p.link=source.link!==false
  for(const k in splits){
    const v=source[k]??source.mix
    if(Number.isFinite(v))p[k]=clamp(pct(v),0,100)
  }
  for(const k in groups){
    if(!Array.isArray(source[k]))continue
    for(const s of source[k]){
      if(!s||![s.from,s.to].every(Number.isInteger)||s.from<14||s.to>100||s.to<s.from||
        !Number.isFinite(s.factor)||p[k].some(a=>a.from<=s.to&&a.to>=s.from))continue
      p[k].push({from:s.from,to:s.to,factor:clamp(pct(s.factor),0,5)})
    }
    p[k].sort((a,b)=>a.from-b.from)
  }
  return p
}
function splitCard(k){
  const totalKey=k==='seedMix'?'initial':'save'
  const id=k==='seedMix'?0:2
  return '<article id="panel'+id+'"><div class="row"><h2>'+splits[k]+'</h2><b id="'+k+'Sum"></b></div>'+
    '<label>普通储蓄占比 <input type="number" min="0" max="100" step="0.01" data-rest="'+totalKey+'"> %</label><input aria-label="普通储蓄占比" type="range" min="0" max="100" step="0.01" data-rest="'+totalKey+'">'+
    '<p id="'+k+'Note"></p>'+indices.map((label,i)=>{
      const key=k+i,attrs=' min="0" max="100" step="0.01" data-split="'+k+'" data-index="'+i+'" aria-label="'+splits[k]+label+'"'
      return '<div class="allocation c'+i+'"><div class="row"><span>'+label+'</span><b id="'+key+'Amount"></b><label><input id="'+key+'" type="number"'+attrs+'>%</label></div><input id="r'+key+'" type="range"'+attrs+'></div>'
    }).join('')+evidence(id?'定投与滚动收益':'指数回报与回撤',id?'不同起投月份、定投期限及滚动收益分布。':'纳斯达克 100 与标普 500 的历史总回报、最大回撤和恢复时间。')+'</article>'
}
function stageCard(k){
  const growth=k==='growth'
  return '<article id="panel'+(growth?1:4)+'"><div class="row"><h2>'+groups[k]+'</h2><button data-add="'+k+'">＋ 添加阶段</button></div>'+
    '<p id="'+k+'Base"></p><div id="'+k+'List"></div><p>含起止年龄，未覆盖年龄按 1 倍计算。'+(growth?'入职满一年起，在每个工作周年调薪。':'按扣除支出与欠款后的结余计算。')+'</p>'+
    (growth?evidence('工资与职业生命周期','年龄、行业、学历差异及升职与跳槽加薪。'):evidence('家庭收支与储蓄','不同人生阶段的支出结构与储蓄率。'))+'</article>'
}
let viewAge
function initStudy(){
  viewAge=clamp(Math.max(state.start,state.age),state.age,state.end)
  $('research').innerHTML='<div class="row toolbar"><a href="#">← 返回推演</a><em>演示假设</em></div>'+
   '<article id="timeline"></article><article class="snapshot"><div class="row"><label>查看年龄　<select id="viewAge"></select></label><span>月初账户 · 人民币元</span></div><div id="balances"></div><p><b id="targetTotal"></b>　持仓不自动再平衡。</p></article>'+
   '<div class="studyGrid">'+Object.keys(splits).map(splitCard).join('')+Object.keys(groups).map(stageCard).join('')+'</div>'+
   '<article id="panel3">'+evidence('通胀与实际购买力','中国 CPI、生活成本与个人消费结构。')+evidence('其他参数与数据来源','投资费用、普通储蓄及统计口径。')+'</article>'
  $('viewAge').innerHTML=result.rows.map(r=>'<option value="'+r.age+'">'+r.age+' 岁</option>').join('')
  $('viewAge').value=viewAge
  $('viewAge').onchange=e=>{viewAge=+e.target.value;paintStudy()}
  for(const k in groups)stageList(k)
  initTimeline()
  paintStudy()
}
function stageList(k){
  const stages=state[k]
  $(k+'List').innerHTML=stages.map((s,i)=>{
    const key=k+i
    const field=(prop,label,type,min,max,step)=>'<input aria-label="'+groups[k]+(i+1)+label+'" data-group="'+k+'" data-index="'+i+'" data-prop="'+prop+'" type="'+type+'" min="'+min+'" max="'+max+'" step="'+step+'" value="'+s[prop]+'">'
    return '<div class="stage"><div class="row">'+field('from','开始年龄','number',14,100,1)+' 至 '+field('to','结束年龄','number',14,100,1)+' 岁<label>'+field('factor','系数','number',0,5,.01)+' 倍</label><button data-remove="'+k+'" data-index="'+i+'">移除</button></div>'+
    field('factor','系数','range',0,5,.01)+'<div class="row"><span>当期比例</span><b id="'+key+'Rate"></b></div></div>'
  }).join('')||'<div class="empty">全年龄段 · 1 倍</div>'
  document.querySelector('[data-add="'+k+'"]').disabled=stages.reduce((a,s)=>a+s.to-s.from+1,0)>=87
}
function addStage(k){
  const list=state[k]
  const free=a=>!list.some(s=>s.from<=a&&a<=s.to)
  let from=Math.max(state.age,state.start,14)
  while(from<=100&&!free(from))from++
  if(from>100){from=14;while(from<=100&&!free(from))from++}
  if(from>100)return
  let to=from
  while(to<Math.min(100,from+9)&&free(to+1))to++
  list.push({from,to,factor:1})
  list.sort((a,b)=>a.from-b.from)
}
function paintStudy(skip){
  paintProjection(result)
  const r=result.rows[viewAge-state.age],first=result.rows[0]
  const yuan=x=>'¥'+fmt(x,2)
  $('targetTotal').textContent=state.end+' 岁名义净资产 '+yuan(result.last.total)
  $('balances').innerHTML=[['纳指 100',r.ndxValue],['标普 500',r.spValue],['储蓄净额',r.cash],['名义净资产',r.total]].map(([l,x])=>'<div>'+l+'<b>'+yuan(x)+'</b></div>').join('')
  document.querySelectorAll('[data-rest]').forEach(a=>{
    const v=pct(100-state[a.dataset.rest])
    if(a!==skip||a.type==='range')a.value=v
    a.style.setProperty('--fill',v+'%')
  })
  $('seedMixNote').textContent='计划分配 · 初始资产 '+yuan(state.seed)+' · 实际储蓄 '+yuan(first.cash)+' · 下方为指数内部比例'
  $('flowMixNote').textContent=viewAge+' 岁 · 阶段调整后储蓄 '+pct(100-r.ratio)+'% · 下方为指数内部比例'
  for(const k in splits){
    const amount=k==='seedMix'?state.seed*state.initial/100:r.buy
    $(k+'Sum').textContent=yuan(amount)
    const cents=Math.round(amount*100),n=k==='seedMix'?Math.round(cents*state[k]/100):Math.round(r.buyN*100)
    for(let i=0;i<2;i++){
      const key=k+i,v=i?pct(100-state[k]):state[k]
      $(key+'Amount').textContent=yuan((i?cents-n:n)/100)
      if($(key)!==skip)$(key).value=v
      const range=$('r'+key)
      if(range!==skip)range.value=v
      range.style.setProperty('--fill',v+'%')
    }
  }
  for(const k in groups){
    const base=k==='growth'?state.raise:state.save
    $(k+'Base').textContent='主页基准 '+base+'% × 阶段系数'+(k==='growth'?' · 不含升职加薪':' · 最高 100%')
    state[k].forEach((s,i)=>{
      const raw=base*s.factor
      $(k+i+'Rate').textContent=pct(Math.min(100,raw))+'%'+(raw>100?'（已封顶）':'')
    })
    $(k+'List').querySelectorAll('input').forEach(a=>{
      const v=state[k][+a.dataset.index][a.dataset.prop]
      if(a!==skip&&(a.value===''||+a.value!==v))a.value=v
      if(a.type==='range')a.style.setProperty('--fill',v*20+'%')
    })
  }
}
function bindStudy(){
  const root=$('research')
  root.onclick=e=>{
    const {add,remove,index}=e.target.dataset,k=add||remove
    if(!k)return
    if(add)addStage(k)
    else state[k].splice(+index,1)
    stageList(k);render()
  }
  root.oninput=({target:a})=>{
    if(a.dataset.rest&&a.value!==''){
      state[a.dataset.rest]=pct(100-clamp(+a.value,0,100))
      schedule(a);return
    }
    const {split,group,index,prop}=a.dataset
    if(!split&&!group||a.value==='')return
    if(prop==='from'||prop==='to'){
      const list=state[group],s=list[index],i=+index
      const age=+a.value
      const min=prop==='from'?(list[i-1]?.to??13)+1:s.from
      const max=prop==='to'?(list[i+1]?.from??101)-1:s.to
      if(Number.isInteger(age)&&age>=min&&age<=max){
        s[prop]=age
        schedule(a)
      }
      return
    }
    const v=clamp(pct(+a.value),+a.min,+a.max)
    if(split)state[split]=+index?pct(100-v):v
    else state[group][index].factor=v
    schedule(a)
  }
  root.onchange=({target:a})=>{
    const {group,index,prop}=a.dataset
    if(!group||prop==='factor')return
    const list=state[group],s=list[index],i=+index
    const v=Math.round(+a.value)
    const lo=(list[i-1]?.to??13)+1
    const hi=(list[i+1]?.from??101)-1
    if(v<lo||v>hi||a.value===''){
      a.value=s[prop]
      a.setCustomValidity('阶段不能重叠，请输入 '+lo+' 至 '+hi+' 岁。')
      a.reportValidity()
      a.setCustomValidity('')
      return
    }
    s[prop]=v;a.value=v
    if(s.from>s.to)s.from=s.to=v
    root.querySelector('[data-add="'+group+'"]').disabled=list.reduce((n,x)=>n+x.to-x.from+1,0)>=87
    render()
  }
  root.onfocusout=({target:a})=>{
    if(a.tagName==='INPUT'&&!root.hidden){

      paintStudy()
    }
  }
}
