import { queue, type Entry } from './queue'
import { useEffect, useRef, useState } from 'react'
import { toPng } from 'html-to-image'
import { ArrowDownToLine, ArrowRight, Check, RefreshCw, Share2, Ticket, Upload, X } from 'lucide-react'

const categories = [
  { name: 'Финансовая стабильность', waits: ['когда «вам одобрено» будет про отпуск, а не кредит', 'после одобрения вселенной', 'примерно 3 рабочих жизни'] },
  { name: 'Нормальный отпуск', waits: ['когда все задачи закроются сами', 'когда в рабочем чате напишут «мы сами»', 'после фразы «надо отдохнуть»'] },
  { name: 'Настоящая любовь', waits: ['сразу после обновления судьбы', 'когда перестанешь проверять онлайн', 'когда «ты спишь?» напишут в 14:00 с предложением поесть'] },
  { name: 'Внутреннее спокойствие', waits: ['после отключения уведомлений', 'когда всё наконец загрузится', 'когда мама научится писать после «позвони» причину'] },
  { name: 'Успешный успех', waits: ['как только купите курс «Как продать этот курс»', 'когда ретроградный Меркурий разрешит', 'в течение 999 рабочих дней'] },
  { name: 'Выспаться', waits: ['в ближайшие выходные (возможно)', 'после последнего рилса. Да, этого. Нет, следующего', 'по факту поступления сил'] },
]
const pick = <T,>(a: T[]) => a[Math.floor(Math.random() * a.length)]
const decisions=[
  ['Нормальной жизни не будет.','В выдаче отказано в связи с наличием действующей жизни.','ОТКАЗАНО'],
  ['Будущее временно недоступно.','Для разблокировки предоставьте справку из будущего.','ЗАКРЫТО'],
  ['Счастье начислено по старому адресу.','Получатель в детстве. Перенаправление невозможно.','ДОСТАВЛЕНО'],
  ['Вам одобрено 15 минут нормальной жизни.','Срок действия истёк во время проверки.','ИСТЕКЛО'],
  ['Жизнь продлена на прежних условиях.','Согласие получено при нажатии «Ещё пять минут».','ПРОДЛЕНО']
]
const inspections=['Обнаружена попытка обойти понедельник.','Зафиксирован доступ к хорошему настроению без разрешения.','Обнаружено распространение необоснованной надежды.']


type TicketData = { decision:string[]; check:string; id: string; category: typeof categories[number]; wait: string; date: string; name: string }

const times=Array.from({length:48},(_,i)=>String(Math.floor(i/2)).padStart(2,'0')+':'+(i%2?'30':'00'))
function formatSlot(slot:string){
  return slot.slice(0,10).split('-').reverse().join('.')+' в '+slot.slice(11)+' МСК'
}
export default function App() {
  const [name, setName] = useState('')
  const [category, setCategory] = useState('Любая хорошая новость')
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

  const [total,setTotal]=useState<number|null>(null)
  const [entry,setEntry]=useState<Entry>()
  const [check,setCheck]=useState('')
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
    let active=true
    async function refresh(){
      try {
        const data=await queue(false,selecting?day:'')
        if(active){
          setTaken(data.taken)
          if(time && data.taken.includes(time) && !data.entry?.slot){
            setTime('')
            setError('Это время уже заняли. Выберите другое.')
          }
          setTotal(n=>Math.max(n??0,data.total))
          if(data.entry) setEntry(data.entry)
        }
      } catch { if(active){setTotal(null);setTaken(null)} }
    }
    refresh()
    const timer=setInterval(()=>{if(!document.hidden) refresh()},30000)
    return ()=>{active=false;clearInterval(timer)}
  },[day,selecting,time,revision])
  const ticket = issued ?? {
    id: '------', name: name.trim() || 'Заявитель',
    category: categories.find(c => c.name === category) ?? categories[1],
    wait: 'До особого распоряжения', date: 'Образец'
  }
  const generate = async () => {
    if(check || (selecting && (!time || !available(time)))) return
    const item = category === 'Любая хорошая новость' ? pick(categories) : categories.find(x => x.name === category)!
    setCopied(false)
    setError('')
    const reason=pick(inspections)
    setCheck('Сверяем сведения с реестром несбывшихся планов…')
    try {
      await new Promise(resolve=>setTimeout(resolve,650))
      setCheck(reason)
      const [data]=await Promise.all([queue(true,selecting?day:'',selecting?time:''),new Promise(resolve=>setTimeout(resolve,1700))])
      const current=data.entry!
      setEntry(current)
      setTotal(data.total)
      setTicket({ id:String(current.id).padStart(6,'0'), decision:decisions[(current.id-1+attempt)%decisions.length], check:reason,
        category:item, wait:pick(item.waits), date:new Date(current.created).toLocaleDateString('ru-RU'), name:name.trim()||'Заявитель' })
      setAttempt(n=>n+1)
      requestAnimationFrame(()=>ticketRef.current?.parentElement?.scrollIntoView({block:'start'}))
    } catch (err) {
      const code=err instanceof Error?err.message:''
      setError(code==='taken'?'Это время уже заняли. Выберите другое.':code==='past'?'Это время уже прошло. Выберите другое.':code==='existing'?'Бронь уже оформлена. Обновляем данные.':'Реестр недоступен. Повторите запрос, второе место не создастся.')
      setTime('')
      reload(n=>n+1)
    }
    finally {setCheck('')}
  }

  const download = async () => {
    if (!ticketRef.current) return
    const data = await toPng(ticketRef.current, { pixelRatio: 2, cacheBust: true })
    const a = document.createElement('a')
    a.download = `queue-life-${ticket?.id}.png`
    a.href = data
    a.click()
  }

  const share = async () => {
    if (!ticketRef.current || !ticket) return
    const blob = await (await fetch(await toPng(ticketRef.current, { pixelRatio: 2 }))).blob()
    const file = new File([blob], `queue-life-${ticket.id}.png`, { type: 'image/png' })
    if (navigator.canShare?.({ files: [file] })) await navigator.share({ title: 'Мой талон в нормальную жизнь', files: [file] })
    else {
      await navigator.clipboard.writeText(window.location.href)
      setCopied(true)
      setTimeout(() => setCopied(false), 1800)
    }
  }

  return <main className="shell">
    <header className="top"><a className="brand" href="#"><span className="brandmark"><Ticket size={19}/></span> Бюро ожидания</a><span className="top-note">Пародия на госуслуги</span></header>
    <section className="hero">
      <div className="eyebrow"><span/> ЕДИНЫЙ ПОРТАЛ НЕОКАЗАННЫХ УСЛУГ</div>
      <h1>Очередь на<br/><em>нормальную жизнь</em></h1>
      <p className="lead">Заявление подаётся один раз. Повторное обращение меняет решение комиссии, но не ваше место.</p>
      <div className="registry" aria-live="polite">
        <span>Заявок в очереди <b>{total??'Нет связи'}</b></span>
        <span>Перед вами <b>{entry?entry.id-1:'—'}</b></span>
        <span>Ваш номер <b>{entry?.id??'—'}</b></span>
      </div>

        <fieldset disabled={!!check} className="form-card">
          <div className="step">01 <span>ЗАПОЛНЕНИЕ ЗАЯВКИ</span></div>
          <label htmlFor="person">Имя заявителя</label>
          <input id="person" value={name} onChange={e => setName(e.target.value)} placeholder="Ваше имя (необязательно)" maxLength={32}/>
          <label htmlFor="wish">Предмет обращения</label>
          <select id="wish" value={category} onChange={e => setCategory(e.target.value)}>
            <option>Любая хорошая новость</option>
            {categories.map(c => <option key={c.name}>{c.name}</option>)}
          </select>
          {entry?.slot ? <div className="appointment"><small>БРОНЬ ПОДТВЕРЖДЕНА</small>{formatSlot(entry.slot)}</div> :
          <div className="schedule">
            <label className="toggle"><input type="checkbox" checked={booking} onChange={e=>{setBooking(e.target.checked);setTaken(null);setTime('');setError('')}}/>Забронировать нормальную жизнь</label>
            {selecting && <>
              <label htmlFor="day">Дата начала новой жизни</label>
              <input id="day" type="date" min={firstDay} max="2099-12-31" value={day} onChange={e=>{setDay(e.target.value);setTaken(null);setTime('');setError('')}}/>
              <label htmlFor="time">Время начала по Москве</label>
              <select id="time" value={time} disabled={!taken || !day} onChange={e=>{setTime(e.target.value);setError('')}}>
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
          <input id="photo" type="file" accept="image/*" hidden disabled={busy} onChange={e=>{const f=e.target.files?.[0];e.target.value='';if(f) void inspect(f)}}/>
          <p role="status" className="hint">{error || (busy ? 'При первом запуске загружается модель (~16 МБ).' : 'Фото остаётся на устройстве. Сканер может ошибаться, особенно до обеда.')}</p>
          <button className="primary" disabled={busy || (selecting && (!time || !available(time)))} onClick={generate}>{selecting ? "Подтвердить бронь" : entry ? "Получить решение" : "Встать в очередь"} <ArrowRight size={18}/></button>
          <p className="fine">Одно место на браузер. В реестре хранятся случайный код, номер и дата.</p>
        </fieldset>
      </section>
        <section className="preview-wrap">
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
            {issued && <div className="decision"><small>РЕШЕНИЕ КОМИССИИ</small><strong>{issued.decision[0]}</strong><p>{issued.decision[1]}</p><small>ПРОВЕРКА РКН · ПАРОДИЯ</small>{issued.check}</div>}
            <div className="ticket-wait"><small>ПРЕДПОЛАГАЕМОЕ ВРЕМЯ ОЖИДАНИЯ</small><strong>{ticket.wait}</strong></div>
            <div className="ticket-bottom"><div className="barcode"/>{ticket.date}
              <b className="stamp">БЮРО ОЖИДАНИЯ<strong>{issued ? issued.decision[2] : 'ОБРАЗЕЦ'}</strong>ОКНО № 01</b>
            </div>
            <div className="ticket-disclaimer">Шуточный талон • Сроки зависят от вселенной</div>
          </div></div>
          {issued && <div className="actions"><button onClick={download}><ArrowDownToLine size={17}/> Скачать PNG</button><button onClick={() => share().catch(e => {if(e.name !== "AbortError") void download()})}><Share2 size={17}/> Поделиться</button><button disabled={selecting || !!check} aria-label="Пересмотреть решение" className="again" onClick={generate}><RefreshCw size={16}/></button></div>}
          {copied && <p className="copied"><Check size={14}/> Ссылка на сайт скопирована</p>}
        </section>
    {check && <div className="overlay" role="alert"><section><small>САТИРА · ВЫМЫШЛЕННАЯ ПРОВЕРКА</small><h2>Внеплановая проверка РКН</h2><p>{check}</p><progress aria-label="Проверка"/><p className="hint">Сведения в ведомства не передаются.</p></section></div>}
    <footer><span>© 2026 Очередь на нормальную жизнь</span><span>Вымышленное ведомство. Связи с РКН нет.</span></footer>
  </main>
}