const Residence=(()=>{
  const repeat=(n,f)=>Array.from({length:n},(_,i)=>f(i)).join('')
  const rect=(x,y,w,h,c,r=0)=>'<rect x="'+x+'" y="'+y+'" width="'+w+'" height="'+h+'" rx="'+r+'" fill="'+c+'"/>'
  const path=(d,c)=>'<path d="'+d+'" fill="'+c+'"/>'
  const group=(x,y,s,svg)=>'<g transform="translate('+x+' '+y+') scale('+s+')">'+svg+'</g>'
  const frame=(body,box='0 0 900 520')=>`<svg viewBox="${box}" width="100%" aria-hidden="true" style="display:block;height:auto">
  <defs><linearGradient id="skyLife" x2="0" y2="1"><stop stop-color="#9ed5f2"/><stop offset="1" stop-color="#fff6dd"/></linearGradient>
  <linearGradient id="glassLife" x2=".4" y2="1"><stop stop-color="#22415a"/><stop offset="1" stop-color="#94b7bc"/></linearGradient></defs>${body}</svg>`
  function car({color,shape}){
    const roof=['M52 52L90 22Q100 18 149 21L202 53','M35 51L54 13H155L194 52','M34 56L112 30H157L203 56'][shape]
    return `<ellipse cx="121" cy="97" rx="115" ry="7" fill="#23355433"/>
      ${path(roof+'Z',color)}<g transform="translate(12 5) scale(.9 .91)">${path(roof+'Z','url(#glassLife)')}</g>
      ${rect(113,shape===2?31:shape?14:20,5,40,color)}
      ${path('M8 62L14 46L69 49L184 48L227 58Q239 64 236 85L218 90H17Q2 87 8 62',color)}
      ${path('M12 54L200 53L222 60L62 58Z','#ffffff66')}${path('M7 75L230 83V90H14Z','#15254277')}
      ${rect(212,62,21,6,'#fff6cf',3)}${rect(10,55,13,7,'#a42d2c',2)}${rect(123,62,14,3,'#253349',2)}
      ${[53,188].map(x=>group(x,82,1,'<circle r="21" fill="#182033"/><circle r="14" fill="#98acbb"/><circle r="10" fill="#334452"/>'+repeat(6,i=>'<path transform="rotate('+i*60+')" d="M0 0V12" stroke="#d8e1e3" stroke-width="3"/>'))).join('')}`
  }
  const tree=rect(-5,-80,10,80,'#886543')+path('M0 -173L-37 -45Q0 -26 37 -45Z','#316e60')+path('M0 -173V-39L37 -45Z','#539775')
  const glass=(x,y,n,h)=>group(x,y,1,repeat(n,i=>rect(i*55,0,55,h,'#20384a')+rect(i*55+3,4,50,h-8,'url(#glassLife)')+path('M'+(i*55+4)+' 5h28l-28 50Z','#ffffff21')))
  function outside(cars,tone){
    return frame(rect(0,0,900,320,'url(#skyLife)')+'<circle cx="735" cy="80" r="41" fill="#fff9db"/>'+
    path('M0 211L145 111L420 250L620 197L816 130L900 186V320H0Z','#92b7b4')+
    rect(0,290,900,230,'#91b878')+repeat(17,i=>group(i*58,310,0.7+0.55*Math.cos(i*3)**2,tree))+
    path('M86 358L225 300H711L816 358Z','#678a67')+
    path('M260 84L355 58H719L640 84Z','#d3dde2')+path('M640 84L719 58V304L640 335Z','#8293a3')+
    rect(260,84,380,140,'#fffaf0')+glass(280,101,6,94)+rect(247,190,407,18,'#243849')+
    rect(151,208,508,128,'#f8f4e9')+glass(172,221,4,108)+glass(476,221,3,108)+
    rect(402,209,65,123,tone)+repeat(7,i=>rect(405+i*9,210,2,121,'#19213430'))+rect(452,266,4,34,'#fff4cd')+
    rect(137,330,534,11,'#ccd5d1')+rect(126,341,557,9,'#fffaea')+
    group(92,354,1.6,tree)+group(784,351,1.38,tree)+group(838,345,.98,tree)+
    path('M48 375H853L955 520H-50Z','#a4afb6')+
    repeat(4,i=>path('M'+(48+i*268)+' 378l'+((i-1.5)*46)+' 142h5L'+(53+i*268)+' 378Z','#edf0ea'))+
    repeat(3,i=>cars[i]?group(40+276*i,360,1.1,car(cars[i])):'<text x="'+(173+276*i)+'" y="451" text-anchor="middle" fill="#f8fbff" font-size="20">P 0'+(i+1)+'</text>'))
  }
  function inside(tone){
    return frame(rect(0,0,900,520,'#f4ecdc')+path('M0 0L160 76V345L0 520Z','#dfd4bf')+path('M900 0L740 76V345L900 520Z','#e6dbc7')+
    path('M0 0H900L740 76H160Z','#fffcf6')+path('M0 520L160 345H740L900 520Z','#c99f79')+
    repeat(14,i=>path('M'+(160+45*i)+' 345l'+(i*25-160)+' 175h2Z','#a47c60'))+
    glass(186,107,4,198)+rect(480,113,157,106,'#654835')+rect(488,121,141,90,'#fff4df')+
    '<circle cx="577" cy="157" r="24" fill="#dc8757"/>'+path('M488 211L530 157L580 199L629 165V211Z','#437969')+
    rect(695,72,3,106,'#354857')+path('M662 196Q694 115 732 196Z','#b78852')+
    path('M235 375H663L754 488H141Z','#f3dec1')+
    rect(275,252,350,118,tone,18)+rect(293,266,74,64,'#f5d19c',14)+rect(500,272,82,60,'#fff4db',14)+
    rect(264,330,372,63,tone,14)+rect(267,364,366,27,'#13263944',9)+
    [248,593].map(x=>rect(x,307,59,82,tone,13)).join('')+
    rect(355,405,11,52,'#4e382e')+rect(535,405,11,52,'#4e382e')+
    '<ellipse cx="450" cy="403" rx="129" ry="29" fill="#97694b"/><ellipse cx="450" cy="396" rx="129" ry="29" fill="#e9bb85"/>'+
    rect(394,380,76,14,'#fff8e9')+rect(394,376,76,6,'#577278')+rect(490,363,24,29,'#fffaf2',6))
  }
  return {outside,inside,photo:c=>frame(group(29,23,1,car(c)),'0 0 300 147')}
})()
