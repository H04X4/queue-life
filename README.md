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
