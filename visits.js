(()=>{
 const api=document.currentScript.dataset.endpoint
 if(!api||window.top!==window||location.origin!=='https://ziwiiih.github.io'||navigator.globalPrivacyControl||navigator.doNotTrack==='1')return
 const key='zhp.metrics.v1',cn=document.documentElement.lang.startsWith('zh')
 const t=(en,zh)=>cn?zh:en
 let consent
 try{consent=localStorage.getItem(key)}catch{return}
 let sid,id,start=null,elapsed=0,timer
 const pending=key+'.pending'
 function post(body){
   fetch(api,{method:'POST',body,keepalive:true,credentials:'omit',referrerPolicy:'no-referrer'}).then(r=>{
     if(r.ok&&sessionStorage.getItem(pending)===body)sessionStorage.removeItem(pending)
   }).catch(()=>{})
 }
 function send(final=false){
   if(!id||consent!=='yes')return
   const seconds=Math.floor((elapsed+(start===null?0:performance.now()-start))/1000)
   const body=JSON.stringify({consent:true,id,sid,page:location.pathname.slice(1)||'index.html',seconds})
   if(final)try{sessionStorage.setItem(pending,body)}catch{}
   post(body)
 }
 function pause(){
   if(start===null)return
   elapsed+=performance.now()-start
   start=null
   clearInterval(timer)
   send(true)
 }
 function resume(){
   if(start!==null||consent!=='yes'||document.hidden)return
   if(!id){
     try{
       sid=sessionStorage.getItem(key)||crypto.randomUUID()
       sessionStorage.setItem(key,sid)
       const last=sessionStorage.getItem(pending)
       if(last){sessionStorage.removeItem(pending);post(last)}
     }catch{return}
     id=crypto.randomUUID()
   }
   start=performance.now()
   send()
   timer=setInterval(send,30000)
 }
 function apply(value){
   consent=value
   if(value==='yes')resume()
   else{pause();id=null;elapsed=0;try{sessionStorage.removeItem(key);sessionStorage.removeItem(pending)}catch{}}
 }
 const host=document.createElement('div')
 const ui=host.attachShadow({mode:'open'})
 ui.innerHTML='<style>:host{font:14px/1.55 system-ui;color:#111}section{position:fixed;z-index:2147483000;bottom:14px;left:14px;width:min(365px,calc(100vw - 28px));box-sizing:border-box;padding:18px;background:#fafafa;color:#111;border:1px solid;max-height:85vh;overflow:auto}p{margin:6px 0 14px}button{font:inherit;color:inherit;background:transparent;border:1px solid;min-height:40px;padding:6px 12px;cursor:pointer}section button{width:48%}section button+button{margin-left:4%}#settings{font-size:12px;border:0;text-decoration:underline;color:inherit;padding:0}</style>'
 const panel=document.createElement('section')
 panel.setAttribute('role','dialog')
 panel.setAttribute('aria-label',t('Visitor analytics','访问统计'))
 const title=document.createElement('strong'),copy=document.createElement('p')
 title.textContent=t('Allow visitor analytics?','允许访问统计吗？')
 copy.textContent=t('With your consent, this site collects personal information to understand how visitors use the portfolio. Your choice is saved in this browser. You can decline and continue browsing. You can change your choice in Privacy Settings.','经您同意，网站会收集您的个人信息，以便了解作品集的使用情况。您的选择已保存在此浏览器中。您可以拒绝，但仍可继续访问。您可以在“隐私设置”中更改您的选择。')
 const details=document.createElement('details'),summary=document.createElement('summary')
 summary.textContent=t('What information is collected?','收集哪些信息？')
 summary.style.cursor='pointer'
 details.style.marginBottom='12px'
 details.append(summary,t('Ziyu Huang stores your full IP address, visit time, pages viewed, tab session ID and visible time per page in Cloudflare D1 for 30 days.','黄子瑜会将您的完整 IP 地址、访问时间、浏览路径、标签页会话编号和页面可见时长保存在 Cloudflare D1 中，保留 30 天。'))
 panel.append(title,copy,details)
 function button(label,fn){const b=document.createElement('button');b.textContent=label;b.onclick=fn;return b}
 for(const [value,label] of [['no',t('Decline','拒绝')],['yes',t('Allow','同意')]]){
   panel.append(button(label,()=>{try{localStorage.setItem(key,value)}catch{return}apply(value);panel.hidden=true}))
 }
 const settings=button(t('Privacy Settings','隐私设置'),()=>{details.open=false;panel.hidden=false;panel.querySelector('button').focus()})
 settings.id='settings'
 panel.hidden=!!consent
 const overlay=document.createElement('div')
 const layer=overlay.attachShadow({mode:'open'})
 layer.append(ui.querySelector('style').cloneNode(true),panel)
 document.body.append(overlay)
 ui.append(settings)
 const footer=document.querySelector('footer')
 if(footer)footer.append(host)
 else {host.style.cssText='position:fixed;bottom:4px;left:8px;z-index:10000;background:white';document.body.append(host)}
 addEventListener('storage',e=>{if(e.key===key||!e.key){apply(e.key?e.newValue:null);panel.hidden=!!consent}})
 addEventListener('pagehide',()=>{pause();id=null;elapsed=0})
 addEventListener('pageshow',()=>{try{apply(localStorage.getItem(key))}catch{apply(null)}})
 document.addEventListener('visibilitychange',()=>document.hidden?pause():resume())
 resume()
})()
