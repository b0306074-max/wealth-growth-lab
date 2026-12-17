// Leaflet owns gestures, transforms, tile geometry, parent/child retention and fading.
const HomeAtlas=(()=>{
  const world=new Path2D(landPath)
  const points=[['北美洲',-105,58],['南美洲',-56,-17],['欧洲',27,56],['亚洲',85,49],['非洲',17,8],['大洋洲',130,-23],['太平洋',-145,12],['印度洋',76,-19],['大西洋',-33,23]]
  const Overview=L.GridLayer.extend({
    createTile({x,y,z}){
      const c=document.createElement('canvas')
      c.width=c.height=256
      const ctx=c.getContext('2d'),scale=256*2**z/3600
      ctx.setTransform(scale,0,0,scale,-256*x,-256*y)
      ctx.fillStyle='#eff1e7'
      ctx.fill(world,'evenodd')
      ctx.strokeStyle='#c1d1c6'
      ctx.lineWidth=.8/scale
      ctx.stroke(world)
      return c
    }
  })
  // Only keep recently displayed, detached image nodes. No offline downloads or cache overrides.
  const recent=new Map()
  function streets(map,status){
    const waiting=new Map(),active=new Set()
    let timer,stopped=false,moving=false,errors=0,wheelUntil=0
    const wheel=()=>{wheelUntil=performance.now()+225}
    map.getContainer().addEventListener('wheel',wheel,{passive:true})
    const layer=L.gridLayer({minZoom:5,maxZoom:18,noWrap:true,keepBuffer:2,
      updateWhenIdle:true,updateWhenZooming:false,zIndex:2})
    const key=({x,y,z})=>z+'/'+x+'/'+y
    function schedule(ms){
      clearTimeout(timer)
      if(!stopped&&!moving)timer=setTimeout(pump,ms)
    }
    function pump(){
      if(stopped||moving)return
      const delay=wheelUntil-performance.now()
      if(delay>0){schedule(delay);return}
      const z=Math.round(map.getZoom())
      if(z<5)return
      const center=map.project(map.getCenter(),z).divideBy(256)
      const half=map.getSize().divideBy(512*2**(map.getZoom()-z))
      const queue=[]
      for(const [img,entry] of waiting){
        const c=entry.coords
        if(c.z!==z)continue
        const dx=Math.abs(c.x+.5-center.x),dy=Math.abs(c.y+.5-center.y)
        if(dx>=half.x+.5||dy>=half.y+.5)continue
        queue.push({img,entry,distance:dx*dx+dy*dy})
      }
      queue.sort((a,b)=>a.distance-b.distance)
      for(const {img,entry} of queue){
        if(active.size>=16)break
        waiting.delete(img)
        active.add(img)
        const finish=error=>{
          img.onload=img.onerror=null
          active.delete(img)
          if(stopped)return
          if(error){
            errors++
            status.textContent='部分街道未加载 · '
          }else img.dataset.ready='1'
          entry.done(error,img)
          schedule(0)
        }
        img.onload=()=>finish(null)
        img.onerror=()=>finish(new Error('Tile unavailable'))
        img.fetchPriority=active.size<=2?'high':'auto'
        img.src='https://tile.openstreetmap.org/'+key(entry.coords)+'.png'
      }
    }
    layer.createTile=function(coords,done){
      const id=key(coords),cached=recent.get(id)
      recent.delete(id)
      if(cached&&performance.now()-cached.time<120000){
        const img=cached.img
        img.className=''
        img.style.cssText=''
        requestAnimationFrame(()=>{if(!stopped&&img.isConnected)done(null,img)})
        return img
      }
      const img=new Image()
      img.alt=''
      img.decoding='async'
      waiting.set(img,{coords,done})
      schedule(24)
      return img
    }
    layer.on('tileunload',({tile,coords})=>{
      waiting.delete(tile)
      if(active.delete(tile)){
        tile.onload=tile.onerror=null
        tile.removeAttribute('src')
        schedule(0)
      }
      if(tile.dataset.ready){
        recent.set(key(coords),{img:tile,time:performance.now()})
        if(recent.size>144)recent.delete(recent.keys().next().value)
      }
    })
    map.on('movestart',()=>{moving=true;clearTimeout(timer)})
    map.on('moveend',()=>{
      moving=false
      if(errors){status.textContent='';errors=0}
      schedule(24)
    })
    layer.addTo(map)
    return ()=>{
      stopped=true
      clearTimeout(timer)
      map.getContainer().removeEventListener('wheel',wheel)
    }
  }
  function mount(node,homes,selected,owned,view){
    const map=L.map(node,{zoomControl:false,attributionControl:false,zoomSnap:.25,
      wheelPxPerZoomLevel:155,wheelDebounceTime:65,zoomAnimationThreshold:4,
      minZoom:0,maxZoom:18,maxBounds:[[-85,-180],[85,180]],maxBoundsViscosity:.94,
      fadeAnimation:true,zoomAnimation:true,inertia:true})
    const start=()=>Math.max(0,Math.floor(Math.log2(Math.min(node.clientWidth,node.clientHeight*2)/256)*4)/4)
    function reset(){map.setView([17,7],start(),{animate:false})}
    if(view)map.setView(view.center,view.zoom)
    else reset()
    new Overview({noWrap:true,maxNativeZoom:7,keepBuffer:1,zIndex:1}).addTo(map)
    const stop=streets(map,document.getElementById('tiles'))
    const tags=points.map(([text,lng,lat])=>L.marker([lat,lng],{interactive:false,keyboard:false,
      icon:L.divIcon({className:'regionName',html:text,iconSize:[90,20]})}))
    const visible=new Map()
    // Cull outside the viewport; dense cells share a marker until zoomed in.
    function refresh(){
      const z=map.getZoom(),bounds=map.getBounds().pad(.15)
      for(const tag of tags){
        if(z>=1.6&&z<4.5){if(!map.hasLayer(tag))tag.addTo(map)}
        else tag.remove()
      }
      const cells=new Map(),wanted=new Set()
      for(const g of homes){
        if(!bounds.contains(g))continue
        const pt=map.project(g)
        const key=homes.length<=40||z>=17?g.id:Math.floor(pt.x/110)+','+Math.floor(pt.y/50)
        if(!cells.has(key))cells.set(key,[])
        cells.get(key).push(g)
      }
      for(const group of cells.values()){
        const g=group[0],many=group.length>1
        wanted.add(g.id)
        let marker=visible.get(g.id)
        if(!marker){
          marker=L.marker(g,{keyboard:false,riseOnHover:true,icon:L.divIcon({
            className:'priceMarker',iconSize:[0,0],html:'<button class="pin"></button>'})}).addTo(map)
          visible.set(g.id,marker)
        }
        const btn=marker.getElement().firstChild
        btn.dataset.city=many?'':g.id
        btn.textContent=many?group.length+' 套':g.city+' '+(owned(g)?'✓':g.price/10000+'万')
        btn.classList.toggle('on',!many&&selected===g)
        btn.style.marginTop=g.id==='h1'&&z<3.6?'-40px':'0'
        btn.onclick=many?e=>{e.stopPropagation();map.setView(g,Math.min(18,z+2))}:null
        marker.setZIndexOffset(g===selected?1000:0)
      }
      for(const [id,marker] of visible)if(!wanted.has(id)){marker.remove();visible.delete(id)}
    }
    map.on('moveend',refresh)
    refresh()
    let disposed=false,zooming=false
    map.on('zoomstart',()=>{zooming=true})
    map.on('zoomend',()=>{zooming=false})
    const resize=new ResizeObserver(()=>{
      if(!disposed)map.invalidateSize({pan:true,animate:false})
    })
    resize.observe(node)
    node.parentElement.querySelectorAll('[data-z]').forEach(btn=>btn.onclick=()=>{
      if(+btn.dataset.z)map.setZoom(map.getZoom()+Number(btn.dataset.z))
      else reset()
    })
    return {
      refresh,
      select(g,locate){
        selected=g
        if(locate||map.getZoom()>start()+.5){
          const z=locate?11:map.getZoom()
          map.setView(g,z,{animate:map.getBounds().contains(g)&&Math.abs(map.getZoom()-z)<=3})
        }
        refresh()
      },
      close(){
        const saved={center:map.getCenter(),zoom:map.getZoom()}
        disposed=true
        resize.disconnect()
        stop()
        map.off('moveend',refresh)
        // Leaflet's CSS transition still needs its map pane after the view is detached.
        if(zooming)map.once('zoomend',()=>queueMicrotask(()=>map.remove()))
        else map.remove()
        return saved
      }
    }
  }
  return {mount}
})()
