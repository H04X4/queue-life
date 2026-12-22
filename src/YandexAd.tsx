import {useEffect, useRef} from 'react'

declare global {
  interface Window {
    yaContextCb?: Array<()=>void>
    Ya?: {Context?: {AdvManager?: {render:(options:{blockId:string,renderTo:string})=>void}}}
  }
}
const blockId=import.meta.env.VITE_RSYA_BLOCK_ID as string | undefined

export function YandexAd(){
  const container=useRef<HTMLDivElement>(null)
  useEffect(()=>{
    if(!blockId || !container.current || container.current.dataset.requested) return
    const node=container.current
    node.dataset.requested='true'
    const callbacks=window.yaContextCb ??= []
    callbacks.push(()=>{
      if(node.isConnected) window.Ya?.Context?.AdvManager?.render({blockId,renderTo:node.id})
    })
    if(!document.getElementById('rsya-loader')){
      const loader=document.createElement('script')
      loader.id='rsya-loader'
      loader.async=true
      loader.src='https://yandex.ru/ads/system/context.js'
      document.head.appendChild(loader)
    }
  },[])
  if(!blockId || !/^R-A-\d+-\d+$/.test(blockId)) return null
  return <aside aria-label="Реклама" className="ad-slot"><div ref={container} id={'yandex_rtb_'+blockId}/></aside>
}
