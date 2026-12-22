import { FilesetResolver, ObjectDetector } from '@mediapipe/tasks-vision'

let model: Promise<ObjectDetector> | undefined
async function init() {
  const root = new URL('.', location.href)
  return ObjectDetector.createFromOptions(await FilesetResolver.forVisionTasks(new URL('wasm',root).href), {
    baseOptions: {modelAssetPath:new URL('detect.tflite',root).href},
    scoreThreshold:0.42, maxResults:8
  })
}

const memes:Record<string,string[]> = {
  dog:['Собака','Хороший мальчик. Единственный, кто принёс все документы. Даже палку.','ГАВ ДА'],
  cat:['Котик','Уже живёт нормальную жизнь. Талон выписан обслуживающему персоналу.','МЯУ'],
  laptop:['Ноутбук','Заявитель открыл 47 вкладок. В какой из них жизнь, пока не вспомнил.','НА СОЗВОН'],
  'cell phone':['Телефон','Справка об отсутствии экранного времени отклонена. Мы всё видели.','В ОФЛАЙН'],
  pizza:['Пицца','Пицца приехала за 30 минут. Нормальная жизнь всё ещё ищет подъезд.','С СЫРОМ'],
  cup:['Чашка','Внутри кофе. Снаружи человек, который держится на этом кофе.','ДОЛИТЬ'],
  car:['Машина','Навигатор построил маршрут к успеху через шиномонтаж.','В ОБЪЕЗД'],
  bed:['Кровать','Место постоянной регистрации заявителя установлено. Вставать не надо.','ЕЩЁ 5 МИН'],
  chair:['Стул','Заявитель занял очередь и ушёл. Стул пока справляется.','СИДЕТЬ'],
  bottle:['Бутылка','Уровень жидкости определить удалось. Уровень мотивации ниже горлышка.','ДОЛИТЬ'],
  group:['Несколько человек','Кто из вас крайний? Ладно, выдаём одну нормальную жизнь на всех.','ОПТОМ'],
  person:['Человек','Человек найден. Инструкция к нему утеряна. Пробовали выключить и дать поспать?','ГОДЕН'],
  dark:['Тёмный кадр','Свет в конце тоннеля отключили за неуплату. Работаем с фонариком.','ИЩЕМ'],
  unknown:['Объект не опознан','Кадр изучили всем отделом. Бухгалтер говорит, у него такое же дома.','ЗАГАДКА']
}

export async function scan(file:File) {
  const img = new Image()
  img.src = URL.createObjectURL(file)
  try { await img.decode() } finally { URL.revokeObjectURL(img.src) }
  const canvas = document.createElement('canvas')
  const scale = Math.min(1, 900 / Math.max(img.width,img.height))
  canvas.width = Math.max(1,Math.round(img.width*scale))
  canvas.height = Math.max(1,Math.round(img.height*scale))
  const ctx = canvas.getContext('2d')!
  ctx.fillStyle='white'
  ctx.fillRect(0,0,canvas.width,canvas.height)
  ctx.drawImage(img,0,0,canvas.width,canvas.height)
  const src = canvas.toDataURL('image/jpeg',.9)
  try {
    const detector = await (model ??= init())
    const tags = detector.detect(canvas).detections.map(d=>d.categories[0].categoryName)
    const specific = tags.find(t=>t !== 'person' && memes[t])
    const people = tags.filter(t=>t==='person').length
    const pixels = ctx.getImageData(0,0,canvas.width,canvas.height).data
    let sum=0
    for(let i=0;i<pixels.length;i+=32) sum+=pixels[i]+pixels[i+1]+pixels[i+2]
    const key = specific || (people>1?'group':people?'person':sum<4*pixels.length?'dark':'unknown')
    if(key==='person'){
      const light=sum*32/(pixels.length*3)
      if(light<85) return {src,meme:['Человек в полумраке','Селфи из режима энергосбережения. Осталось 2% заряда и одно «да всё нормально».','НА ЗАРЯД']}
      if(light>165) return {src,meme:['Человек на свету','Светлое будущее засветило полкадра. Просим явиться в него без опозданий.','СИЯТЬ']}
      if(canvas.height>canvas.width) return {src,meme:['Человек • вертикальный кадр','В сторис помещается. В график 5/2 категорически нет. Назначена четырёхдневка.','ОТДЫХАТЬ']}
    }
    return {src, meme:memes[key]}
  } catch {
    model=undefined
    return {src,meme:['Сканер недоступен','Фото прикреплено. Эксперт ушёл на обед в 2007 году.','ВРУЧНУЮ']}
  }
}
