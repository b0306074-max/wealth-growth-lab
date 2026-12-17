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
  let root,rows,account,page='map',focus=homes[0],zoom=2,cx=.52,cy=.45,observer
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
  const icons={
    map:'M3 6l6-3 6 3 6-3v15l-6 3-6-3-6 3zM9 3v15m6 3V6',
    yard:'M3 10l9-7 9 7v11h-7v-7h-4v7H3z',
    shop:'M4 7h16l1 14H3zM8 9V6a4 4 0 018 0v3',
    wallet:'M20 8V5H5a2 2 0 000 4h16v11H5a2 2 0 01-2-2V7m18 6h-5v3h5',
    find:'M17 10a7 7 0 11-14 0 7 7 0 0114 0m-2 5 6 6',
    globe:'M22 12a10 10 0 11-20 0 10 10 0 0120 0M2 12h20M12 2q-9 10 0 20 9-10 0-20'
  }
  const icon=k=>`<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round" stroke-linecap="round" aria-hidden="true"><path d="${icons[k]}"/></svg>`
  const options=()=>homes.map(h=>`<button data-city="${h.id}">${h.city} · ${h.name}<b>${h.price/10000} 万</b></button>`).join('')
  function world(){
    return `<div id="atlas" tabindex="0" aria-label="地图，方向键移动，加减键缩放">
      <div id="geo"></div><div class="atlasTools float"><button data-z="0" title="全球视野" aria-label="全球视野">${icon('globe')}</button><button data-z="1" aria-label="放大">＋</button><button data-z="-1" aria-label="缩小">−</button></div>
      <div class="credit"><span id="tiles"></span>Natural Earth · <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">© OpenStreetMap contributors</a></div></div>
      <div class="finder float"><label>${icon('find')}<input id="lookup" placeholder="搜索城市或房源" aria-label="搜索城市或房源"></label><div id="matches">${options()}</div></div>
      <div class="listing float"><button class="vista" data-preview><span>模拟房源</span></button>
      <div class="line"><h2>${focus.name}</h2><div><button data-step="-1" aria-label="上一套">‹</button><button data-step="1" aria-label="下一套">›</button></div></div>
      <p>${focus.city}　·　${focus.size} m²　·　${focus.info}</p>
      <div class="line"><b>${focus.price/10000} 万元</b>${action(focus)}</div></div>`
  }
  function shop(){
    return `<div class="showroom"><div class="line"><h2>汽车展厅</h2><span>模拟商品　/　已拥有 ${cars.filter(owned).length} 辆</span></div>
    <div class="catalog">${cars.map(c=>`<section><div class="line"><h2>${c.name}</h2><span>${owned(c)?'✓ 已拥有':c.info}</span></div>
    <button class="display" data-car="${c.id}" aria-label="查看${c.name}">${Residence.photo(c)}</button>
    <div class="line"><b>${money(c.price)}</b>${action(c)}</div></section>`).join('')}</div></div>`
  }
  function house(){
    const list=homes.filter(owned),fleet=cars.filter(owned),inside=page==='room'
    if(!list.includes(focus)&&list.length)focus=list[0]
    return `<div class="estateStage"><div class="model">${inside?Residence.inside(account.fabric):Residence.outside(fleet)}</div></div>
    <div class="place float">${list.length?`<select id="property" aria-label="选择住宅">${list.map(g=>`<option value="${g.id}" ${focus===g?'selected':''}>${g.city} · ${g.name}</option>`).join('')}</select>`:'样板住宅'}</div>
    <div class="dock float">${inside?'沙发配色'+fabrics.map(([n,color],i)=>`<button title="${n}" aria-label="${n}" class="swatch ${i===account.fabric?'chosen':''}" style="background:${color}" data-fabric="${i}"></button>`).join(''):
    `<button data-go="shop">停车场　${fleet.length} / 6　＋</button>`}
    <button class="dark" data-go="${inside?'yard':'room'}">${inside?'返回庭院':'进入室内'} →</button></div>`
  }
  function close(){observer?.disconnect();observer=null;root?.querySelector('dialog')?.close()}
  function draw(){
    close()
    root.className='mode-'+page
    root.innerHTML=`<div class="lifeBar float">${[['map','地图找房'],['yard','我的住宅'],['shop','购物商城']].map(([k,n])=>`<button class="${page===k||page==='room'&&k==='yard'?'dark':''}" data-go="${k}">${icon(k)}${n}</button>`).join('')}</div>
    <button class="funds float" data-wallet aria-label="个人资产">${icon('wallet')}<b id="years"></b><b id="left"></b>⌄</button>
    <div class="wallet float" hidden><div class="line"><h2>个人资产</h2><button data-wallet>×</button></div>
    <label>推演年龄<input aria-label="休闲年龄" type="range" id="lifeAge" min="${rows[0].age}" max="${rows.at(-1).age}" value="${account.age}"></label>
    <div class="line">实际购买力<b id="worth"></b></div><div class="line">已购资产<b id="spent"></b></div>
    <div class="holdings">${goods.filter(owned).map(g=>`<button ${g.city?'data-house':'data-car'}="${g.id}">${g.name}<span>${money(g.price)}</span></button>`).join('')}</div>
    <p>可用资金为所选年龄的实际购买力减去已购资产。切换年龄和方案保留物品，差额期间暂停购买。消费不改变推演。</p>
    <div class="line"><small id="saved"></small><button data-reset>重置休闲账户</button></div></div>
    ${page==='map'?world():page==='shop'?shop():house()}<dialog id="inspect"></dialog>`
    const stage=root.querySelector('.estateStage')
    if(stage)stage.scrollLeft=(stage.scrollWidth-stage.clientWidth)/2
    el('lifeAge').oninput=e=>{account.age=+e.target.value;balance()}
    el('lifeAge').onchange=save
    if(el('property'))el('property').onchange=e=>{focus=homes.find(h=>h.id===e.target.value);draw();save()}
    balance()
    if(page==='map'){
      map()
      const input=el('lookup')
      input.oninput=()=>{
        const hits=homes.filter(h=>(h.city+h.name).includes(input.value.trim()))
        el('matches').querySelectorAll('button').forEach((b,i)=>b.hidden=!hits.includes(homes[i]))
        el('matches').classList.toggle('empty',!hits.length)
      }
      input.onkeydown=e=>{
        if(e.key==='Enter')el('matches').querySelector('button:not([hidden])')?.click()
        if(e.key==='Escape')input.blur()
      }
    }
  }
  function detail(g){
    const panel=el('inspect')
    panel.innerHTML=`<div class="line"><h2>${g.name}</h2><button data-dismiss>×</button></div>
    ${g.city?'<img src="villa.webp" alt="样板住宅">':Residence.photo(g)}
    <p>${g.city?g.city+' · '+g.size+' m² · 统一样板住宅':'模拟车型 · 原价回收'}　/　${g.info}</p>
    <div class="line"><b>${money(g.price)}</b>${action(g)}</div>`
    balance();panel.showModal()
  }
  function click(e){
    const btn=e.target.closest('button')
    const wallet=root.querySelector('.wallet')
    if(!e.target.closest('.wallet,.funds'))wallet.hidden=true
    if(!btn)return
    const d=btn.dataset,g=goods.find(g=>g.id===(d.city||d.house||d.buy||d.sell||d.car))
    if('wallet'in d){wallet.hidden=!wallet.hidden;return}
    if('dismiss'in d)return el('inspect').close()
    if('preview'in d||d.car)return detail(g||focus)
    if('z'in d)return
    if(d.step){
      focus=homes[(homes.indexOf(focus)+homes.length+Number(d.step))%homes.length]
      if(zoom>2)[cx,cy]=project(focus)
    }
    else if(d.go){page=d.go;window.scrollTo(0,0)}
    else if(d.city||d.house){
      focus=g
      if(d.house)page='yard'
      if(d.city){[cx,cy]=project(g);zoom=11}
    }
    else if('reset'in d){
      if(!confirm('清空休闲账户内全部房产、车辆与配色？主页推演不受影响。'))return
      account=fresh();page='map';focus=homes[0];resetMap()
    }else if(d.buy){
      if(!g||owned(g)||budget()-value()<g.price||!confirm('模拟购买 '+g.name+'，扣除 '+money(g.price)+'？'))return
      account.ids.push(g.id)
      if(g.city){focus=g;page='yard';window.scrollTo(0,0)}
    }else if(d.sell){
      if(!g||g.city||!owned(g)||!confirm('出售 '+g.name+'，收回 '+money(g.price)+'？'))return
      account.ids=account.ids.filter(id=>id!==g.id)
    }else if(d.fabric!==undefined)account.fabric=+d.fabric
    else return
    draw();save()
    if(d.buy||d.sell){
      const msg=document.createElement('div')
      msg.className='receipt float';msg.role='status'
      msg.innerHTML=g.name+(d.sell?' 已出售':g.city?' 已入住':' 已停入庭院 <button data-go="yard">去查看 →</button>')
      root.append(msg);setTimeout(()=>msg.remove(),3800)
    }
  }
  function open(node,data){
    if(!root)for(const file of ['villa.webp','autos.webp','lounge.webp']){
      const image=new Image()
      image.fetchPriority=file==='villa.webp'?'high':'low'
      image.src=file
    }
    root=node;rows=data;account=read();root.onclick=click;draw();save()
  }
  const project=({lng,lat})=>[lng/360+.5,.5-Math.asinh(Math.tan(lat*Math.PI/180))/(2*Math.PI)]
  function resetMap(){cx=.52;cy=.45;zoom=2}

  function map(){
    const box=el('atlas'),geo=el('geo'),tiles=new Map(),pins=[]
    const size=()=>zoom===2?Math.min(box.clientWidth,box.clientHeight*2.25,1960):256*2**zoom
    geo.innerHTML='<svg viewBox="0 0 3600 3600"><path fill="#eff1e7" fill-rule="evenodd" stroke="#c1d1c6" stroke-width="1.7" d="'+landPath+'"/></svg>'
    const land=geo.firstChild
    const labels=[['北美洲',-105,58],['南美洲',-56,-17],['欧洲',27,56],['亚洲',85,49],['非洲',17,8],['大洋洲',130,-23],['太平洋',-145,12],['印度洋',76,-19],['大西洋',-33,23]].map(([name,lng,lat])=>{
      const tag=document.createElement('span');tag.textContent=name;geo.append(tag)
      return [tag,...project({lng,lat})]
    })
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
      for(const [tag,x,y] of labels){tag.hidden=zoom>=5||s<760;tag.style.left=x*s+'px';tag.style.top=y*s+'px'}
      pins.forEach((pin,i)=>{
        const [x,y]=project(homes[i])
        pin.style.left=x*s+'px';pin.style.top=y*s+'px'
        pin.style.marginTop=i===1&&s<1800?'-41px':i===3&&s<400?'18px':'0'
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
    let lastWheel=-Infinity
    box.onwheel=e=>{
      e.preventDefault()
      if(e.timeStamp-lastWheel<140)return
      lastWheel=e.timeStamp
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
