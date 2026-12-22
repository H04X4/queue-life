import {useEffect,useState} from 'react'
import {ArrowUpRight, ChevronLeft, ChevronRight} from 'lucide-react'
import {queue} from './queue'

export const services=[
  {name:'Финансовая стабильность',text:'Чтобы после списания за квартиру оставалось на жизнь. В том числе на ту, которую вы сейчас оформляете.',tip:'Перенесите одну забытую подписку из статьи «расходы» в статью «воспоминания».',stamp:'Бюджет согласован. Осталось найти бюджет.'},
  {name:'Нормальный отпуск',text:'Для тех, кто вернулся с моря и сразу взял выходной, чтобы отдохнуть от отпуска.',tip:'Напишите автоответ «Я вернусь в понедельник». Уточнять, в какой именно, бюро не требует.',stamp:'Заявитель временно недоступен даже для самого себя.'},
  {name:'Настоящая любовь',text:'Совместное проживание с человеком, который не спрашивает «ты будешь?», когда картошку уже доели.',tip:'Предложите конкретную встречу вместо «надо как-нибудь увидеться». Как-нибудь в календаре нет.',stamp:'Дело передано в отдел взаимности. Ожидаем второе заявление.'},
  {name:'Внутреннее спокойствие',text:'Справка о праве не вздрагивать, когда в рабочем чате появляется надпись «печатает…».',tip:'Отключите уведомления одного чата на полчаса. Бюро побудет на связи за вас.',stamp:'Тревога отпущена домой под расписку.'},
  {name:'Успешный успех',text:'Для граждан, у которых в списке дел уже есть пункт «составить список дел».',tip:'Выберите одно дело на десять минут. Остальным присвойте статус «на согласовании».',stamp:'Успех зарегистрирован. Торжественное открытие перенесено из-за успеха.'},
  {name:'Выспаться',text:'Восемь часов без звонков, ремонта этажом выше и внезапного интереса к истории Византии.',tip:'Поставьте телефон на зарядку вне досягаемости руки. Византия переживёт ещё одну ночь.',stamp:'Подъём обжалован. Одеяло выступило поручителем.'}
]
export function Catalog({choose}:{choose:(name:string)=>void}){
  return <section className="department" id="catalog">
    <small>ОТДЕЛ ПРИЁМА ЖЕЛАНИЙ</small><h2>Каталог жизненных услуг</h2>
    <div className="catalog">{services.map((s,i)=><article key={s.name}>
      <small>ФОРМА 0{i+1}</small><h3>{s.name}</h3><p>{s.text}</p>
      <details><summary>Что делать до приёма</summary><p>{s.tip}</p></details>
      <a href="#form" onClick={()=>choose(s.name)}>Выбрать услугу <ArrowUpRight size={16}/></a>
    </article>)}</div>
  </section>
}

const pad=(n:number)=>String(n).padStart(2,'0')
export const times=Array.from({length:48},(_,i)=>pad(Math.floor(i/2))+':'+(i%2?'30':'00'))
export function Calendar({min,booked,onPick}:{min:string,booked?:string,onPick:(day:string,time:string)=>void}){
  const [day,setDay]=useState(min)
  const [ready,setReady]=useState(false)
  useEffect(()=>setReady(true),[])
  const [schedule,setSchedule]=useState<{day:string,taken:string[],now:number}>()
  const [failed,fail]=useState(false)
  const [retry,refresh]=useState(0)
  useEffect(()=>{
    let active=true
    fail(false)
    setSchedule(undefined)
    if(!day || day<min || day>'2099-12-31') return
    async function load(){
      try{
        const data=await queue(false,day)
        if(active){setSchedule({...data,day});fail(false)}
      }catch{if(active){fail(true);setSchedule(undefined)}}
    }
    load()
    const timer=setInterval(()=>{if(!document.hidden)load()},60000)
    return ()=>{active=false;clearInterval(timer)}
  },[day,min,retry,booked])
  function move(step:number){
    setDay(new Date(Date.parse(day)+step*86400000).toISOString().slice(0,10))
  }
  const data=schedule?.day===day?schedule:undefined
  const free=data?times.filter(t=>!data.taken.includes(t)&&Date.parse(day+'T'+t+':00+03:00')>data.now):[]
  return <section id="calendar" className="department">
    <small>РАСПИСАНИЕ · МОСКОВСКОЕ ВРЕМЯ</small><h2>Календарь свободной жизни</h2>
    <p>С 1 января 2027 года каждые полчаса начинается чья-то новая жизнь. Выберите свободное время и подтвердите его в заявлении. До подтверждения место может занять другой посетитель.</p>
    <div className="datebar">
      <button aria-label="Предыдущий день" disabled={!day||day<=min} onClick={()=>move(-1)}><ChevronLeft/></button>
      <input aria-label="Дата в календаре" type="date" min={min} max="2099-12-31" value={day} onChange={e=>setDay(e.target.value)}/>
      <button aria-label="Следующий день" disabled={!day||day>='2099-12-31'} onClick={()=>move(1)}><ChevronRight/></button>
    </div>
    {booked && <p>Ваше время уже закреплено. Изменить бронь нельзя.</p>}
    {!ready?<p>Для просмотра свободных часов включите JavaScript.</p>:failed?<button className="retry" onClick={()=>refresh(retry+1)}>Обновить расписание</button>:!data?<p>{!day||day<min||day>'2099-12-31'?'Выберите доступную дату.':'Проверяем расписание…'}</p>:<>
      <p role="status">Свободно {free.length} из 48. Занятые и прошедшие окна недоступны.</p>
      <div className="hours">{times.map(t=><button key={t} disabled={!!booked||!free.includes(t)} onClick={()=>onPick(day,t)}>{t}</button>)}</div>
    </>}
  </section>
}

export type RecordItem={number:string,service:string,stamp:string,reason:string,result:string,at:string,slot:string,check:string}
export function Archive({items,clear}:{items:RecordItem[],clear:()=>void}){
  return <section id="history" className="department ym-hide-content">
    <small>АРХИВ РЕШЕНИЙ</small><h2>Мои талоны</h2>
    {!items.length?<p>В этом браузере пока тихо. <a href="#form">Получите талон</a>, и здесь появится решение комиссии.</p>:<>
      <p>Последние 20 решений в этом браузере. Удаление истории не отменит бронь.</p>
      {items.map(item=><details key={item.at}><summary>№ {item.number} · {item.service} · {item.stamp}</summary>
        <p>{item.result} {item.reason}</p>{item.check&&<p>{item.check}</p>}<p>Выдан {new Date(item.at).toLocaleString('ru-RU')} · Время в талоне {item.slot}</p></details>)}
      <button className="clear" onClick={clear}>Очистить историю</button>
    </>}
  </section>
}

const faq=[
  ['Это государственный сервис?','Нет. «Бюро ожидания» — независимый развлекательный проект. Мы выдаём картинки и повод переслать их друзьям. У талонов нет юридической силы.'],
  ['Кто проверяет моё настроение?','Реестр контроля настроения — вымышленный отдел бюро. Иногда он выбирает случайную реплику. К истории поиска, переписке и телефону у комиссии доступа нет. Проверку можно сразу закрыть.'],
  ['Как устроена очередь?','Без брони система назначает получасовое окно после предыдущего автоматического талона, пропуская занятые часы. С бронью вы сами выбираете свободное время. Все даты приёма указаны по Москве.'],
  ['Что произойдёт, когда закончится отсчёт?','На талоне появится «Ваше время наступило». Это повод выполнить маленькое задание из каталога. Звонка от специалиста не будет.'],
  ['Можно обжаловать отказ?','Да. Нажмите кнопку с круговой стрелкой рядом со скачиванием. Решение изменится, а место и бронь останутся прежними. Гарантируем только смену формулировки.'],
  ['Почему на другом устройстве нет моего талона?','Очередь привязана к случайному коду в браузере. На другом устройстве, другом адресе сайта или после очистки данных код будет новым. Скачайте PNG, чтобы оставить копию.'],
  ['Обязательно ли прикладывать фото?','Нет. Можно оставить пустыми и имя, и фото. Для фотозаключения браузер загружает модель распознавания объектов. Если она не узнала вашего кота, право кота на отпуск сохраняется.']
]
export function Reading(){
  return <>
    <section className="department" id="news"><small>ВНУТРЕННЯЯ ПОЧТА · ВЫПУСК 01</small><h2>Новости бюро</h2>
      <div className="news">
        <article><h3>Понедельник вызван на комиссию</h3><p>В заявлении указано, что он приходит без записи, занимает весь день и возвращается через неделю. Понедельник предложил встретиться в понедельник. Комиссия взяла паузу.</p></article>
        <article><h3>Окно № 1 открывается в полночь</h3><p>Первый день в календаре — 1 января 2027 года. В 00:00 можно начать новую жизнь, а в 00:30 уже передумать. Для второй операции бланк не требуется.</p></article>
        <article><h3>Коты получили право подписи</h3><p>Отдел фотозаключений принимает снимки домашних животных. Если на клавиатуре обнаружен кот, рабочий день предлагается завершить до освобождения оборудования.</p></article>
      </div>
    </section>
    <section className="department" id="faq"><small>СПРАВОЧНОЕ ОКНО</small><h2>Частые вопросы</h2>
      {faq.map(([q,a])=><details key={q}><summary>{q}</summary><p>{a}</p></details>)}
    </section>
    <section className="department" id="privacy"><h2>Конфиденциальность и контакты</h2>
      <p>Проект ведёт <a href="https://github.com/H04X4">H04X4</a>. Для работы очереди браузер хранит случайный код и передаёт его серверу Cloudflare. В реестре остаются код, номер, дата выдачи и время приёма. Они нужны для повторной выдачи и защиты от двойной брони. Автоматического удаления записей нет.</p>
      <p>Имя и фото используются в браузере и не отправляются в реестр. В локальной истории хранятся до 20 решений без имени и фото. Её можно стереть в разделе «Мои талоны». Очистка данных сайта удаляет также код доступа к месту, но не серверную запись. При отправке PNG получатель видит всё на талоне.</p>
      <p>Для статистики и рекламы подключены Яндекс Метрика с Вебвизором и РСЯ. Эти сервисы могут использовать cookie, IP-адрес, сведения об устройстве и действиях на странице. Поля формы и талон помечены для скрытия в записях. <a href="https://yandex.ru/legal/confidential/">Политика Яндекса</a>. Ограничить cookie можно в настройках браузера.</p>
      <p id="contact"><a href="https://github.com/H04X4/queue-life/issues/new">Написать автору через GitHub</a> по поводу ошибки, данных или пожелания. Обращения публичны. Не публикуйте код браузера, фото и личные сведения.</p>
    </section>
  </>
}
