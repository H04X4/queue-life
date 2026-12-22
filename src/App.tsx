import { useRef, useState } from 'react'
import { toPng } from 'html-to-image'
import { ArrowDownToLine, ArrowRight, Check, RefreshCw, Share2, Ticket, Upload, X } from 'lucide-react'

const categories = [
  { name: 'Финансовая стабильность', icon: '💸', waits: ['когда «вам одобрено» будет про отпуск, а не кредит', 'после одобрения вселенной', 'примерно 3 рабочих жизни'] },
  { name: 'Нормальный отпуск', icon: '🏖️', waits: ['когда все задачи закроются сами', 'когда в рабочем чате напишут «мы сами»', 'после фразы «надо отдохнуть»'] },
  { name: 'Настоящая любовь', icon: '💗', waits: ['сразу после обновления судьбы', 'когда перестанешь проверять онлайн', 'когда «ты спишь?» напишут в 14:00 с предложением поесть'] },
  { name: 'Внутреннее спокойствие', icon: '🧘', waits: ['после отключения уведомлений', 'когда всё наконец загрузится', 'когда мама научится писать после «позвони» причину'] },
  { name: 'Успешный успех', icon: '🚀', waits: ['как только купите курс «Как продать этот курс»', 'когда ретроградный Меркурий разрешит', 'в течение 999 рабочих дней'] },
  { name: 'Выспаться', icon: '😴', waits: ['в ближайшие выходные (возможно)', 'после последнего рилса. Да, этого. Нет, следующего', 'по факту поступления сил'] },
]
const pick = <T,>(a: T[]) => a[Math.floor(Math.random() * a.length)]
const number = () => String(Math.floor(100000 + Math.random() * 900000))

type TicketData = { id: string; category: typeof categories[number]; wait: string; date: string; name: string }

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

  const ticket = issued ?? {
    id: '000001', name: name.trim() || 'Человек с большими планами',
    category: categories.find(c => c.name === category) ?? categories[1],
    wait: 'Узнаете при выдаче', date: 'Образец'
  }
  const generate = () => {
    const item = category === 'Любая хорошая новость' ? pick(categories) : categories.find(x => x.name === category)!
    setCopied(false)
    setTicket({ id: number(), category: item, wait: pick(item.waits), date: new Intl.DateTimeFormat('ru-RU', { day: '2-digit', month: 'long', year: 'numeric' }).format(new Date()), name: name.trim() || 'Человек с большими планами' })
    requestAnimationFrame(() => ticketRef.current?.parentElement?.scrollIntoView({block:'nearest'}))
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
    <header className="top"><a className="brand" href="#"><span className="brandmark"><Ticket size={19}/></span> очередь.жизни</a><span className="top-note"><i/> Обед с 9 до 18</span></header>
    <section className="hero">
      <div className="eyebrow"><span/> ЭЛЕКТРОННАЯ ОЧЕРЕДЬ № 0001</div>
      <h1>Очередь на<br/><em>нормальную жизнь</em></h1>
      <p className="lead">Прикрепите селфи, кота или то, что осталось от выходных. Отдел мемов изучит фото и выдаст заключение.</p>

        <section className="form-card">
          <div className="step">01 <span>ЗАПОЛНЕНИЕ ЗАЯВКИ</span></div>
          <label htmlFor="person">Как к вам обращаться?</label>
          <input id="person" value={name} onChange={e => setName(e.target.value)} placeholder="Ваше имя (необязательно)" maxLength={32}/>
          <label htmlFor="wish">Выберите, чего ждёте</label>
          <select id="wish" value={category} onChange={e => setCategory(e.target.value)}>
            <option>Любая хорошая новость</option>
            {categories.map(c => <option key={c.name}>{c.name}</option>)}
          </select>
          <div className="picker">
            <button className="upload" disabled={busy} onClick={()=>document.getElementById('photo')?.click()}>
              {photo ? <img src={photo} alt=""/> : <Upload size={18}/>}
              {busy ? 'Отдел мемов изучает улики…' : result ? result.meme[0]+' · Сменить фото' : 'Загрузить фото на мемную экспертизу'}
            </button>
            {photo && <button className="remove" aria-label="Удалить фото" onClick={()=>{setResult(undefined);setTicket(null)}}><X size={18}/></button>}
          </div>
          <input id="photo" type="file" accept="image/*" hidden disabled={busy} onChange={e=>{const f=e.target.files?.[0];e.target.value='';if(f) void inspect(f)}}/>
          <p role="status" className="hint">{error || (busy ? 'При первом запуске загружается модель (~16 МБ).' : 'Фото остаётся на устройстве. Сканер может ошибаться, особенно до обеда.')}</p>
          <button className="primary" disabled={busy} onClick={generate}>Получить талон <ArrowRight size={18}/></button>
          <p className="fine">Бесплатно. Без регистрации. Без гарантий.</p>
        </section>
      </section>
        <section className="preview-wrap">
          <div className="slot"/>
          <div key={ticket.id} className={issued ? 'paper issued' : 'paper'}>
          <div className="ticket" ref={ticketRef}>
            <div className="ticket-head"><Ticket/> ОЧЕРЕДЬ.ЖИЗНИ <span>№ 01</span></div>
            <small>ТАЛОН ЭЛЕКТРОННОЙ ОЧЕРЕДИ</small>
            <div className="ticket-number">{ticket.id}</div>
            <div className="ticket-person">{photo && <img src={photo} alt="Фото для талона"/>}<div><small>ЗАЯВИТЕЛЬ</small><strong>{ticket.name}</strong></div></div>
            {result && <div className="verdict"><small>МЕМНАЯ ЭКСПЕРТИЗА • {result.meme[0].toUpperCase()}</small>{result.meme[1]}</div>}
            <div className="ticket-category"><small>ЦЕЛЬ ОБРАЩЕНИЯ</small><strong>{ticket.category.icon} {ticket.category.name}</strong></div>
            <div className="ticket-wait"><small>ПРЕДПОЛАГАЕМОЕ ВРЕМЯ ОЖИДАНИЯ</small><strong>{ticket.wait}</strong></div>
            <div className="ticket-bottom"><div className="barcode"/>{ticket.date}
              <b className="stamp">★ СЛУЖБА ЖИЗНИ ★<strong>{issued ? (result?.meme[2] || 'ПРИНЯТО') : 'ОБРАЗЕЦ'}</strong>ОКНО № 01</b>
            </div>
            <div className="ticket-disclaimer">Шуточный талон • Сроки зависят от вселенной</div>
          </div></div>
          {issued && <div className="actions"><button onClick={download}><ArrowDownToLine size={17}/> Скачать PNG</button><button onClick={() => share().catch(e => {if(e.name !== "AbortError") void download()})}><Share2 size={17}/> Поделиться</button><button aria-label="Новый талон" className="again" onClick={generate}><RefreshCw size={16}/></button></div>}
          {copied && <p className="copied"><Check size={14}/> Ссылка на сайт скопирована</p>}
        </section>
    <footer><span>© 2026 Очередь на нормальную жизнь</span><span>Ваше время обязательно наступит. Наверное.</span></footer>
  </main>
}