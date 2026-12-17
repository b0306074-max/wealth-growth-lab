const $=id=>document.getElementById(id)
let state=normalize(), plans=[], result, limit=101
const draftKey='projection-draft-v2'
try{
  const draft=JSON.parse(localStorage.getItem(draftKey)||'{}')
  // Upgrade only an unchanged legacy draft. Never rewrite user plans.
  const unchanged=Object.keys(demo).every(k=>k==='deposit'&&draft[k]===undefined||JSON.stringify(draft[k])===JSON.stringify(({age:22,start:22,ndx:9,sp:7})[k]??demo[k]))
  state=normalize(unchanged?{}:draft)
  plans=JSON.parse(localStorage.getItem('wealth-v1')||'[]').map(o=>({name:o.name,p:normalize(o.p)}))
}catch{}
let saveTimer
function saveDraft(){
  clearTimeout(saveTimer)
  try{localStorage.setItem(draftKey,JSON.stringify(state))}
  catch{document.querySelector('nav small').textContent='本地存储不可用'}
}
window.addEventListener('pagehide',saveDraft)
document.addEventListener('visibilitychange',()=>{if(document.hidden)saveDraft()})
document.addEventListener('change',e=>{if(e.target.tagName==='INPUT')saveDraft()})
const columns={age:'年龄',total:'名义净资产',real:'当前购买力',paid:'累计投入',profit:'投资收益',salary:'税后月薪',actual:'实际月薪',expense:'月支出',buy:'当月总买入',fromSalary:'工资定投',cash:'储蓄净额',earned:'累计储蓄利息',drawn:'累计取出',ndxValue:'纳指市值',spValue:'标普市值',buyN:'月投纳指',buyS:'月投标普',paidN:'纳指本金',paidS:'标普本金',profitN:'纳指收益',profitS:'标普收益',drawnN:'纳指取出',drawnS:'标普取出',debt:'未偿债务',prices:'累计物价倍数',normal:'正常路径'}
const lineSet=keys=>keys.split(' ').map(k=>[k,columns[k]])
$('controls').innerHTML=fields.map(([title,...items],i)=>'<details open><summary>'+title+'</summary>'+items.map(([k,label,v,min,max,u])=>{
  const attrs=' aria-label="'+label+'" min="'+min+'" max="'+max+'" step="'+(u==='%'?0.01:1)+'" data-k="'+k+'"'
  return (k==='living'?'<label><input id="link" type="checkbox"> 生活成本跟随通胀</label>':'')+'<div class="field"><div class="row"><span>'+label+' <a title="数据依据" href="#research'+({ndx:5,sp:5,fx:5,cpi:5,initial:0,save:4,seed:0,cost:4,age:1,start:1,end:1,salary:1}[k]??i)+'">↗</a></span><label><input type="number" id="'+k+'"'+attrs+'>'+u+'</label></div><input type="range" id="r'+k+'"'+attrs+'></div>'
}).join('')+['<p>工作前照常扣支出。起薪为入职时的税后名义月薪，满一年后首次调薪。</p>','<p>周期为 0 时不升职，上限为 0 时不限薪。常规增速不含升职加薪。</p>','<p>普通储蓄为人民币有效年利率，仅正余额计息。两指数为美元名义复合年化，含股息再投资，未扣通胀、费用与个人税费。</p><a class="configure" id="mixInfo" href="#research"></a>','<p>费用仅填收益中尚未扣除的年化成本。交易手续费和个人税费未另计。汇率为每美元兑人民币的年变化。</p>'][i]+'</details>').join('')
function sync(skip){
  $('link').checked=state.link
  if(state.link) state.living=state.cpi
  for(const [k] of inputs){
    const key=skip?.dataset.k
    if(key && k!==key && !(key==='age'&&k==='end') &&
      !(key==='cpi'&&k==='living'))continue
    const a=$(k),b=$('r'+k)
    if(k==='end')a.min=b.min=state.age+1
    if(a!==skip)a.value=state[k]
    if(b!==skip)b.value=state[k]
    a.disabled=b.disabled=k==='living'&&state.link
    b.style.setProperty('--fill',(b.value-b.min)/(b.max-b.min)*100+'%')
  }
}
$('controls').oninput=({target:a})=>{
  const k=a.dataset.k
  if(a.id==='link')state.link=a.checked
  else if(k&&a.value!==''){
    state[k]=Math.max(+a.min,Math.min(+a.max,a.step==='1'?Math.round(+a.value):+Number(a.value).toFixed(2)))
    state.end=Math.max(state.age+1,state.end)
  }else return
  sync(a)
  schedule(a)
}
function schedule(a){
  clearTimeout(saveTimer)
  saveTimer=setTimeout(saveDraft,140)
  if(a.type!=='range')return render(true,a)
  if(!frame)frame=requestAnimationFrame(()=>render(true))
}
$('controls').onfocusout=()=>sync()
let counterfactual
function graphs(){
  if(!$('risk').hidden)return drawContrast($('contrast'),result,counterfactual)
  if($('lab').hidden){if(!$('research').hidden)paintProjection(result);return}
  paintCoverage()
  const rows=result.rows
  const chartKey=counterfactual?'risk':'normal'
  if($('wealth').dataset.mode!==chartKey){
    $('wealth').replaceChildren()
    $('wealth').dataset.mode=chartKey
  }
  if(counterfactual){
    chart($('wealth'),rows.slice(0,limit+1),[['normal','正常路径'],['total','冲击路径'],['real','冲击后购买力']],true)
    chart($('accounts'),rows,lineSet('ndxValue spValue cash'))
  }else chart($('wealth'),rows.slice(0,limit+1),lineSet('total real paid'),true)
  chart($('income'),rows,lineSet('salary buy expense'))
  chart($('parts'),rows,lineSet('profit paid'))
}
let frame=0,tableTimer
function render(dragging=false,skip){
  cancelAnimationFrame(frame)
  frame=0
  clearTimeout(tableTimer)
  result=simulate(state)
  counterfactual=state.events.some(e=>e.enabled)?simulate({...state,events:[]}):null
  result.rows.forEach((r,i)=>r.normal=counterfactual?counterfactual.rows[i].total:r.total)
  if(!dragging)saveDraft()
  if(!$('research').hidden){paintStudy(skip);return}
  $('riskSummary').hidden=!counterfactual
  if(counterfactual)$('detailsRisk').innerHTML=riskReport(result,counterfactual)
  $('lab').querySelector('em').textContent=counterfactual?'冲击情景':'演示假设'
  $('mixInfo').innerHTML='纳指 / 标普　调整配置 ↗<br>初始 '+state.seedMix+'% / '+pct(100-state.seedMix)+'%　定投 '+state.flowMix+'% / '+pct(100-state.flowMix)+'%'
  const {last:r,hits,rows,gap}=result
  const entry=rows.find(row=>row.age===state.start)
  const warning=entry&&state.start>state.age&&entry.cash<-.005
    ?'入职月初资金缺口 '+money(-entry.cash)+'，按无息欠款处理，后续结余先还款。'
    :'期间存在资金缺口，按无息欠款处理，后续结余先还款。'
  $('summary').innerHTML='<div class="metrics">'+[
    [r.age+' 岁名义净资产',money(r.total),'推演 '+(r.age-state.age)+' 年'],
    ['实际购买力',money(r.real),'累计物价 × '+fmt(r.prices,3)],
    ['累计投入本金',money(r.paid),'指数收益 '+money(r.profit)+' · 储蓄利息 '+money(r.earned)],
    ['届时税后月薪','¥'+fmt(r.salary),'实际 ¥'+fmt(r.actual)]
  ].map(([label,v,sub])=>'<div>'+label+'<b>'+v+'</b>'+sub+'</div>').join('')+'</div>'+(gap?'<p class="warn">'+warning+'</p>':'')
  $('goals').innerHTML=hits.map((h,i)=>'<div><span>'+[100,500,1000][i]+' 万</span><b>'+(h===null?'未达到':Math.floor(h/12)+' 岁'+(h%12?' '+h%12+' 个月':''))+'</b></div>').join('')
  graphs()
  if(dragging)tableTimer=setTimeout(updateTable,90)
  else updateTable()
}
function updateTable(){
  const table=$('table')
  const keys=Object.keys(columns)
  if(!table.firstChild)table.innerHTML='<table><thead><tr>'+Object.values(columns).map(l=>'<th>'+l+'</th>').join('')+'</tr></thead><tbody></tbody></table>'
  const body=table.firstChild.tBodies[0]
  while(body.rows.length>result.rows.length)body.deleteRow(-1)
  result.rows.forEach((row,i)=>{
    const tr=body.rows[i]||body.insertRow()
    keys.forEach((k,j)=>{
      const cell=tr.cells[j]||tr.insertCell()
      const value=fmt(row[k],k==='prices'?4:0)
      if(cell.textContent!==value)cell.textContent=value
    })
  })
}
$('zoom').querySelectorAll('button').forEach((b,i)=>b.onclick=()=>{
  $('zoom').querySelector('.active').className=''
  b.className='active';limit=[10,20,101][i];graphs()
})
$('csv').onclick=()=>{
  if(frame)render()
  const a=document.createElement('a')
  a.href=URL.createObjectURL(new Blob(['\ufeff'+[Object.values(columns),...result.rows.map(r=>Object.keys(columns).map(k=>+r[k].toFixed(k==='prices'?6:2)))].join('\n')],{type:'text/csv'}))
  a.download='逐年明细.csv';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000)
}
const dialog=document.querySelector('dialog')
$('close').onclick=()=>dialog.close()
function loadPlan(p){clearHistoryEdits();state=normalize(p);sync();dialog.close();saveDraft();route()}
$('reset').onclick=()=>loadPlan(demo)
function persist(next){
  try{localStorage.setItem('wealth-v1',JSON.stringify(next));plans=next;return true}
  catch{alert('浏览器无法保存，请检查本地存储权限。');return false}
}
$('savePlan').onclick=()=>{
  $('modal').innerHTML='<h2>保存到此浏览器</h2><form><input id="name" maxlength="24" required> <button class="blue">保存</button></form>'
  $('name').value='方案 '+(plans.length+1)
  dialog.showModal();$('name').select()
  $('modal').querySelector('form').onsubmit=e=>{
    e.preventDefault()
    if(persist([...plans,{name:$('name').value,p:normalize(state)}]))comparePlans()
  }
}
function comparePlans(){
  $('modal').innerHTML='<h2>方案对比</h2><p>对比各方案目标年龄的结果。'+(plans.length?'':'请先保存一个方案，再调整参数。')+'</p><div class="scroll"><table><tbody></tbody></table></div>'
  const body=$('modal').querySelector('tbody')
  const list=[{name:'当前方案',p:state},...plans].map(item=>({...item,r:simulate(item.p).last}))
  function row(label,fn){
    const tr=body.insertRow()
    tr.insertCell().textContent=label
    list.forEach((item,i)=>fn(tr.insertCell(),item,i))
  }
  row('名称',(cell,o)=>cell.textContent=o.name)
  row('操作',(cell,o,i)=>{
    if(!i)return
    cell.innerHTML='<button>载入</button> <button>移除</button>'
    cell.firstChild.onclick=()=>loadPlan(o.p)
    cell.lastChild.onclick=()=>{if(persist(plans.filter((_,j)=>j!==i-1)))comparePlans()}
  })
  for(const k of ['age','total','real','paid','profit','earned','salary','actual','buy'])row(k==='age'?'目标年龄':columns[k],(cell,o)=>cell.textContent=fmt(o.r[k]))
  for(const [k,l,,,,u] of inputs)if(k!=='end')row(l,(cell,o)=>cell.textContent=o.p[k]+u)
  for(const k in splits)row(splits[k]+'（纳指 / 标普）',(cell,o)=>cell.textContent=o.p[k]+'% / '+pct(100-o.p[k])+'%')
  for(const k in groups)row(groups[k],(cell,o)=>cell.textContent=o.p[k].map(s=>s.from+'–'+s.to+' 岁 × '+s.factor).join('，')||'全年龄段 × 1')
  row('历史片段',(cell,o)=>cell.textContent=o.p.clips.map(c=>Timeline.labels[c.track]+' '+Timeline.dates(c)+' → '+Timeline.range(c)).join('、')||'无')
  row('已启用冲击',(cell,o)=>cell.textContent=o.p.events.filter(e=>e.enabled).map(e=>e.name).join('、')||'无')
  if(!dialog.open)dialog.showModal()
}
$('compare').onclick=comparePlans
function route(){
  const research=location.hash.startsWith('#research')
  const risk=location.hash==='#risk'
  $('risk').hidden=!risk
  $('hazard').className=risk?'selected':''
  $('lab').hidden=research||risk;$('research').hidden=!research
  $('study').className=research?'selected':''
  $('home').className=research||risk?'':'selected'
  cancelAnimationFrame(frame);frame=0;clearTimeout(tableTimer)
  window.scrollTo(0,0)
  const leisure=location.hash==='#life'
  $('life').hidden=!leisure
  $('leisure').className=leisure?'selected':''
  Life.close()
  if(leisure){
    $('lab').hidden=true
    $('home').className=''
    Life.open($('life'),state)
    return
  }
  if(risk){riskPage();return}
  if(research){
    result=simulate(state)
    initStudy()
    const target=location.hash==='#research5'?$('timeline'):$('panel'+location.hash.slice(9))
    if(target){
      target.classList.add('focus')
      if(target.id==='panel3')target.querySelector('details').open=true
      target.scrollIntoView({block:'nearest'})
    }
  }else{sync();render()}
}
window.onhashchange=route
window.onresize=graphs
if(innerWidth<=820)document.querySelectorAll('#controls details').forEach(d=>d.open=false)
bindStudy()
bindRisk()
route()
