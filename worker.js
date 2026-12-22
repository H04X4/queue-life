import { DurableObject } from 'cloudflare:workers'

export class Queue extends DurableObject {
  constructor(ctx, env) {
    super(ctx, env)
    this.sql = ctx.storage.sql
    this.sql.exec('CREATE TABLE IF NOT EXISTS line (id INTEGER PRIMARY KEY, visitor TEXT UNIQUE, created INTEGER)')
    this.sql.exec('CREATE TABLE IF NOT EXISTS bookings (slot TEXT PRIMARY KEY, visitor TEXT UNIQUE NOT NULL)')
  }
  register(visitor, join, day, slot) {
    const [existing]=this.sql.exec('SELECT slot FROM bookings WHERE visitor=?',visitor)
    if(slot && !existing){
      if(Date.parse(slot+':00+03:00')<=Date.now()) return {error:'past'}
      this.sql.exec('INSERT OR IGNORE INTO bookings(slot,visitor) VALUES(?,?)',slot,visitor)
      if(!this.sql.exec('SELECT 1 FROM bookings WHERE visitor=?',visitor).toArray().length) return {error:'taken'}
    }
    if(slot && existing && existing.slot!==slot) return {error:'existing'}
    const taken=day ? this.sql.exec('SELECT slot FROM bookings WHERE slot BETWEEN ? AND ? ORDER BY slot',day+'T00:00',day+'T23:59').toArray().map(row=>row.slot.slice(11)) : []
    if (join) this.sql.exec('INSERT OR IGNORE INTO line(visitor,created) VALUES(?,?)', visitor, Date.now())
    const [entry] = this.sql.exec('SELECT id,created,slot FROM line LEFT JOIN bookings USING(visitor) WHERE visitor=?', visitor)
    const [{total}] = this.sql.exec('SELECT COALESCE(MAX(id),0) AS total FROM line')
    return {total,entry,taken}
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
