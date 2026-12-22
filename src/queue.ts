export type Entry = {id:number,created:number}
export async function queue(join=false):Promise<{total:number,entry?:Entry}> {
  const visitor=localStorage.getItem('visitor') || crypto.randomUUID()
  localStorage.setItem('visitor',visitor)
  const response=await fetch('./api/queue',{method:join?'POST':'GET',headers:{'X-Visitor':visitor},signal:AbortSignal.timeout(12000)})
  if(!response.ok) throw Error()
  const data=await response.json()
  if(!Number.isInteger(data.total) || (join && !data.entry)) throw Error()
  return data
}
