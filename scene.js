const Residence=(()=>{
  function photo(c){
    const n=Number(c.id.slice(1))
    return `<span class="autoArt" style="--column:${n%2};--row:${Math.floor(n/2)}" role="img" aria-label="${c.name}"></span>`
  }
  function outside(fleet){
    const bays=[2,3,1,4,0,5]
    return `<img src="villa.webp" alt="花园住宅与前院"><div class="court">${fleet.map((c,i)=>
      `<button data-car="${c.id}" aria-label="查看${c.name}" style="left:${bays[i]*100/6}%">${photo(c)}</button>`).join('')}</div>`
  }
  function inside(fabric){
    // Generate an alpha mask from the blue upholstery so the garden and wood keep their colors.
    const tint=fabric===1?'0 .6 .96 0 .29  0 .52 .38 0 .13  0 .24 .19 0 .05':'0 .8 .22 0 .19  0 1 .4 0 .28  0 .6 .4 0 .17'
    return `<svg width="0" height="0" style="position:absolute"><filter id="cloth" color-interpolation-filters="sRGB">
      <feColorMatrix values="0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 -6 0 6 0 -.24" result="mask"/>
      <feColorMatrix in="SourceGraphic" values="${tint} 0 0 0 1 0"/>
      <feComposite in2="mask" operator="in"/><feComposite in2="SourceGraphic" operator="over"/>
    </filter></svg><img alt="客厅和开放式餐厨" src="lounge.webp" style="filter:${fabric?'url(#cloth)':'none'}">`
  }
  return {outside,inside,photo}
})()
