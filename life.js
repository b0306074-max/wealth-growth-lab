const Life=(()=>{
  const homes=[
    ['杭州','湖畔小筑',30.25,120.14,268,89,'两室 · 临湖','#a9744f'],
    ['东京','青山公寓',35.665,139.715,410,64,'两室 · 近地铁','#43596c'],
    ['巴黎','左岸花园',48.85,2.34,520,76,'两室 · 露台','#966652'],
    ['纽约','河岸阁楼',40.73,-74,690,94,'三室 · 河景','#344654'],
    ['悉尼','海风庭院',-33.86,151.21,760,155,'四室 · 庭院','#c19151'],
    ['开普敦','山麓别院',-33.93,18.42,128,106,'三室 · 山景','#818459']
  ].map(([city,name,lat,lng,wan,size,info,tone],i)=>({id:'h'+i,city,name,lat,lng,price:wan*10000,size,info,tone}))
  const cars=[
    ['晴空 C1','城市两厢',9.8,'#2da99a',1],['远川 S5','舒适轿车',18.6,'#3973ca',0],
    ['松林 X7','运动越野',32,'#446b52',1],['流火 R','双门跑车',68,'#d75343',2],
    ['月石 E9','行政轿车',89,'#474956',0],['日曜 GT','运动轿跑',135,'#efa32a',2]
  ].map(([name,info,wan,color,shape],i)=>({id:'c'+i,name,info,price:Math.round(wan*10000),color,shape}))
  const categories={cars,furniture:[],appliances:[],decor:[]}
  const goods=[...homes,...Object.values(categories).flat()], fabrics=[['海湾蓝','#38728d'],['焦糖棕','#bd7348'],['鼠尾草绿','#779777']]
  const key='lab.leisure.v1',money=n=>'¥'+n.toLocaleString('zh-CN')
  let root,rows,account,page='map',focus=homes[0],zoom=2,cx=.55,cy=.44,observer
  const el=id=>root.querySelector('#'+id)
  const owned=g=>account.ids.includes(g.id)
  const value=()=>goods.filter(owned).reduce((n,g)=>n+g.price,0)
  const budget=()=>Math.floor(rows.find(r=>r.age===account.age).real)
  const fresh=()=>({age:rows.at(-1).age,ids:[],fabric:0})
  function read(){
    let a
    try{a=JSON.parse(localStorage.getItem(key))}catch{}
    if(!a||!Array.isArray(a.ids))return fresh()
    return {age:rows.some(r=>r.age===a.age)?a.age:rows.at(-1).age,ids:goods.filter(g=>a.ids.includes(g.id)).map(g=>g.id),fabric:fabrics[a.fabric]?a.fabric:0}
  }
  function save(){
    try{localStorage.setItem(key,JSON.stringify(account));el('saved').textContent='已自动保存'}
    catch{el('saved').textContent='本次未能保存'}
  }
  function action(g){
    return owned(g)?g.city?'<button data-go="yard">进入住宅 →</button>':'<button data-sell="'+g.id+'">原价出售</button>':
      '<button class="blue" data-buy="'+g.id+'">模拟购买</button>'
  }
  function balance(){
    const b=budget(),v=value()
    el('years').textContent=account.age+' 岁'
    el('worth').textContent=money(b)
    el('spent').textContent=money(v)
    el('left').textContent=b<v?'差额 '+money(v-b):money(b-v)
    el('left').style.color=b<v?'#b64332':'#15816f'
    root.querySelectorAll('[data-buy]').forEach(btn=>{
      btn.disabled=goods.find(g=>g.id===btn.dataset.buy).price>b-v
      btn.textContent=btn.disabled?'预算不足':'模拟购买'
    })
  }
  function world(){
    return `<div class="housing"><div id="atlas" tabindex="0" aria-label="地图，方向键移动，加减键缩放">
      <div id="geo"></div><div class="tools"><button data-z="1">＋</button><button data-z="-1">−</button><button data-z="0">全球</button></div>
      <div class="credit"><span id="tiles"></span>Natural Earth · <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">© OpenStreetMap contributors</a></div></div>
      <div class="listing"><div class="row"><h2>地图找房</h2><em>模拟房源</em></div>
      <div class="choices">${homes.map(g=>`<button data-city="${g.id}" class="${g===focus?'on':''}">${g.city}${owned(g)?' ✓':''}</button>`).join('')}</div>
      <div class="vista">${Residence.outside([],focus.tone)}</div>
      <h2>${focus.city} · ${focus.name}</h2>${focus.size} m²　${focus.info}
      <div class="row"><b>${money(focus.price)}</b>${action(focus)}</div>
      <small>城市示意点 · 统一住宅模板 · 全款购买</small></div></div>`
  }
  function shop(){
    return '<div class="row"><h2>汽车商城</h2><em>模拟商品 · 每款限一辆</em></div><div class="catalog">'+cars.map(c=>`
      <div class="product"><div style="background:linear-gradient(160deg,#f4f7fa,${c.color}22)">${Residence.photo(c)}</div>
      <div class="row"><h2>${c.name}</h2>${owned(c)?'已拥有':c.info}</div>
      <div class="row"><b>${money(c.price)}</b>${action(c)}</div></div>`).join('')+'</div><p>车辆按原价回收。家具、家电与装饰品暂未上架。</p>'
  }
  function house(){
    const list=homes.filter(owned),fleet=cars.filter(owned),inside=page==='room'
    if(!list.includes(focus)&&list.length)focus=list[0]
    return `<div class="row"><div class="choices">${list.length?list.map(g=>`<button data-house="${g.id}" class="${focus===g?'on':''}">${g.city} · ${g.name}</button>`).join(''):'<em>样板住宅 · 尚未购买</em>'}</div>
    <button class="blue" data-go="${inside?'yard':'room'}">${inside?'返回庭院':'进入室内'} →</button></div>
    <div class="room">${inside?Residence.inside(fabrics[account.fabric][1]):Residence.outside(fleet,focus.tone)}</div>
    <div class="choices">${inside?'沙发配色 · 免费替换 '+fabrics.map(([n],i)=>'<button class="'+(i===account.fabric?'on':'')+'" data-fabric="'+i+'">'+n+'</button>').join(''):
    '共享停车场 · '+fleet.length+' / 6　'+(fleet.map(c=>c.name).join('、')||'暂无车辆')+' <button data-go="shop">去选车 →</button>'}</div>
    ${!inside&&fleet.length>3?'<div class="overflowCars">'+fleet.slice(3).map(c=>Residence.photo(c)).join('')+'</div>':''}`
  }
  function close(){observer?.disconnect();observer=null}
  function draw(){
    close()
    root.innerHTML=`<div class="row lifeBar"><div class="choices">${[['map','地图找房'],['yard','我的住宅'],['shop','购物商城']].map(([k,n])=>'<button class="'+(page===k||page==='room'&&k==='yard'?'on':'')+'" data-go="'+k+'">'+n+'</button>').join('')}</div>
    <div><small id="saved">本地账户</small> <button data-reset>重置休闲账户</button></div></div>
    <article class="wallet"><label><b id="years"></b><input aria-label="休闲年龄" type="range" id="lifeAge" min="${rows[0].age}" max="${rows.at(-1).age}" value="${account.age}"></label>
    <div>实际购买力<b id="worth"></b></div><div>已购资产<b id="spent"></b></div><div>可用资金<b id="left"></b></div></article>
    <article>${page==='map'?world():page==='shop'?shop():house()}</article>
    <p>按所选年龄的净资产折算为起点人民币，含已启用冲击。切换年龄或方案保留物品并重算余额，出现差额时暂停购买。仅本地模拟，不影响推演。</p>`
    el('lifeAge').oninput=e=>{account.age=+e.target.value;balance()}
    el('lifeAge').onchange=save
    balance()
    if(page==='map')map()
  }
  function click(e){
    const btn=e.target.closest('button')
    if(!btn)return
    const d=btn.dataset,g=goods.find(g=>g.id===(d.city||d.house||d.buy||d.sell))
    if('z'in d)return
    if(d.go)page=d.go
    else if(d.city||d.house){
      focus=g
      if(d.city){[cx,cy]=project(g);zoom=11}
    }else if('reset'in d){
      if(!confirm('清空休闲账户内全部房产、车辆与配色？主页推演不受影响。'))return
      account=fresh();page='map';focus=homes[0];resetMap()
    }else if(d.buy){
      if(!g||owned(g)||budget()-value()<g.price||!confirm('模拟购买 '+g.name+'，扣除 '+money(g.price)+'？'))return
      account.ids.push(g.id)
      if(g.city){focus=g;page='yard'}
    }else if(d.sell){
      if(!g||g.city||!owned(g)||!confirm('出售 '+g.name+'，收回 '+money(g.price)+'？'))return
      account.ids=account.ids.filter(id=>id!==g.id)
    }else if(d.fabric!==undefined)account.fabric=+d.fabric
    else return
    draw();save()
  }
  function open(node,data){
    root=node;rows=data;account=read();root.onclick=click;draw();save()
  }
  const project=({lng,lat})=>[lng/360+.5,.5-Math.asinh(Math.tan(lat*Math.PI/180))/(2*Math.PI)]
  function resetMap(){cx=.55;cy=.44;zoom=2}

  function map(){
    const box=el('atlas'),geo=el('geo'),tiles=new Map(),pins=[]
    const size=()=>zoom===2?Math.min(box.clientWidth,box.clientHeight*2):256*2**zoom
    geo.innerHTML='<svg viewBox="0 0 3600 3600"><path fill="#b4cdb9" d="'+landPath+'"/></svg>'
    const land=geo.firstChild
    homes.forEach(g=>{
      const pin=document.createElement('button')
      pin.className='pin'+(g===focus?' on':'')
      pin.dataset.city=g.id
      pin.textContent=g.city+' '+(owned(g)?'✓':g.price/10000+'万')
      geo.append(pin);pins.push(pin)
    })
    function paint(){
      const w=box.clientWidth,h=box.clientHeight,s=size()
      cx=Math.max(0,Math.min(1,cx));cy=Math.max(.04,Math.min(.96,cy))
      const ox=Math.round(w/2-cx*s),oy=Math.round(h/2-cy*s)
      geo.style.transform='translate('+ox+'px,'+oy+'px)'
      land.style.cssText='position:absolute;width:'+s+'px;height:'+s+'px;max-width:none'
      pins.forEach((pin,i)=>{
        const [x,y]=project(homes[i])
        pin.style.left=x*s+'px';pin.style.top=y*s+'px'
        pin.style.marginTop=i===1&&s<1800?'-32px':i===3&&s<400?'18px':'0'
      })
      const keep=new Set(),limit=2**zoom
      if(zoom>=5)for(let x=Math.max(0,Math.floor(-ox/256));x<Math.min(limit,(w-ox)/256);x++)
        for(let y=Math.max(0,Math.floor(-oy/256));y<Math.min(limit,(h-oy)/256);y++){
          const key=[zoom,x,y].join('/')
          keep.add(key)
          if(tiles.has(key))continue
          const img=new Image()
          img.style.cssText='position:absolute;left:'+256*x+'px;top:'+256*y+'px;display:none'
          img.onload=()=>img.style.display='block'
          img.onerror=()=>{if(img.isConnected)el('tiles').textContent='街道图未加载 · '}
          img.src='https://tile.openstreetmap.org/'+key+'.png'
          tiles.set(key,img);geo.append(img)
        }
      for(const [k,img] of tiles)if(!keep.has(k)){img.remove();tiles.delete(k)}
      if(zoom<5)el('tiles').textContent=''
    }
    function scale(delta,x=0,y=0){
      const old=size()
      if(!delta)resetMap()
      else{
        zoom=Math.max(2,Math.min(17,zoom+delta))
        cx+=x*(1/old-1/size());cy+=y*(1/old-1/size())
        if(zoom===2)resetMap()
      }
      paint()
    }
    box.querySelectorAll('[data-z]').forEach(b=>b.onclick=()=>scale(+b.dataset.z))
    box.onwheel=e=>{
      e.preventDefault()
      const r=box.getBoundingClientRect()
      scale(-Math.sign(e.deltaY),e.clientX-r.x-r.width/2,e.clientY-r.y-r.height/2)
    }
    box.onkeydown=e=>{
      if(e.key==='+'||e.key==='-')scale(e.key==='+'?1:-1)
      if(e.key.startsWith('Arrow')){
        e.preventDefault()
        cx+=((e.key==='ArrowRight')-(e.key==='ArrowLeft'))*70/size()
        cy+=((e.key==='ArrowDown')-(e.key==='ArrowUp'))*70/size()
        paint()
      }
    }
    const pts=new Map()
    let dist=0
    const span=()=>{const [a,b]=pts.values();return Math.hypot(a.clientX-b.clientX,a.clientY-b.clientY)}
    box.onpointerdown=e=>{
      if(e.target.closest('button,a'))return
      box.setPointerCapture(e.pointerId);pts.set(e.pointerId,e)
      if(pts.size===2)dist=span()
    }
    box.onpointermove=e=>{
      const p=pts.get(e.pointerId)
      if(!p)return
      pts.set(e.pointerId,e)
      if(pts.size===2){
        const ratio=span()/dist
        if(ratio>1.42||ratio<.7){scale(ratio>1?1:-1);dist=span()}
      }else{
        cx-=(e.clientX-p.clientX)/size();cy-=(e.clientY-p.clientY)/size();paint()
      }
    }
    box.onlostpointercapture=e=>pts.delete(e.pointerId)
    observer=new ResizeObserver(paint);observer.observe(box);paint()
  }
  return {open,close}
})()
