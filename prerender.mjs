import {mkdir,readFile,writeFile} from 'node:fs/promises'
import {createElement} from 'react'
import {renderToString} from 'react-dom/server'
import {build} from 'vite'
await build({publicDir:false,build:{ssr:'src/App.tsx',outDir:'node_modules/.tmp/bureau',emptyOutDir:true}})
const {default: App,pages}=await import('./node_modules/.tmp/bureau/App.js')
const template=await readFile('dist/index.html','utf8')
if(!template.includes('<div id="root"></div>')) throw Error('Missing root')
for(const [page,title] of Object.entries(pages)){
  const dir=page?'dist/'+page:'dist'
  await mkdir(dir,{recursive:true})
  const markup=renderToString(createElement(App,{page}))
  const html=template.replace('<div id="root"></div>',()=>'<div id="root">'+markup+'</div>')
  await writeFile(dir+'/index.html',page?html.replace(/<title>.*?<\/title>/,'<title>'+title+' · Бюро ожидания</title>'):html)
}
