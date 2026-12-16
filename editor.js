const T=Timeline
const sources={
 market:'美元名义总回报指数，含股息再投资。取每月最后有效收盘值的环比。<a href="https://fred.stlouisfed.org/series/NASDAQXNDX" target="_blank" rel="noopener">Nasdaq XNDX · FRED ↗</a>　<a href="https://github.com/vanexymx/sp500-historical-analysis/blob/da8abbbf808f3740ecd135fd17b3f6fcc7636e8b/data/SP500TR_monthly.json" target="_blank" rel="noopener">标普 500 TR · Yahoo Finance 月末快照（第三方整理）↗</a>',
 cpi:'中国居民消费价格总指数，未季调，2015 = 100。使用月环比，仅在生活成本跟随通胀时影响支出。<a href="https://fred.stlouisfed.org/series/CHNCPIALLMINMEI" target="_blank" rel="noopener">OECD · FRED ↗</a>',
 fx:'每美元兑人民币月均价的环比。上涨代表美元升值，两指数均按未对冲处理，现金为人民币。<a href="https://fred.stlouisfed.org/series/EXCHUS" target="_blank" rel="noopener">美联储 EXCHUS · FRED ↗</a>'
}
const tracksUI=Object.keys(T.labels)
const past=[],future=[]
let selectedClip=-1,zoomLevel=1
const startMonth=()=>state.age*12
const stopMonth=()=>state.end*12
const duration=()=>stopMonth()-startMonth()
function clearHistoryEdits(){past.length=future.length=0;selectedClip=-1}
const pctText=x=>fmt(x*100,2)+'%'
const parseYM=s=>{const [y,m]=s.split('-').map(Number);return y*12+m-1}
function baselineLabel(k){
  return k==='market'?'纳指 '+state.ndx+'% · 标普 '+state.sp+'%':(k==='cpi'?state.cpi:state.fx)+'%'
}
function placement(c,end=stopMonth()){
  const left=Math.max(c.at,startMonth()),right=Math.min(c.at+c.len,end)
  if(left>=right)return ''
  return 'left:'+100*(left-startMonth())/(end-startMonth())+'%;width:'+100*(right-left)/(end-startMonth())+'%'
}
function paintCoverage(){
  const el=$('coverage'),end=Math.min(stopMonth(),startMonth()+limit*12)
  el.innerHTML='<a href="#research5">历史拼接 ↗</a>　'+(state.clips.length?'灰色为主页假设，彩色为历史月份':'全部使用主页假设')+
    tracksUI.map(k=>{
      const list=state.clips.filter(c=>c.track===k&&placement(c,end))
      if(!list.length)return ''
      return '<div class="coverLine '+k+'">'+T.labels[k]+'<div>'+list.map(c=>'<a href="#research5" style="'+placement(c,end)+'" title="'+T.dates(c)+' · '+T.range(c)+'"></a>').join('')+'</div></div>'
    }).join('')
}
function paintProjection(run){
  if(!$('trajectory'))return
  $('finalValue').textContent=state.end+' 岁名义净资产 '+money(run.last.total)
  chart($('trajectory'),run.rows,[['total','净资产'],['real','当前购买力']])
}
function initTimeline(){
  selectedClip=-1
  $('timeline').innerHTML=`
    <div class="row tools"><h2>历史拼接</h2><div><button id="undoClip">↶ 撤销</button> <button id="redoClip">↷ 重做</button> <button id="storeClip">保存方案</button> <button id="openClip">载入方案</button></div></div>
    <div class="workbench">
      <div class="sourcePane">
        <div class="row"><select id="trackChoice" aria-label="数据轨道"><option value="market">股票市场 · 双指数</option><option value="cpi">中国 CPI</option><option value="fx">美元兑人民币</option></select><select id="inspectIndex" aria-label="预览指数"><option value="0">纳指 100</option><option value="1">标普 500</option></select></div>
        <div class="row dates"><label>首月<input type="month" id="sourceStart"></label><label>末月（含）<input type="month" id="sourceLast"></label></div>
        <div id="availability"></div><div id="statistics"></div>
        <details id="histDetail"><summary>逐月数据与来源</summary><p id="sourceCredit"></p><div class="scroll" id="monthTable"></div></details>
      </div>
      <div class="preview"><b id="finalValue"></b><div id="trajectory"></div></div>
    </div>
    <div class="row tools placement"><div class="row"><label>放置到 <input id="ageStart" type="number" min="0" max="99"> 岁</label><label><input id="ageExtra" type="number" min="0" max="11"> 个月</label></div>
    <div><button id="dragSource">⠿ 拖入轨道</button> <button id="applyClip" class="blue">添加片段</button> <button id="cancelClip" hidden>取消选择</button></div></div>
    <div id="hint" role="status"></div>
    <div class="row tools"><b id="lifeSpan"></b><label>缩放 <input id="scale" type="range" min="1" max="12" step=".5" value="${zoomLevel}"></label></div>
    <div class="lanes"><div id="trackNames"></div><div id="strip"><div id="ruler"></div></div></div>
    <p>灰色区间沿用主页假设。市场片段同时应用纳指和标普，预览指数仅切换统计。点击轨道定位，拖动片段移动，拖动两端裁剪。缩短推演范围只隐藏界外月份。</p>
    <div id="clipList"></div>`
  $('storeClip').onclick=()=>$('savePlan').click()
  $('openClip').onclick=comparePlans
  $('trackChoice').onchange=()=>freshClip($('trackChoice').value)
  for(const id of ['sourceStart','sourceLast','ageStart','ageExtra','inspectIndex'])$(id).oninput=previewClip
  $('histDetail').ontoggle=()=>{if($('histDetail').open)previewClip()}
  $('scale').oninput=e=>{zoomLevel=+e.target.value;drawLanes()}
  $('undoClip').onclick=()=>travel(past,future)
  $('redoClip').onclick=()=>travel(future,past)
  $('applyClip').onclick=()=>commitClip(draftClip(),selectedClip)
  $('cancelClip').onclick=()=>freshClip($('trackChoice').value)
  $('dragSource').onpointerdown=e=>dragClip(e,-1,'add')
  $('ruler').onpointerdown=e=>{
    const block=e.target.closest('[data-clip]')
    if(block)return dragClip(e,+block.dataset.clip,e.target.dataset.edge||'move')
    const lane=e.target.closest('[data-track]')
    if(!lane)return
    if(lane.dataset.track!==$('trackChoice').value)freshClip(lane.dataset.track)
    setAge(clamp(monthAt(e.clientX),startMonth(),stopMonth()-1))
    previewClip()
  }
  $('clipList').onclick=e=>{
    const b=e.target.closest('button')
    if(!b)return
    const i=+b.dataset.id
    if(b.dataset.op==='delete')replaceClips(state.clips.filter((_,j)=>i!==j))
    else selectClip(i,b.dataset.op==='copy')
  }
  freshClip('market')
}
function setAge(at){
  $('ageStart').value=Math.floor(at/12)
  $('ageExtra').value=at%12
}
function draftClip(){
  const src=parseYM($('sourceStart').value)
  return {track:$('trackChoice').value,src,len:parseYM($('sourceLast').value)-src+1,
    at:$('ageStart').validity.valid&&$('ageExtra').validity.valid?$('ageStart').valueAsNumber*12+$('ageExtra').valueAsNumber:NaN}
}
function showClip(c,id){
  selectedClip=id
  $('trackChoice').value=c.track
  $('inspectIndex').hidden=c.track!=='market'
  $('sourceStart').value=T.date(c.src)
  $('sourceLast').value=T.date(c.src+c.len-1)
  setAge(c.at)
  $('applyClip').textContent=id<0?'添加片段':'应用修改'
  $('cancelClip').hidden=id<0||state.clips.filter(v=>v.track===c.track).reduce((n,v)=>n+Math.max(0,Math.min(stopMonth(),v.at+v.len)-Math.max(startMonth(),v.at)),0)>=duration()
  $('dragSource').hidden=id>=0
  previewClip()
  drawLanes()
}
function freshClip(track){
  const occupied=state.clips.map((c,i)=>({...c,i})).filter(c=>c.track===track&&c.at<stopMonth()&&c.at+c.len>startMonth()).sort((a,b)=>a.at-b.at)
  let at=startMonth(),gap=0,position=at
  for(const c of [...occupied,{at:stopMonth(),len:0}]){
    if(c.at-at>gap){gap=c.at-at;position=at}
    at=Math.max(at,c.at+c.len)
  }
  if(!gap)return showClip(state.clips[occupied[0].i],occupied[0].i)
  showClip({track,at:position,src:2000*12,len:Math.min(gap,180)},-1)
}
function selectClip(i,copy=false){
  const c={...state.clips[i]}
  if(copy){
    const starts=[c.at+c.len,startMonth(),...state.clips.map(v=>v.at+v.len)]
    c.at=starts.find(at=>!checkClip({...c,at},-1))??c.at
  }
  showClip(c,copy?-1:i)
  $('timeline').scrollIntoView({block:'start'})
}
function checkClip(c,id){
  return T.issue(c,state.clips,id)||(c.at<startMonth()||c.at+c.len>stopMonth()?'超出当前人生区间，请缩短片段或调整起点。':'')
}
function hint(c,id){
  const error=checkClip(c,id)
  $('hint').textContent=error||T.dates(c)+'　→　'+T.range(c)+' · '+c.len+' 个月'
  $('hint').className=error?'warn':''
  return error
}
function previewClip(){
  const c=draftClip(),k=c.track
  const invalid=T.issue({...c,at:0})
  $('availability').textContent='可用 '+T.date(T.data[k].from)+' 至 '+T.date(T.end(k)-1)+' · '+(invalid?'不可用':c.len+' 个月完整')
  $('sourceCredit').innerHTML=sources[k]+(k==='market'?'　预览仅切换统计对象，拖入时双指数始终同步。':'')
  $('dragSource').disabled=!!invalid
  $('applyClip').disabled=!!hint(c,selectedClip)
  if(invalid){$('statistics').textContent='没有完整记录，不作插补';$('monthTable').replaceChildren();return}
  const s=T.series(c,+$('inspectIndex').value)
  const term=k==='market'?'收益':'变化'
  $('statistics').innerHTML=[['累计'+term,s.total],['年化'+term,s.annual],['最大回撤',s.dd]].map(([l,v])=>'<div>'+l+'<b>'+pctText(v)+'</b></div>').join('')
  if($('histDetail').open)$('monthTable').innerHTML='<table><thead><tr><th>月份</th><th>月变化</th><th>累计</th><th>回撤</th></tr></thead><tbody>'+s.rows.map(r=>'<tr><td>'+r.month+'</td><td>'+pctText(r.change)+'</td><td>'+pctText(r.total)+'</td><td>'+pctText(r.draw)+'</td></tr>').join('')+'</tbody></table>'
}
function refreshClips(clips){
  state.clips=clips
  render()
  freshClip($('trackChoice').value)
}
function replaceClips(clips){
  past.push(state.clips)
  if(past.length>60)past.shift()
  future.length=0
  refreshClips(clips)
}
function travel(from,to){
  if(!from.length)return
  to.push(state.clips)
  refreshClips(from.pop())
}
function commitClip(c,id){
  if(hint(c,id))return
  const clips=state.clips.slice()
  clips[id<0?clips.length:id]=c
  replaceClips(clips)
  $('hint').textContent='已应用 '+T.dates(c)+'　→　'+T.range(c)
  $('hint').className=''
}
function drawLanes(){
  $('scale').style.setProperty('--fill',(zoomLevel-1)*100/11+'%')
  $('undoClip').disabled=!past.length
  $('redoClip').disabled=!future.length
  $('lifeSpan').textContent=state.age+'–'+state.end+' 岁 · '+(state.end-state.age)+' 年'
  $('trackNames').innerHTML=tracksUI.map(k=>'<div class="'+k+'">'+T.labels[k]+'<span>'+baselineLabel(k)+'</span></div>').join('')
  const width=Math.max(360,$('strip').clientWidth)*zoomLevel
  $('ruler').style.width=width+'px'
  const ticks=[1,3,6,12,24,36,60,120,240,300].find(n=>width*n/duration()>=64)||600
  let html='<div class="ticks">'
  for(let t=0;t<duration();t+=ticks)html+='<span style="left:'+100*t/duration()+'%">'+T.age(startMonth()+t)+'</span>'
  $('ruler').innerHTML=html+'</div>'+tracksUI.map(k=>'<div class="lane '+k+'" data-track="'+k+'" style="background-size:'+100*ticks/duration()+'% 100%">'+state.clips.map((c,i)=>{
    if(c.track!==k||!placement(c))return ''
    return '<div class="segment '+(selectedClip===i?'chosen':'')+'" data-clip="'+i+'" style="'+placement(c)+'" title="'+T.dates(c)+' · '+T.range(c)+'"><i data-edge="left"></i>'+T.dates(c)+'<br>　'+T.range(c)+'<i data-edge="right"></i></div>'
  }).join('')+'</div>').join('')
  $('clipList').innerHTML=state.clips.map((c,i)=>({c,i})).sort((a,b)=>a.c.at-b.c.at).map(({c,i})=>
    '<div class="row clipItem '+c.track+'"><span><b>'+T.labels[c.track]+'</b>　'+T.dates(c)+'　→　'+T.range(c)+(c.at<startMonth()||c.at+c.len>stopMonth()?'（含界外月份）':'')+'</span><div>'+
     [['edit','详情 / 编辑'],['copy','复制'],['delete','删除']].map(([op,l])=>'<button data-id="'+i+'" data-op="'+op+'">'+l+'</button>').join(' ')+'</div></div>').join('')
}
function monthAt(x){
  const rect=$('ruler').getBoundingClientRect()
  return startMonth()+Math.round((x-rect.left)/rect.width*duration())
}
function dragClip(e,id,mode){
  if(e.button!==0||!e.isPrimary)return
  e.preventDefault()
  const old=id<0?draftClip():state.clips[id]
  const lane=$('ruler').querySelector('[data-track="'+old.track+'"]')
  const startX=e.clientX,origin=monthAt(startX)
  const ghost=document.createElement('div')
  ghost.className='segment ghost'
  const bubble=document.createElement('div')
  bubble.className='dragBubble'
  let next,raf,moved=false,inside=false
  const ctrl=new AbortController()
  const listen=(name,fn)=>window.addEventListener(name,fn,{signal:ctrl.signal})
  function move(ev){
    if(ev.pointerId!==e.pointerId)return
    if(!moved&&Math.hypot(ev.clientX-startX,ev.clientY-e.clientY)<3)return
    moved=true
    const strip=$('strip').getBoundingClientRect()
    if(ev.clientX>strip.right-14)$('strip').scrollLeft+=10
    if(ev.clientX<strip.left+14)$('strip').scrollLeft-=10
    const cur=monthAt(ev.clientX),delta=cur-origin
    next={...old}
    if(mode==='left'){
      const d=clamp(delta,Math.max(startMonth()-old.at,T.data[old.track].from-old.src),old.len-1)
      next.src+=d;next.at+=d;next.len-=d
    }else if(mode==='right')next.len=clamp(old.len+delta,1,Math.min(stopMonth()-old.at,T.end(old.track)-old.src))
    else next.at=clamp(id<0?cur:old.at+delta,startMonth(),Math.max(startMonth(),stopMonth()-old.len))
    const rect=lane.getBoundingClientRect()
    inside=id>=0||(ev.clientX>=strip.left&&ev.clientX<=strip.right&&ev.clientY>=rect.top-5&&ev.clientY<=rect.bottom+5)
    const error=checkClip(next,id)
    if(!ghost.parentNode){lane.append(ghost);document.body.append(bubble)}
    ghost.style.cssText=placement(next)
    ghost.classList.toggle('bad',!!error)
    ghost.textContent=T.range(next)
    bubble.style.left=clamp(ev.clientX-120,4,innerWidth-284)+'px'
    bubble.style.top=Math.max(4,ev.clientY-76)+'px'
    bubble.textContent=T.labels[next.track]+' · '+T.range(next)+'　'+(error||(!inside?'拖到对应轨道':T.dates(next)))
    cancelAnimationFrame(raf)
    raf=requestAnimationFrame(()=>{
      const clips=state.clips.slice()
      clips[id<0?clips.length:id]=next
      paintProjection(error||!inside?result:simulate({...state,clips}))
    })
  }
  function finish(cancel){
    ctrl.abort();cancelAnimationFrame(raf);ghost.remove();bubble.remove()
    if(!document.contains(lane))return
    paintProjection(result)
    if(cancel)return
    if(!moved&&id>=0)return selectClip(id)
    if(!inside){$('hint').textContent='请拖至「'+T.labels[old.track]+'」轨道，或输入年龄后点击添加片段。';return}
    commitClip(next,id)
  }
  listen('pointermove',move)
  listen('pointerup',ev=>{if(ev.pointerId===e.pointerId){move(ev);finish(false)}})
  listen('pointercancel',()=>finish(true))
  listen('blur',()=>finish(true))
  listen('keydown',ev=>{if(ev.key==='Escape')finish(true)})
}
window.addEventListener('keydown',e=>{
  if($('research').hidden||dialog.open||/INPUT|SELECT|TEXTAREA/.test(e.target.tagName)||!(e.ctrlKey||e.metaKey))return
  const key=e.key.toLowerCase()
  if(!['z','y'].includes(key))return
  e.preventDefault()
  if(key==='y'||e.shiftKey)travel(future,past)
  else travel(past,future)
})
window.addEventListener('resize',()=>{if(!$('research').hidden&&$('ruler'))drawLanes()})
window.addEventListener('storage',e=>{
  if(!e.newValue)return
  if(e.key===draftKey){
    const updated=normalize(JSON.parse(e.newValue))
    if(JSON.stringify(state)===JSON.stringify(updated))return
    clearTimeout(saveTimer)
    cancelAnimationFrame(frame);frame=0;clearTimeout(tableTimer)
    state=updated
    clearHistoryEdits()
    if(!$('research').hidden){result=simulate(state);initStudy()}
    else if(!$('risk').hidden)riskPage()
    else{sync();render(true)}
  }
  if(e.key==='wealth-v1')plans=JSON.parse(e.newValue).map(o=>({name:o.name,p:normalize(o.p)}))
})