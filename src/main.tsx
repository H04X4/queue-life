import React from 'react'
import {createRoot,hydrateRoot} from 'react-dom/client'
import App, {pages} from './App'
import './style.css'

const root = document.getElementById('root')!
const path=location.pathname.replace(/^\/|\/$/g,'')
const page=Object.prototype.hasOwnProperty.call(pages,path)?path:''
const app=<React.StrictMode><App page={page}/></React.StrictMode>
if(root.hasChildNodes()) hydrateRoot(root,app)
else createRoot(root).render(app)
