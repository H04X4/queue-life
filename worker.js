import { DurableObject } from 'cloudflare:workers'

export class Queue extends DurableObject {
  constructor(ctx, env) {
    super(ctx, env)
    this.sql = ctx.storage.sql
    this.sql.exec('CREATE TABLE IF NOT EXISTS line (id INTEGER PRIMARY KEY, visitor TEXT UNIQUE, created INTEGER)')
    this.sql.exec('CREATE TABLE IF NOT EXISTS bookings (slot TEXT PRIMARY KEY, visitor TEXT UNIQUE NOT NULL)')
    this.sql.exec('CREATE TABLE IF NOT EXISTS automatic (slot TEXT PRIMARY KEY, visitor TEXT UNIQUE NOT NULL)')
    this.sql.exec('CREATE INDEX IF NOT EXISTS submitted ON line(created)')
    const pending=this.sql.exec('SELECT visitor,created FROM line WHERE visitor NOT IN (SELECT visitor FROM bookings UNION ALL SELECT visitor FROM automatic) ORDER BY id').toArray()
    for(const row of pending) this.assign(row.visitor,row.created)
  }
  assign(visitor,created){
    const step=1800000
    const start=Date.parse('2027-01-01T00:00:00+03:00')
    let at=Math.max(start,Math.ceil((created+1)/step)*step)
    const [{last}]=this.sql.exec('SELECT MAX(slot) AS last FROM automatic')
    if(last) at=Math.max(at,Date.parse(last+':00+03:00')+step)
    for(;;at+=step){
      const slot=new Date(at+10800000).toISOString().slice(0,16)
      if(!this.sql.exec('SELECT 1 FROM bookings WHERE slot=?',slot).toArray().length){
        this.sql.exec('INSERT INTO automatic VALUES(?,?)',slot,visitor)
        return
      }
    }
  }
  register(visitor, join, day, slot) {
    const [existing]=this.sql.exec('SELECT slot FROM bookings WHERE visitor=?',visitor)
    const [auto]=this.sql.exec('SELECT slot FROM automatic WHERE visitor=?',visitor)
    if(slot && !existing){
      if(this.sql.exec('SELECT 1 FROM automatic WHERE slot=? AND visitor<>?',slot,visitor).toArray().length) return {error:'taken'}
      if(Date.parse(slot+':00+03:00')<=Date.now()) return {error:'past'}
      this.sql.exec('INSERT OR IGNORE INTO bookings(slot,visitor) VALUES(?,?)',slot,visitor)
      if(!this.sql.exec('SELECT 1 FROM bookings WHERE visitor=?',visitor).toArray().length) return {error:'taken'}
      if(auto) this.sql.exec('DELETE FROM automatic WHERE visitor=?',visitor)
    }
    if(slot && existing && existing.slot!==slot) return {error:'existing'}
    const now=Date.now()
    if(join) {
      this.sql.exec('INSERT OR IGNORE INTO line(visitor,created) VALUES(?,?)', visitor, now)
      if(!slot && !existing && !auto) this.assign(visitor,now)
    }
    const taken=day ? this.sql.exec('SELECT slot FROM (SELECT slot FROM bookings UNION ALL SELECT slot FROM automatic WHERE visitor<>?) WHERE slot BETWEEN ? AND ? ORDER BY slot',visitor,day+'T00:00',day+'T23:59').toArray().map(row=>row.slot.slice(11)) : []
    const [entry] = this.sql.exec('SELECT id,created,bookings.slot AS slot,automatic.slot AS estimate FROM line LEFT JOIN bookings USING(visitor) LEFT JOIN automatic USING(visitor) WHERE visitor=?', visitor)
    const [{total}] = this.sql.exec('SELECT COALESCE(MAX(id),0) AS total FROM line')
    const moscow=new Date(now+10800000).toISOString().slice(0,19)
    const [{reserved}]=this.sql.exec('SELECT COUNT(*) AS reserved FROM bookings WHERE slot>?',moscow)
    const [{waiting}]=this.sql.exec('SELECT COUNT(*) AS waiting FROM automatic WHERE slot>?',moscow)
    const midnight=Date.parse(moscow.slice(0,10)+'T00:00:00+03:00')
    const days=Array.from({length:7},(_,i)=>{
      const start=midnight-(6-i)*86400000
      const [{count}]=this.sql.exec('SELECT COUNT(*) AS count FROM line WHERE created>=? AND created<?',start,start+86400000)
      return {date:new Date(start+10800000).toISOString().slice(0,10),count}
    })
    return {total,entry,taken,now,stats:{total,pending:waiting+reserved,reserved,days}}
  }
}
export default {
  async fetch(request,env) {
    const url=new URL(request.url)
    if(url.pathname!='/api/queue') return new Response('Not found',{status:404})
    const join=request.method==='POST'
    if(!join && request.method!=='GET') return new Response(null,{status:405})
    if(join && request.headers.get('Origin')!==url.origin) return new Response(null,{status:403})
    const visitor=request.headers.get('X-Visitor')
    if(!visitor || !/^[0-9a-f-]{36}$/.test(visitor)) return new Response(null,{status:400})
    const day=url.searchParams.get('day') || ''
    const time=url.searchParams.get('time') || ''
    const validDay=/^20[2-9][0-9]-[01][0-9]-[0-3][0-9]$/.test(day) && day>='2027-01-01' &&
      Number.isFinite(Date.parse(day)) && new Date(day).toISOString().slice(0,10)===day
    if((day && !validDay) || (time && (!join || !validDay || !/^([01]\d|2[0-3]):(00|30)$/.test(time))))
      return new Response(null,{status:400})
    const line=env.LINE.get(env.LINE.idFromName('main'))
    const result=await line.register(visitor,join,day,time ? day+'T'+time : '')
    return Response.json(result,{status:result.error?409:200,headers:{'Cache-Control':'no-store'}})
  }
}
