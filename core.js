function extract(text){
  const scales={'万':4,'亿':8,k:3,million:6,billion:9,thousand:3}
  return Array.from(text.normalize('NFKC').matchAll(/([+-]?\d+(?:,\d{3})*(?:\.\d+)?)\s*(万|亿|million\b|billion\b|thousand\b|k\b|%)?/gi),m=>{
    const unit=(m[2]||'').toLowerCase()
    const [whole,frac='']=m[1].replaceAll(',','').split('.')
    // Shift the decimal point using strings to avoid floating point rounding.
    let digits=(whole.replace(/^[+-]/,'')+frac), shift=(scales[unit]||0)-frac.length
    if(shift>=0) digits+='0'.repeat(shift)
    else digits=(digits.slice(0,shift)+'.'+digits.slice(shift)).replace(/0+$/,'').replace(/\.$/,'')
    digits=digits.replace(/^0+(?=\d)/,'')
    return {raw:m[0].trim(),key:(whole.startsWith('-')&&digits!=='0'?'-':'')+digits+(unit==='%'?'%':'')}
  })
}
function diff(a,b){
  const left=extract(a),right=extract(b), buckets=new Map()
  right.forEach(t=>{
    if(!buckets.has(t.key)) buckets.set(t.key,[])
    buckets.get(t.key).push(t)
  })
  const rows=left.map(t=>{
    const pair=buckets.get(t.key)?.pop()
    return {source:t.raw,target:pair?.raw||'',status:pair?'匹配':'仅原文'}
  })
  for(const list of buckets.values()) for(const t of list) rows.push({source:'',target:t.raw,status:'仅译文'})
  return rows
}

