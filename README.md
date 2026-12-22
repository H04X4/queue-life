# Очередь на нормальную жизнь

Шуточный генератор электронных талонов. React + TypeScript + Vite. Вся генерация работает в браузере, backend и регистрация не нужны.

## Локальный запуск

```bash
npm install
npm run dev
```

## Сборка

```bash
npm run build
```

## GitHub Pages

Workflow находится в `.github/workflows/deploy.yml` и собирает сайт при push в `main`.

В репозитории открой **Settings → Pages** и выбери **Build and deployment → Source: GitHub Actions**. После успешного запуска workflow сайт будет доступен по адресу:

https://h04x4.github.io/queue-life/

Фото выбирается локально и не отправляется на сервер. Талоны генерируются на клиенте. Проект не является государственным сервисом и носит шуточный характер.

## Распознавание фото

MediaPipe Tasks Vision и [EfficientDet Lite0](https://storage.googleapis.com/mediapipe-models/object_detector/efficientdet_lite0/float16/1/efficientdet_lite0.tflite) работают в браузере. Модель загружается при выборе фото. Шутки подбираются по объектам, освещению и формату кадра.
