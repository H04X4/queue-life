/// <reference types="vite/client" />
type Goal = 'ticket_issued' | 'booking_confirmed' | 'png_download' | 'ticket_shared' | 'link_copied'
type Ym = ((...args: unknown[]) => void) & {a?:unknown[][],l?:number}
declare global { interface Window {ym?:Ym} }
const id = Number(import.meta.env.VITE_METRIKA_ID)
if (Number.isSafeInteger(id) && id > 0) {
  const ym:Ym = window.ym ?? ((...args) => { (ym.a ??= []).push(args) })
  window.ym = ym
  ym.l = Date.now()
  ym(id,'init',{webvisor:false,clickmap:false,trackLinks:false,accurateTrackBounce:true})
  const script=document.createElement('script')
  script.async=true
  script.src='https://mc.yandex.ru/metrika/tag.js'
  document.head.appendChild(script)
}
export function goal(name:Goal) {
  if(Number.isSafeInteger(id) && id>0) {
    try { window.ym?.(id,'reachGoal',name) } catch { /* Analytics must not interrupt ticket issuance. */ }
  }
}
