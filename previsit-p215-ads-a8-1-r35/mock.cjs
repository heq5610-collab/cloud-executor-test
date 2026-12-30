module.exports=async html=>{
let d=Object.fromEntries(['chat','go','out','file','clear','ocr'].map(k=>[k,{}])),navigator={onLine:false},calls=0
new Function('document','navigator','TextDetector','createImageBitmap',html.split('<script>')[1].split('</script>')[0])({getElementById:k=>d[k],createElement:()=>({getContext:()=>({drawImage(){}})})},navigator,class{detect(){calls++;return [{rawValue:'mock'}]}},async()=>({width:600,height:900,close(){}}))
let go=v=>{d.chat.value=v;d.go.onclick();return d.out.textContent}
let a=go('甲：不付就踢你'),b=go('甲：可自愿购买会员'),c=go('空白')
d.file.files=[{}];navigator.onLine=true;await d.file.onchange();let block=calls===0;navigator.onLine=false;await d.file.onchange();d.clear.onclick()
return {pause:a.includes('暂停付款'),control:!b.includes('暂停付款'),bad:c.includes('昵称'),block,mockCalls:calls,clear:!d.chat.value&&!d.out.textContent&&!d.ocr.textContent}
}