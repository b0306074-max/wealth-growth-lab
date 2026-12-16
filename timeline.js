const Timeline=(()=>{
  const data=typeof module!=='undefined'?require('./history-data'):historyData
  const labels={market:'市场收益',cpi:'中国 CPI',fx:'美元汇率'}
  const date=m=>Math.floor(m/12)+'-'+String(m%12+1).padStart(2,'0')
  const age=m=>Math.floor(m/12)+'岁'+(m%12?' '+m%12+'个月':'')
  const range=c=>age(c.at)+' → '+age(c.at+c.len)
  const dates=c=>date(c.src)+' 至 '+date(c.src+c.len-1)
  const end=k=>data[k].from+data[k].rows.length
  function issue(c,clips=[],except=-1){
    if(!Object.hasOwn(data,c.track)||![c.at,c.src,c.len].every(Number.isInteger)||c.len<=0||c.at<0||c.at+c.len>1200)return '请检查月份、年龄和片段长度'
    if(c.src<data[c.track].from||c.src+c.len>end(c.track))return '区间缺少完整月度数据，请调整起止月份'
    const other=clips.find((a,i)=>i!==except&&a.track===c.track&&a.at<c.at+c.len&&c.at<a.at+a.len)
    return other?'与 '+range(other)+' 重叠，未覆盖。请移动或裁剪片段。':''
  }
  function clean(list){
    const valid=[]
    if(Array.isArray(list))for(const c of list)if(c&&!issue(c,valid))valid.push({track:c.track,src:c.src,at:c.at,len:c.len})
    return valid
  }
  function compile(p){
    const tracks=Object.fromEntries(Object.keys(data).map(k=>[k,[]]))
    const first=p.age*12,last=p.end*12
    for(const c of p.clips||[]){
      for(let t=Math.max(first,c.at);t<Math.min(last,c.at+c.len);t++){
        tracks[c.track][t-first]=data[c.track].rows[c.src+t-c.at-data[c.track].from]
      }
    }
    return tracks
  }
  function series(c,i=0){
    const values=data[c.track]
    let value=1,peak=1,dd=0
    const rows=values.rows.slice(c.src-values.from,c.src-values.from+c.len).map((item,j)=>{
      const factor=Array.isArray(item)?item[i]:item
      value*=factor
      peak=Math.max(value,peak)
      const draw=value/peak-1
      dd=Math.min(dd,draw)
      return {month:date(c.src+j),change:factor-1,total:value-1,draw}
    })
    return {rows,total:value-1,annual:value**(12/c.len)-1,dd}
  }
  return {data,labels,date,age,range,dates,end,issue,clean,compile,series}
})()
if(typeof module!=='undefined')module.exports=Timeline