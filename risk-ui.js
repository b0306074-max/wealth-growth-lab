const esc=s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
const riskKinds=['渠道与流动性','价格与收益','收入、支出与负债']
const eventGroup=e=>types[e.type][0]
const eventSpan=e=>e.type==='force'||(eventGroup(e)===2&&!['job','cut','stall','loan'].includes(e.type)&&!e.repeat)?'一次':e.permanent?'永久':e.months+' 个月'
const signed=v=>Math.abs(v)<.005?'0 元':(v>0?'+':'')+money(v)
function riskReport(run,base){
  const {stats:q,last:r}=run
  const at=q.empty
  const date=at===null?'未耗尽':Math.floor(at/12)+' 岁'+(at%12?' '+at%12+' 个月':'')
  const cards=[['正常路径',money(base.last.total)],['冲击路径',money(r.total)],['期末净差额',signed(r.total-base.last.total)],['购买力差额',signed(r.real-base.last.real)],
    ['累计受限',money(q.blocked)],['解除后补投',money(q.redeployed)],['市场最大回撤',fmt(q.marketDD*100,2)+'%'],['储蓄首次耗尽',date],
    ['政策强售',money(q.forced)],['支出赎回',money(q.liquidated)],['最大资金缺口',money(q.shortfall)],['期末债务',money(r.debt)]]
  const skipped=(q.marketSkipped||q.fxSkipped)?'<p class="warn">已采用历史数据，跳过同轨道的价格冲击（市场 '+q.marketSkipped+' 个月，汇率 '+q.fxSkipped+' 个月）。定投策略仍生效。</p>':''
  return skipped+'<div class="riskNumbers">'+cards.map(([l,v])=>'<div>'+l+'<b>'+v+'</b></div>').join('')+'</div>'+
  '<p>初始储蓄为零时，耗尽时间记为起始年龄。人民币计价的最大回撤按定投权重构建的买入持有指数计算，剔除出入金和费用。纳指 '+fmt(q.dd[0]*100,2)+'%，标普 '+fmt(q.dd[1]*100,2)+'%。</p>'+
  '<p>累计加仓 '+money(q.extra)+' · 累计利息 '+money(q.interest)+' · 冻结导致未执行的强售 '+money(q.unfilled)+'</p>'
}
function overlayRows(run,base){
  return run.rows.map((r,i)=>({...r,normal:base.rows[i].total}))
}
function drawContrast(node,run,base){
  chart(node,overlayRows(run,base),[['normal','正常路径'],['total','冲击路径']],true)
}
function riskRefresh(){
  result=simulate(state)
  const base=counterfactual=simulate({...state,events:[]})
  $('riskDelta').textContent=state.end+' 岁差额　'+signed(result.last.total-base.last.total)
  $('riskStats').innerHTML=riskReport(result,base)
  drawContrast($('contrast'),result,base)
  $('impact').innerHTML=categories.map((label,i)=>{
    const keep=state.events.filter(e=>eventGroup(e)!==i)
    const delta=result.last.total-simulate({...state,events:keep}).last.total
    return '<div>'+label+'<b>'+signed(delta)+'</b></div>'
  }).join('')
}
function riskPage(){
  const count=state.events.filter(e=>e.enabled).length
  $('risk').innerHTML='<div class="row toolbar"><a href="#">← 返回推演</a><em>情景假设 · 已启用 '+count+' 项</em></div>'+
    '<div class="riskGrid"><div><article><h2>添加冲击</h2>'+categories.map((t,i)=>'<button class="newEvent tone'+i+'" data-new="'+i+'"><b>'+t+'</b>　'+riskKinds[i]+'<span>＋</span></button>').join('')+
    '<details id="channels"><summary>投资渠道分配</summary><label>境外占比 <input type="number" min="0" max="100" step="0.01" id="offshore" value="'+state.overseas+'">%</label>　场内 <b id="localShare">'+pct(100-state.overseas)+'%</b><p>两指数均按此比例分配初始和新增资金。渠道之间不自动绕行。</p><label><input type="checkbox" id="retry" '+(state.reinvest?'checked':'')+'> 限制解除后补投剩余受限储蓄</label></details></article>'+
    '<article><div class="row"><h2>人生冲击时间轴</h2><span>'+state.age+'–'+state.end+' 岁</span></div><div id="eventList"></div></article></div>'+
    '<div><article><div class="row"><h2>路径对比</h2><b id="riskDelta"></b></div><div id="contrast"></div><div id="riskStats"></div></article>'+
    '<article><h2>各类冲击的期末影响</h2><div id="impact"></div><p>以全部启用的结果减去单独关闭该类后的结果。事件会相互影响，三项差额不能直接相加。</p>'+
    '<details><summary>计算顺序与口径</summary><p>事件从指定整岁首月生效，目标年龄月初截止。先检查初始买入额度，再按月计算储蓄利息、收入、市场与费用、冻结和强售、生活收支和偿债、缺口赎回，最后定投、补投和加仓。期末净资产扣除债务，负储蓄表示无息缺口。</p><p>同渠道取最严限额及最大冻结、强售比例，冻结优先。年度额度从事件开始每 12 个月重置。未投入储蓄可用于生活，补投仅在该渠道所有买入限制结束后进行。</p><p>历史市场和汇率分别优先，重叠月份不再叠加同轨道价格冲击。无历史数据时，回撤按乘法计入，汇率冲击替换当月默认汇率变化。重叠年化设置或同月汇率冲击以最后添加的为准。暂停优先于加仓，多条加仓取最高金额。停止冲击后按主页收益率从当时净值继续，不补回历史损失。</p></details></article>'+
    '<article><h2>历史研究</h2>'+categories.map((label,i)=>evidence(label+'案例与来源',riskKinds[i]+' · 待收集历史事件、影响范围与持续时间。')).join('')+'</article></div></div>'
  const events=state.events.map((e,i)=>({e,i})).sort((a,b)=>a.e.age-b.e.age)
  $('eventList').innerHTML=events.map(({e,i})=>{
    const off=e.age<state.age||e.age>=state.end
    const x=clamp((e.age-state.age)/(state.end-state.age)*100,0,100)
    const width=off?0:Math.min(100-x,e.permanent&&eventSpan(e)!=='一次'?100:(eventSpan(e)==='一次'?1:e.months)*100/12/(state.end-state.age))
    return '<div class="event tone'+eventGroup(e)+'" data-id="'+i+'"><div class="row"><b>'+esc(e.name)+'</b><label><input type="checkbox" data-enable '+(e.enabled?'checked':'')+'> 启用</label></div>'+
      '<p>'+e.age+' 岁 · '+eventSpan(e)+' · '+types[e.type][1]+(off?' · 区间外，未计入':'')+'</p>'+
      (off?'':'<div class="track"><i style="left:'+x+'%;width:'+width+'%;opacity:'+(e.enabled?1:.35)+'"></i></div>')+
      '<button data-act="edit">编辑</button> <button data-act="copy">复制</button> <button data-act="delete">删除</button></div>'
  }).join('')||'<p class="empty">尚无事件。添加后勾选「启用」，即可比较两条路径。</p>'
  riskRefresh()
}
function editEvent(index,kind){
  const old=state.events[index]
  const first=Object.keys(types).find(k=>types[k][0]===kind)
  let draft=old?{...old}:cleanEvent({type:first,age:Math.min(state.end-1,state.age+5)})
  function form(){
    const e=draft,t=e.type
    const opts=(values,v)=>Object.entries(values).map(([k,label])=>'<option value="'+k+'" '+(String(v)===k?'selected':'')+'>'+label+'</option>').join('')
    const choice=(label,k,values)=>'<label>'+label+'<select name="'+k+'">'+opts(values,e[k])+'</select></label>'
    const num=(label,k,min=0,max=1e10,step=.01)=>'<label>'+label+'<input type="number" required name="'+k+'" min="'+min+'" max="'+max+'" step="'+step+'" value="'+e[k]+'"></label>'
    const box=(label,k)=>'<label class="check"><input type="checkbox" name="'+k+'" '+(e[k]?'checked':'')+'>'+label+'</label>'
    const group=Object.fromEntries(Object.entries(types).filter(([,v])=>v[0]===kind).map(([k,v])=>[k,v[1]]))
    let html=choice('事件类型','type',group)+'<label>名称<input required name="name" maxlength="40" value="'+esc(e.name)+'"></label>'+
      num('发生年龄（岁）','age',0,100,1)
    const ongoing=eventSpan(e)!=='一次'
    if(ongoing)html+=(e.permanent?'':num('持续月数','months',1,1200,1))+box('持续至推演结束','permanent')
    let hint=''
    if(kind===0){
      html+=choice('涉及渠道','channel',channels)
      if(['annual','limit'].includes(t))html+=num(t==='annual'?'每年限额（元）':'每月限额（元）','amount')
      if(['freeze','force'].includes(t))html+=num(t==='force'?'一次卖出比例（%）':'限制卖出比例（%）','percent',0,100)
      hint='按渠道合计限额。冻结不停止计价，强售所得进入储蓄。'
    }else if(kind===1){
      const once=['crash','fx'].includes(t)
      if(t==='fx')html+=num('美元兑人民币首月变化（%）','n',-100,100)
      else if(t!=='flat')for(const k of ['n','s'])html+=num((k==='n'?'纳指':'标普')+(once?'一次变动（%）':'期间年化（%）'),k,once?-100:-99,t==='crash'?0:100)
      html+=choice('期间定投策略','policy',{normal:'正常定投',pause:'暂停新增买入',extra:'达到回撤时加仓'})
      if(e.policy==='extra')html+=num('回撤阈值（%）','threshold',0,100)+num('每月最多加仓（元）','extra',0,1e9)
      hint=t==='fx'?'同一美元汇率用于两个指数。历史汇率优先，否则替换当月默认变化。持续时间控制策略。': '历史市场月份只执行定投策略。'+(once?'首月一次变动，负值表示下跌，与当月收益相乘。持续时间控制策略。':'期间覆盖原年化收益率。')+'到期恢复主页增速，净值不重置。可另加「市场恢复」设置反弹速度。'
    }else{
      if(!['job','cut','stall'].includes(t))html+=box(t==='loan'?'每月新增债务':'每月重复','repeat')
      if(!['job','stall'].includes(t)){
        const base=t==='cut'?'当月工资':['loss','loan'].includes(t)?'月初正净资产':'当月基础支出'
        html+=box('按'+base+'比例','relative')+(e.relative?num('比例（%）','percent',0,100):num(t==='cut'?'每月减少（元）':'金额（元）','amount'))
      }
      if(t==='loan')html+=num('年利率（%）','interest',0,100)
      hint=t==='loan'?'债务表示已发生的未付费用，无新增可用储蓄。期间按月计息，结余优先偿还，到期余债继续保留但停止计息。':t==='stall'?'期间跳过常规调薪及升职，到期不补发。':'支出先用储蓄，再卖出可用持仓。无法支付的部分记入资金缺口。'
    }
    $('modal').innerHTML='<h2>'+categories[kind]+'</h2><form id="eventForm">'+html+'<p>'+hint+'</p>'+box('启用此事件','enabled')+'<button class="blue">保存事件</button></form>'
    const el=$('eventForm')
    function read(){
      for(const a of el.elements)if(a.name&&a.name!=='type')draft[a.name]=a.type==='checkbox'?a.checked:a.type==='number'||a.name==='channel'?+a.value:a.value
    }
    el.onchange=({target:a})=>{
      if(!['type','permanent','repeat','relative','policy'].includes(a.name))return
      read()
      if(a.name==='type')draft=cleanEvent({type:a.value,age:draft.age,enabled:draft.enabled,
        name:draft.name===types[draft.type][1]?undefined:draft.name,
        months:draft.months,permanent:draft.permanent,repeat:['family','habit'].includes(a.value)})
      form()
    }
    el.onsubmit=ev=>{
      ev.preventDefault();read()
      if(old)state.events[index]=cleanEvent(draft)
      else state.events.push(cleanEvent(draft))
      dialog.close();saveDraft();riskPage()
    }
  }
  form()
  dialog.showModal()
}
function bindRisk(){
  const root=$('risk')
  root.onclick=({target})=>{
    const b=target.closest('button')
    if(!b)return
    if(b.dataset.new!==undefined)return editEvent(-1,+b.dataset.new)
    if(!b.dataset.act)return
    const i=+b.closest('.event').dataset.id,e=state.events[i]
    if(b.dataset.act==='edit')return editEvent(i,eventGroup(e))
    if(b.dataset.act==='copy')state.events.push({...e,name:(e.name.slice(0,35)+' 副本'),enabled:false})
    else state.events.splice(i,1)
    saveDraft();riskPage()
  }
  root.onchange=({target:a})=>{
    if(a.id==='offshore'){
      state.overseas=clamp(pct(+a.value),0,100)
      a.value=state.overseas;$('localShare').textContent=pct(100-state.overseas)+'%'
    }else if(a.id==='retry')state.reinvest=a.checked
    else if(a.hasAttribute('data-enable')){
      state.events[+a.closest('.event').dataset.id].enabled=a.checked
      const bar=a.closest('.event').querySelector('i')
      if(bar)bar.style.opacity=a.checked?1:.35
      root.querySelector('em').textContent='情景假设 · 已启用 '+state.events.filter(e=>e.enabled).length+' 项'
      saveDraft();riskRefresh();return
    }else return
    saveDraft();riskRefresh()
  }
}
