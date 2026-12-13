# Собери машину

Детская игра для малыша 2–3 лет: собрать машину из деталей и посмотреть, как она оживает.
Каждую машину собирают, перетаскивая детали из ленты внизу на их места. Голос папы называет деталь,
а после сборки машину можно нажать, и она покажет свою концовку: трактор копает яму, бык делает сальто…

**Играть:** https://erlanes.github.io/Sobery-mashinu/ (можно установить на телефон как приложение и играть без интернета)

| Машина | Концовка |
|---|---|
| Синий трактор | копает ковшом яму и высыпает землю в кучу |
| Грузовик | поднимает кузов и высыпает песок |
| Поливалка | смывает грязь с дороги |
| Каток | укатывает кучи асфальта в ровную дорогу |
| Акула (монстр-трак) | ныряет в море, плывёт плавником и выпрыгивает обратно на пляж |
| Бычок (монстр-трак) | заезжает на рампу-полуарку, делает сальто и разбивается, потом собирается снова |
| Пёсик (монстр-трак) | гоняет мячик к будке и догоняет его |
| Ракета | обратный отсчёт лампами, пламя и дым, улетает в космос мимо планеты и луны, на площадке появляется новая |

## Быстрый старт

```bash
python3 tools/build.py              # собрать игру в dist/
open dist/web/index.html            # или просто открыть dist/sobery-mashinu.html в браузере
python3 -m pytest -q                # проверки (нужны: pip install pytest playwright; python3 -m playwright install chromium)
python3 tools/build.py --serve      # собрать и открыть на планшете в той же Wi-Fi
```

Нужен Python 3.10+ и Pillow (`pip install pillow`): сборка перекодирует PNG-картинки в WebP — игра втрое легче
(без Pillow соберётся, но с PNG и предупреждением). Для тестов — pytest и Playwright,
для обработки звука — ffmpeg.

## Устройство репозитория

```
src/                    исходный код
  index.html            каркас страницы
  styles/               game.css, fonts.css
  js/                   скрипты игры по разделам (порядок подключения — js/order.json)
    data/  audio/  game/  ui/  finales/  main.js
  pwa/                  service worker и вставки для устанавливаемой версии
assets/                 всё содержимое игры
  machines/<машина>/    level.json, art.json + img/, bg.svg   (список и порядок — machines.json)
  common/               «лишние» детали, дым, капли
  audio/voice|sfx|music голос папы, звуковые эффекты, музыка
  fonts/  pwa/          шрифт Rubik, иконки и манифест приложения
tools/                  build.py, frames.py (покадровые снимки концовок), audio/ (голос и звуки), images/ (картинки)
tests/                  автотесты (pytest + Playwright)
docs/                   документация: архитектура, как добавить машину, концовки, звук, выпуск, план
.claude/agents/         исполнители Claude Code: planner, artist, animator, sound, reviewer
.github/workflows/      CI: тесты на каждый PR; тег vX.Y.Z -> сайт на GitHub Pages и релиз
```

## Документация

- [docs/architecture.md](docs/architecture.md) — как устроена игра
- [docs/adding-a-machine.md](docs/adding-a-machine.md) — как добавить новую машину
- [docs/finales.md](docs/finales.md) — как сделать концовку (анимацию)
- [docs/audio.md](docs/audio.md) — голос, звуки, музыка
- [docs/workflow.md](docs/workflow.md) — **как мы разрабатываем**: роли, ветки, PR, релизы, разовая настройка GitHub
- [docs/images.md](docs/images.md) — картинки через ChatGPT Plus (или API OpenAI)
- [docs/release.md](docs/release.md) — выпуск версии
- [docs/roadmap.md](docs/roadmap.md) — план развития
- [CHANGELOG.md](CHANGELOG.md) — история изменений, [CREDITS.md](CREDITS.md) — источники звуков и шрифтов
- [CLAUDE.md](CLAUDE.md) — правила проекта для Claude Code

## Как вести разработку

Задачи — в [Issues](https://github.com/erlanes/Sobery-mashinu/issues) (шаблоны: ошибка, идея, новая машина).
Каждое изменение — отдельная ветка и pull request; перед слиянием `pytest` должен проходить,
а изменённую анимацию нужно посмотреть по кадрам (`tools/frames.py`). Выпуск — по [docs/release.md](docs/release.md).
