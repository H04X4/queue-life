import {readFile,writeFile} from 'node:fs/promises'
import {createElement} from 'react'
import {renderToString} from 'react-dom/server'
import {build} from 'vite'
await build({publicDir:false,build:{ssr:'src/App.tsx',outDir:'node_modules/.tmp/bureau',emptyOutDir:true}})
const {default: App}=await import('./node_modules/.tmp/bureau/App.js')
const file='dist/index.html'
const html=await readFile(file,'utf8')
const markup=renderToString(createElement(App))
if(!markup.includes('Каталог жизненных услуг') || !html.includes('<div id="root"></div>')) throw Error('Missing static content')
await writeFile(file,html.replace('<div id="root"></div>',()=>'<div id="root">'+markup+'</div>'))
