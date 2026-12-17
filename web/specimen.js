import '@fontsource-variable/geist'
import '@fontsource/ibm-plex-sans/400.css'
import '@fontsource-variable/manrope'
import '@fontsource-variable/space-grotesk'
import '@fontsource-variable/jetbrains-mono'
const faces=['Geist Variable','IBM Plex Sans','Manrope Variable','Space Grotesk Variable','JetBrains Mono Variable']
for(const f of faces){
 const section=document.createElement('section')
 section.style.cssText='border:1px solid #676e86;border-radius:8px;padding:12px;background:#1b1e28'
 const title=document.createElement('b');section.append(title)
 for(const size of [12,14,19]){
  const row=document.createElement('div')
  row.textContent='Checkout Service  /  37.5%  /  14:04:29  /  svc-01lI0O  /  Critical dependencies'
  row.style.cssText='font:'+size+'px/1.6 "'+f+'", sans-serif'
  section.append(row)
 }
 document.querySelector('#faces').append(section)
 try { const loaded=await document.fonts.load('14px "'+f+'"');title.textContent=f+' · '+(loaded.length?'loaded':'fallback') }
 catch {title.textContent=f+' · failed to load'}
}
