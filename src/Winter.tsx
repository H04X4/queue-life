import {memo} from 'react'
import type {Stats} from './queue'

export const Garland=memo(function Garland(){
  const colors=['#ffd67f','#ff6356','#8bdfc1','#ffe3a1','#fe8264']
  return <svg aria-hidden="true" className="garland" viewBox="0 0 1440 110" preserveAspectRatio="none">
    {Array.from({length:4},(_,j)=>{
      const h=[90,58,104,72][j]
      return <g key={j} transform={'translate('+360*j+' 0)'}>
        <path d={'M0 0 Q180 '+h+' 360 0'} fill="none" stroke="#051f1b" strokeWidth="4"/>
        {Array.from({length:8},(_,i)=>{
          const t=(i+.45)/8
          const color=colors[(i+3*j)%5]
          return <g key={i} transform={'translate('+360*t+' '+2*t*(1-t)*h+') rotate('+Math.sin(i*13+j)*28+')'}>
            <rect x="-4" y="-2" width="8" height="11" rx="2" fill="#856437"/>
            <ellipse rx="6.5" ry="10" cy="17" fill={color} style={{color,animationDelay:-(i+j)*.43+'s'}}/>
            <ellipse rx="1.8" ry="4" cy="15" cx="-2" fill="#ffffdf"/>
          </g>
        })}
      </g>
    })}
  </svg>
})
export function Report({stats}:{stats?:Stats}){
  return <section id="report">
    <div><small>РЕЕСТР ОБРАЩЕНИЙ</small><h2>Как движется очередь</h2>
      {stats?<div className="figures">
        <div><b>{stats.pending}</b>Ожидают</div>
        <div><b>{stats.reserved}</b>Из них по брони</div>
        <div><b>{stats.total}</b>Всего заявок</div>
      </div>:<p>Данные реестра пока недоступны</p>}
    </div>
    {stats && <div><small>НОВЫЕ ЗАЯВКИ ЗА 7 ДНЕЙ · МСК</small>
      <div className="chart">{stats.days.map(d=><div key={d.date}>
        <b>{d.count}</b><span style={{height:48*d.count/Math.max(1,...stats.days.map(x=>x.count))+'px'}}/>
        {d.date.slice(5).split('-').reverse().join('.')}
      </div>)}</div>
    </div>}
  </section>
}
