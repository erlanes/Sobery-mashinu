# Выпуск версии

Версия выходит, когда в `main` попадает новый раздел `## [X.Y.Z]` в `CHANGELOG.md`. Дальше всё делает
GitHub Actions (`.github/workflows/ci.yml`): тесты → тег `vX.Y.Z` (задание `autotag`) → сайт на GitHub Pages →
GitHub Release. Тег руками не ставим. Весь процесс разработки — в [workflow.md](workflow.md).

1. В `main` всё нужное слито, CI зелёный, автор посмотрел и сказал «выпускаем».
2. Ветка `chore/release-X.Y.Z`: в `CHANGELOG.md` над содержимым «Не выпущено» вставить `## [X.Y.Z] — ГГГГ-ММ-ДД`
   (раздел «Не выпущено» остаётся пустым сверху). Проверка: `python tools/release_notes.py --latest` печатает `X.Y.Z`.
   Версии: MAJOR — большая перестройка, MINOR — новая машина/концовка/функция, PATCH — правки.
3. PR → тесты → слияние (squash).
4. CI на `main`: `autotag` ставит тег `vX.Y.Z` и запускает CI для тега (тег от встроенного токена сам ничего
   не запускает, поэтому — `workflow_dispatch`). Тот выкладывает сайт https://erlanes.github.io/Sobery-mashinu/
   и создаёт Release с текстом из `CHANGELOG.md` и файлами `sobery-mashinu.html` (офлайн) и `sobery-mashinu-pwa.zip`.
5. Версия кэша в `sw.js` — хеш сборки, поэтому установленное приложение обновится само.

Если тег уже есть — `autotag` ничего не делает, так что обычные слияния ничего не публикуют.
Переопубликовать версию (например, после сбоя GitHub): Actions → CI → Run workflow → выбрать тег.
