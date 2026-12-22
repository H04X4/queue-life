import {Archive, Calendar, Catalog, FAQ, Privacy, services as categories, times, type RecordItem} from './Bureau'
import {goal} from './metrika'
import {Garland, Report} from './Winter'
import type {Stats} from './queue'
import { queue, type Entry } from './queue'
import { useEffect, useRef, useState } from 'react'
import { toPng } from 'html-to-image'
import { ArrowDownToLine, ArrowRight, Check, RefreshCw, Share2, Ticket, Upload, X } from 'lucide-react'

const pick = <T,>(a: T[]) => a[Math.floor(Math.random() * a.length)]
const decisions=[
  ['Отпуск согласован.','Выезд разрешён в пределах заставки рабочего стола.','ОДОБРЕНО'],
  ['Зарплата повышена.','Размер выплаты остался прежним. Повысилась её значимость.','ПОВЫШЕНО'],
  ['Вам выделена квартира.','В разделе «Избранное». Ключи у предыдущего поколения.','ВЫДЕЛЕНО'],
  ['Обращение передано специалисту.','Специалист уточняет в семейном чате, что делать дальше.','ПЕРЕДАНО'],
  ['Заявитель признан отдохнувшим.','Основание — в пятницу вы написали «ура».','УЧТЕНО'],
  ['Вам назначен личный водитель.','Он уже подъехал. Цвет автобуса синий.','НАЗНАЧЕН'],
  ['Выход из зоны комфорта отменён.','Комиссии не удалось установить, когда вы туда вошли.','ОТМЕНЕНО'],
  ['Мечта одобрена в полном объёме.','Для получения закройте глаза и не двигайтесь до будильника.','ОДОБРЕНО'],
  ['Нормальной жизни не будет.','В выдаче отказано в связи с наличием действующей жизни.','ОТКАЗАНО'],
  ['Будущее временно недоступно.','Для разблокировки предоставьте справку из будущего.','ЗАКРЫТО'],
  ['Счастье начислено по старому адресу.','Получатель в детстве. Перенаправление невозможно.','ДОСТАВЛЕНО'],
  ['Вам одобрено 15 минут нормальной жизни.','Срок действия истёк во время проверки.','ИСТЕКЛО'],
  ['Жизнь продлена на прежних условиях.','Согласие получено при нажатии «Ещё пять минут».','ПРОДЛЕНО']
]
const inspections=[
  'На повестке вопрос «как уволиться и продолжать получать зарплату». Отдел просит прислать ответ и ему.',
  'Вы прочитали сообщение и не ответили. Присвоен статус «занят делами государственной важности».',
  'Кот назначен руководителем организации. На первом совещании все сидели в коробке.',
  'Обнаружен нелегальный выходной в среду. Среда временно изъята.',
  'Комиссия попыталась измерить скорость принятия решений. Секундомер вышел на пенсию.',
  'Попытка зайти в пятницу через четверг пресечена.',
  'Фраза «я уже выхожу» теперь допускается на этапе поиска второго носка.',
  'Обнаружена попытка обойти понедельник.','Зафиксирован доступ к хорошему настроению без разрешения.','Обнаружено распространение необоснованной надежды.']


type TicketData = { decision:string[]; check:string; id: string; category: typeof categories[number];  date: string; name: string }

function formatSlot(slot:string){
  return slot.slice(0,10).split('-').reverse().join('.')+' в '+slot.slice(11)+' МСК'
}
function Waiting({entry,offset}:{entry?:Entry,offset:number}){
  const [,tick]=useState(0)
  useEffect(()=>{
    const timer=setInterval(()=>tick(n=>n+1),1000)
    return ()=>clearInterval(timer)
  },[])
  const slot=entry?.slot || entry?.estimate
  if(!slot) return <strong>Рассчитаем при выдаче талона</strong>
  const seconds=Math.ceil((Date.parse(slot+':00+03:00')-Date.now()-offset)/1000)
  const clock=[Math.floor(seconds/3600)%24,Math.floor(seconds/60)%60,seconds%60].map(n=>String(n).padStart(2,'0')).join(':')
  return <><strong>{seconds>0 ? (seconds>=86400?Math.floor(seconds/86400)+' дн. ':'')+clock : seconds>-1800?'Ваше время наступило':'Время приёма прошло'}</strong>
    {!entry?.slot && <div className="hint">По очереди · {formatSlot(slot)}</div>}</>
}
export const pages = {
  '':'За талоном', catalog:'Услуги', calendar:'Календарь', history:'Мои талоны',
  faq:'Вопросы', report:'Статистика', privacy:'Конфиденциальность'
}
export default function App({page=''}:{page?:string}) {
  const [name, setName] = useState('')
  const [category, setCategory] = useState('На усмотрение комиссии')
  const [result, setResult] = useState<{src:string,meme:string[]}>()
  const [busy,setBusy] = useState(false)
  const [error,setError] = useState('')
  const photo = result?.src
  async function inspect(file:File) {
    setBusy(true)
    setTicket(null)
    setError('')
    setResult(undefined)
    try {
      const {scan} = await import('./scan')
      setResult(await scan(file))
    } catch { setError('Фото не открылось. Попробуйте JPG или PNG.') }
    finally { setBusy(false) }
  }
  const [issued, setTicket] = useState<TicketData | null>(null)
  const [copied, setCopied] = useState(false)
  const ticketRef = useRef<HTMLDivElement>(null)

  const [entry,setEntry]=useState<Entry>()
  const [stats,setStats]=useState<Stats>()
  const [offset,setOffset]=useState(0)
  const [sending,setSending]=useState(false)
  const [check,setCheck]=useState('')
  const [history,setHistory]=useState<RecordItem[]>([])
  useEffect(()=>{
    try {
      const saved=JSON.parse(localStorage.getItem('bureauHistory') || '[]')
      if(Array.isArray(saved)) setHistory(saved.slice(0,20))
    } catch { /* History is optional. */ }
  },[])
  function saveHistory(items:RecordItem[]){
    setHistory(items)
    try { localStorage.setItem('bureauHistory',JSON.stringify(items)) } catch { /* Keep session copy. */ }
  }
  useEffect(()=>{
    if(!check)return
    function dismiss(e:KeyboardEvent){if(e.key==='Escape') setCheck('')}
    document.addEventListener('keydown',dismiss)
    const timer=setTimeout(()=>setCheck(''),5500)
    return ()=>{clearTimeout(timer);document.removeEventListener('keydown',dismiss)}
  },[check])
  const firstDay=['2027-01-01',new Date(Date.now()+10800000).toISOString().slice(0,10)].sort()[1]
  const [day,setDay]=useState(firstDay)
  const [time,setTime]=useState('')
  const [booking,setBooking]=useState(false)
  const [taken,setTaken]=useState<string[]|null>(null)
  const [revision,reload]=useState(0)
  const selecting=booking && !entry?.slot
  const available=(t:string)=>taken && !taken.includes(t) && Date.parse(day+'T'+t+':00+03:00')>Date.now()
  const [attempt,setAttempt]=useState(0)
  useEffect(()=>{
    if(page) return
    const applySelection=()=>{
      const hash=location.hash.slice(1)
      if(hash && Object.prototype.hasOwnProperty.call(pages,hash)){
        location.replace('/'+hash+'/')
        return
      }
      const service=hash.match(/^service=(\d+)$/)
      if(service && categories[Number(service[1])]) setCategory(categories[Number(service[1])].name)
      const slot=hash.match(/^slot=(\d{4}-\d{2}-\d{2})T(\d{2}:\d{2})$/)
      if(slot && slot[1]>=firstDay && times.includes(slot[2])){
        setDay(slot[1]);setTime(slot[2]);setBooking(true);setTaken(null);reload(n=>n+1)
      }
      if(hash)window.history.replaceState(null,'',location.pathname+location.search)
    }
    applySelection()
    window.addEventListener('hashchange',applySelection)
    return ()=>window.removeEventListener('hashchange',applySelection)
  },[page,firstDay])
  useEffect(()=>{
    if(page && page!=='report' && page!=='calendar') return
    let active=true
    async function refresh(){
      try {
        const data=await queue(false,selecting?day:'')
        if(active){
          setStats(data.stats);setOffset(data.now-Date.now())
          setTaken(data.taken)
          if(time && data.taken.includes(time) && !data.entry?.slot){
            setTime('')
            setError('Это время уже заняли. Выберите другое.')
          }
          if(data.entry) setEntry(data.entry)
        }
      } catch { if(active){setTaken(null);setStats(undefined)} }
    }
    refresh()
    const timer=setInterval(()=>{if(!document.hidden) refresh()},30000)
    return ()=>{active=false;clearInterval(timer)}
  },[day,selecting,time,revision,page])
  const ticket = issued ?? {
    id: '------', name: name.trim() || 'Заявитель',
    category: categories.find(c => c.name === category) ?? categories[1],
    date: 'Образец'
  }
  const generate = async () => {
    if(sending || (selecting && (!time || !available(time)))) return
    const item = category === 'На усмотрение комиссии' ? pick(categories) : categories.find(x => x.name === category)!
    setCopied(false)
    setError('')
    setSending(true)
    setCheck('')
    const reason=Math.random()<0.42 ? pick(inspections.filter(x=>x!==issued?.check)) : ''
    try {
      const data=await queue(true,selecting?day:'',selecting?time:'')
      if(reason) setCheck(reason)
      setStats(data.stats);setOffset(data.now-Date.now())
      const current=data.entry!
      setEntry(current)
      goal('ticket_issued')
      if(selecting && current.slot) goal('booking_confirmed')
      const decision=pick(decisions.filter(d=>d!==issued?.decision))
      const id=String(current.id).padStart(6,'0')
      const slot=current.slot || current.estimate
      setTicket({id,decision,check:reason,category:item,date:new Date(current.created).toLocaleDateString('ru-RU',{timeZone:'Europe/Moscow'}),name:name.trim()||'Заявитель'})
      saveHistory([{number:id, service:item.name,stamp:decision[2],reason:decision[1],result:decision[0],at:new Date().toISOString(),slot:slot?formatSlot(slot):'Ожидается',check:reason},...history].slice(0,20))
      setAttempt(n=>n+1)
      requestAnimationFrame(()=>ticketRef.current?.parentElement?.scrollIntoView({block:'start'}))
    } catch (err) {
      const code=err instanceof Error?err.message:''
      setError(code==='taken'?'Это время уже заняли. Выберите другое.':code==='past'?'Это время уже прошло. Выберите другое.':code==='existing'?'Бронь уже оформлена. Обновляем данные.':'Реестр недоступен. Повторите запрос, второе место не создастся.')
      setTime('')
      reload(n=>n+1)
    }
    finally {setSending(false)}
  }

  const download = async () => {
    if (!ticketRef.current) return
    const data = await toPng(ticketRef.current, { pixelRatio: 2, cacheBust: true })
    const a = document.createElement('a')
    a.download = `queue-life-${ticket?.id}.png`
    a.href = data
    a.click()
    goal('png_download')
  }

  const share = async () => {
    if (!ticketRef.current || !ticket) return
    const blob = await (await fetch(await toPng(ticketRef.current, { pixelRatio: 2 }))).blob()
    const file = new File([blob], `queue-life-${ticket.id}.png`, { type: 'image/png' })
    if (navigator.canShare?.({ files: [file] })) { await navigator.share({ title: 'Мой талон в нормальную жизнь', files: [file] }); goal('ticket_shared') }
    else {
      await navigator.clipboard.writeText(window.location.href)
      goal('link_copied')
      setCopied(true)
      setTimeout(() => setCopied(false), 1800)
    }
  }

  return <main className="shell">
    <Garland/><header className="top"><a className="brand" href="/"><img src="/talon.svg" width="44" height="44" alt=""/> Бюро ожидания</a><nav aria-label="Разделы бюро">
      {Object.entries(pages).filter(([key])=>key!=='privacy').map(([key,label])=>
        <a key={key} aria-current={page===key?'page':undefined} href={key?'/'+key+'/':'/'}>{label}</a>)}
    </nav></header>
    {!page && <>
    <section className="hero" id="form">
      <div className="eyebrow"><span/> НЕЗАВИСИМЫЙ РАЗВЛЕКАТЕЛЬНЫЙ ПРОЕКТ</div>
      <h1>Очередь на<br/><em>нормальную жизнь</em></h1>
      <p className="lead">Выберите желание и получите шуточный талон с печатью. Номер и время настоящие, комиссия выдуманная. Обжаловать решение можно хоть до пятницы.</p>

        <fieldset disabled={sending} className="form-card ym-hide-content ym-disable-keys">
          <div className="step">01 <span>ЗАПОЛНЕНИЕ ЗАЯВКИ</span></div>
          <label htmlFor="person">Имя заявителя</label>
          <input className="ym-disable-keys" id="person" value={name} onChange={e => setName(e.target.value)} placeholder="Ваше имя (необязательно)" maxLength={32}/>
          <label htmlFor="wish">Предмет обращения</label>
          <select className="ym-disable-keys" id="wish" value={category} onChange={e => setCategory(e.target.value)}>
            <option>На усмотрение комиссии</option>
            {categories.map(c => <option key={c.name}>{c.name}</option>)}
          </select>
          {entry?.slot ? <div className="appointment"><small>БРОНЬ ПОДТВЕРЖДЕНА</small>{formatSlot(entry.slot)}</div> :
          <div className="schedule">
            <label className="toggle"><input className="ym-disable-keys" type="checkbox" checked={booking} onChange={e=>{setBooking(e.target.checked);setTaken(null);setTime('');setError('')}}/>Забронировать нормальную жизнь</label>
            {selecting && <>
              <label htmlFor="day">Дата начала новой жизни</label>
              <input className="ym-disable-keys" id="day" type="date" min={firstDay} max="2099-12-31" value={day} onChange={e=>{setDay(e.target.value);setTaken(null);setTime('');setError('')}}/>
              <label htmlFor="time">Время начала по Москве</label>
              <select className="ym-disable-keys" id="time" value={time} disabled={!taken || !day} onChange={e=>{setTime(e.target.value);setError('')}}>
                <option value="">{!day?'Выберите дату':!taken?'Проверяем расписание…':times.some(available)?'Выберите время':'Свободного времени нет'}</option>
                {times.map(t=><option key={t} value={t} disabled={!available(t)}>{t}{taken?.includes(t)?' — занято':!available(t)?' — недоступно':''}</option>)}
              </select>
              <p className="hint">Одно время на весь портал. После подтверждения изменить дату нельзя.</p>
            </>}
          </div>}
          <div className="picker">
            <button className="upload" disabled={busy} onClick={()=>document.getElementById('photo')?.click()}>
              {photo ? <img src={photo} alt=""/> : <Upload size={18}/>}
              {busy ? 'Проводится экспертиза…' : result ? result.meme[0]+' · Сменить фото' : 'Приложить фотоматериалы'}
            </button>
            {photo && <button className="remove" aria-label="Удалить фото" onClick={()=>{setResult(undefined);setTicket(null)}}><X size={18}/></button>}
          </div>
          <input className="ym-disable-keys" id="photo" type="file" accept="image/*" hidden disabled={busy} onChange={e=>{const f=e.target.files?.[0];e.target.value='';if(f) void inspect(f)}}/>
          <p role="status" className="hint">{error || (busy ? 'При первом запуске загружается модель (~16 МБ).' : 'Фото остаётся на устройстве. Сканер может ошибаться, особенно до обеда.')}</p>
          <button className="primary" disabled={busy || (selecting && (!time || !available(time)))} onClick={generate}>{sending ? "Оформляем…" : selecting ? "Подтвердить бронь" : entry ? "Получить решение" : "Встать в очередь"} <ArrowRight size={18}/></button>
          <p className="fine">Одно место на браузер. <a href="/privacy/">Как хранятся данные</a></p>
        </fieldset>
      </section>
        <section className="preview-wrap ym-hide-content">
          <div className="slot"/>
          <div key={attempt} className={issued ? 'paper issued' : 'paper'}>
          <div className="ticket" ref={ticketRef}>
            <div className="ticket-head"><Ticket/> БЮРО ОЖИДАНИЯ <span>№ 01</span></div>
            <small>ТАЛОН ЭЛЕКТРОННОЙ ОЧЕРЕДИ</small>
            <div className="ticket-number">{ticket.id}</div>
            {entry?.slot && <div className="appointment"><small>БРОНЬ ПОДТВЕРЖДЕНА</small>{formatSlot(entry.slot)}</div>}
            <div className="ticket-person">{photo && <img src={photo} alt="Фото для талона"/>}<div><small>ЗАЯВИТЕЛЬ</small><strong>{ticket.name}</strong></div></div>
            {result && <div className="verdict"><small>ЗАКЛЮЧЕНИЕ • {result.meme[0].toUpperCase()}</small>{result.meme[1]}</div>}
            <div className="ticket-category"><small>ЦЕЛЬ ОБРАЩЕНИЯ</small><strong>{ticket.category.name}</strong></div>
            {issued && <div className="decision"><small>РЕШЕНИЕ КОМИССИИ</small><strong>{issued.decision[0]}</strong><p>{issued.decision[1]}</p><p>{issued.category.stamp}</p>{issued.check && <><small>РЕЕСТР КОНТРОЛЯ НАСТРОЕНИЯ</small>{issued.check}</>}</div>}
            <div className="ticket-wait"><small>ПРЕДПОЛАГАЕМОЕ ВРЕМЯ ОЖИДАНИЯ</small><Waiting entry={entry} offset={offset}/></div>
            <div className="ticket-bottom"><div className="barcode"/>{ticket.date}
              <b className="stamp">БЮРО ОЖИДАНИЯ<strong>{issued ? issued.decision[2] : 'ОБРАЗЕЦ'}</strong>ОКНО № 01</b>
            </div>
          </div></div>
          {issued && <div className="actions"><button onClick={download}><ArrowDownToLine size={17}/> Скачать PNG</button><button onClick={() => share().catch(e => {if(e.name !== "AbortError") void download()})}><Share2 size={17}/> Поделиться</button><button disabled={selecting || sending} aria-label="Пересмотреть решение" className="again" onClick={generate}><RefreshCw size={16}/></button></div>}
          {copied && <p className="copied"><Check size={14}/> Ссылка на сайт скопирована</p>}
        </section>
    {check && <aside className="notice" role="status"><button aria-label="Закрыть проверку" onClick={()=>setCheck('')}><X size={20}/></button><small>ВНЕПЛАНОВАЯ ПРОВЕРКА</small><strong>Реестр контроля настроения</strong><p>{check}</p></aside>}
    </>}
    {page==='report' && <Report stats={stats}/>}
    {page==='catalog' && <Catalog/>}
    {page==='calendar' && <Calendar min={firstDay} booked={entry?.slot} onPick={(d,t)=>location.assign('/#slot='+d+'T'+t)}/>}
    {page==='history' && <Archive items={history} clear={()=>saveHistory([])}/>}
    {page==='faq' && <FAQ/>}
    {page==='privacy' && <Privacy/>}
    <footer><span>© 2026 Бюро ожидания · Независимый развлекательный проект</span><a href="/privacy/">Конфиденциальность</a>{page && <a href="/">За талоном →</a>}</footer>
  </main>
}
