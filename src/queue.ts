export type Entry = {id:number,created:number,slot?:string}
export async function queue(join=false,day="",time=""):Promise<{taken:string[],total:number,entry?:Entry}> {
  const visitor=localStorage.getItem('visitor') || crypto.randomUUID()
  localStorage.setItem('visitor',visitor)
  const response=await fetch('./api/queue?'+new URLSearchParams({day,time}),{method:join?'POST':'GET',headers:{'X-Visitor':visitor},signal:AbortSignal.timeout(12000)})
  if(response.status===409) throw new Error((await response.json()).error)
  if(!response.ok) throw Error()
  const data=await response.json()
  if(!Number.isInteger(data.total) || (join && !data.entry)) throw Error()
  return data
}
