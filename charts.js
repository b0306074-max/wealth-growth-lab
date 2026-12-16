const colors=['#275fff','#08a990','#eea032']
const formats=[0,1,2,3,4].map(d=>new Intl.NumberFormat('zh-CN',{maximumFractionDigits:d,minimumFractionDigits:d}))
const fmt=(v,d=0)=>formats[d].format(v)
const money=v=>Math.abs(v)>=1e8?fmt(v/1e8,2)+' 亿':Math.abs(v)>=1e4?fmt(v/1e4,2)+' 万':fmt(v)+' 元'
function chart(node,data,lines,large=false){
  if(!node.firstChild) node.innerHTML='<div class="legend">'+lines.map(([,label],i)=>'<span style="--c:'+colors[i]+'">'+label+'</span>').join('')+'</div><canvas tabindex="0" aria-label="左右键查看各年龄数据"></canvas><output hidden></output>'
  const canvas=node.querySelector('canvas'), tip=node.querySelector('output')
  const w=canvas.clientWidth,h=canvas.clientHeight
  if(!w)return
  const ctx=canvas.getContext('2d'),scale=devicePixelRatio
  tip.hidden=true
  if(canvas.width!==Math.round(w*scale))canvas.width=Math.round(w*scale)
  if(canvas.height!==Math.round(h*scale))canvas.height=Math.round(h*scale)
  ctx.setTransform(scale,0,0,scale,0,0)
  ctx.lineWidth=1
  const values=data.flatMap(row=>lines.map(([key])=>row[key]))
  const min=Math.min(0,...values),max=Math.max(1,...values)
  const raw=(max-min)/(large?5:4),unit=10**Math.floor(Math.log10(raw))
  const step=[1,1.5,2,2.5,3,4,5,6,8,10].find(i=>unit*i>=raw)*unit
  const lo=Math.floor(min/step),hi=Math.ceil(max/step)
  const x=i=>54+i*(w-76)/(data.length-1),y=v=>14+(hi-v/step)*(h-48)/(hi-lo)
  let current=data.length-1
  function draw(index){
    ctx.lineWidth=1
    ctx.clearRect(0,0,w,h)
    ctx.font='12px Arial'
    ctx.fillStyle='#72829a'
    ctx.textAlign='right'
    for(let i=lo;i<=hi;i++){
      const value=i*step
      ctx.fillText(Math.abs(value)>=1e8?+(value/1e8).toFixed(3)+'亿':Math.abs(value)>=1e4?+(value/1e4).toFixed(3)+'万':+value.toPrecision(4),47,y(value)+4)
      ctx.strokeStyle='#dfe6ef'
      ctx.setLineDash([3,4])
      ctx.beginPath()
      ctx.moveTo(54,y(value));ctx.lineTo(w-22,y(value));ctx.stroke()
    }
    ctx.textAlign='center'
    const n=Math.min(data.length-1,Math.max(2,Math.floor((w-76)/65)))
    for(let i=0;i<=n;i++){
      const j=Math.round((data.length-1)*i/n)
      ctx.fillText(data[j].age+'岁',x(j),h-6)
    }
    lines.forEach(([k],i)=>{
      ctx.beginPath()
      data.forEach((r,j)=>ctx.lineTo(x(j),y(r[k])))
      ctx.strokeStyle=colors[i]
      ctx.lineWidth=i?2.2:3
      ctx.setLineDash(i===2?[6,4]:[])
      ctx.stroke()
      if(!i){
        const grad=ctx.createLinearGradient(0,0,0,h)
        grad.addColorStop(0,'#326dff38');grad.addColorStop(1,'#326dff02')
        ctx.lineTo(w-22,y(0));ctx.lineTo(54,y(0));ctx.fillStyle=grad;ctx.fill()
      }
      ctx.setLineDash([])
      ctx.beginPath();ctx.arc(x(index),y(data[index][k]),4,0,7)
      ctx.fillStyle=colors[i];ctx.fill();ctx.strokeStyle='white';ctx.lineWidth=1.5;ctx.stroke()
    })
  }
  function show(i){
    if(!tip.hidden&&current===i)return
    current=Math.max(0,Math.min(data.length-1,i))
    draw(current)
    const r=data[current]
    tip.innerHTML='<b>'+r.age+' 岁</b>'+lines.map(([k,l])=>'<br>'+l+'　¥'+fmt(r[k],2)).join('')
    tip.hidden=false
    tip.style.left=Math.max(0,Math.min(w-tip.offsetWidth,x(current)+12))+'px'
  }
  canvas.onpointerdown=canvas.onpointermove=e=>show(Math.round((e.offsetX-54)/(w-76)*(data.length-1)))
  canvas.onpointerleave=canvas.onblur=()=>{tip.hidden=true;draw(data.length-1)}
  canvas.onkeydown=e=>{if(['ArrowLeft','ArrowRight'].includes(e.key))show(current+(e.key==='ArrowLeft'?-1:1))}
  draw(current)
}