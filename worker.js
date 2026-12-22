import { DurableObject } from 'cloudflare:workers'

export class Queue extends DurableObject {
  constructor(ctx, env) {
    super(ctx, env)
    this.sql = ctx.storage.sql
    this.sql.exec('CREATE TABLE IF NOT EXISTS line (id INTEGER PRIMARY KEY, visitor TEXT UNIQUE, created INTEGER)')
  }
  register(visitor, join) {
    if (join) this.sql.exec('INSERT OR IGNORE INTO line(visitor,created) VALUES(?,?)', visitor, Date.now())
    const [entry] = this.sql.exec('SELECT id,created FROM line WHERE visitor=?', visitor)
    const [{total}] = this.sql.exec('SELECT COALESCE(MAX(id),0) AS total FROM line')
    return {total,entry}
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
    const line=env.LINE.get(env.LINE.idFromName('main'))
    return Response.json(await line.register(visitor,join),{headers:{'Cache-Control':'no-store'}})
  }
}
