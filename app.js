const $=id=>document.getElementById(id),out=$('out')
let exportData
$('export').onclick=()=>{
 const link=document.createElement('a')
 link.href=URL.createObjectURL(new Blob([JSON.stringify(exportData,null,2)],{type:'application/json'}))
 link.download='factpair.json'
 link.click()
 setTimeout(()=>URL.revokeObjectURL(link.href),1000)
}
function run(){
 exportData=diff($('src').value,$('dst').value)
 out.replaceChildren()
 for(const r of exportData){
 const line=document.createElement('section')
 line.textContent=r.status+'　 '+(r.source||'—')+'　→　'+(r.target||'—')
 if(r.status!=='匹配')line.style.borderLeft='5px solid #db5725'
 out.append(line)
 }
 $('note').textContent=exportData.length?'待核对的单侧数字共 '+exportData.filter(r=>r.status!=='匹配').length+' 个。':'没有找到数字。'
}
document.querySelector('button').onclick=run;run()

