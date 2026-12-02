# Выпуск версии

Сайт и релиз выкладывает GitHub Actions по тегу `vX.Y.Z` (`.github/workflows/ci.yml`). Руками ничего не копируем.
Весь процесс разработки — в [workflow.md](workflow.md).

1. В `main` всё нужное слито, CI зелёный, автор посмотрел и сказал «выпускаем».
2. Ветка `chore/release-X.Y.Z`: в `CHANGELOG.md` раздел «Не выпущено» → `## [X.Y.Z] — ГГГГ-ММ-ДД`
   (над ним — новый пустой «Не выпущено»). PR → слияние.
   Версии: MAJOR — большая перестройка, MINOR — новая машина/концовка/функция, PATCH — правки.
3. Тег на `main`:
   ```powershell
   git switch main; git pull; git tag vX.Y.Z; git push origin vX.Y.Z
   ```
4. Actions → CI для тега: тесты → сайт https://erlanes.github.io/Sobery-mashinu/ → GitHub Release с текстом
   из `CHANGELOG.md` и файлами `sobery-mashinu.html` (офлайн, открыть с диска) и `sobery-mashinu-pwa.zip`.
   Если в `CHANGELOG.md` нет раздела этой версии, публикация остановится — `tools/release_notes.py X.Y.Z` проверяет это.
5. Версия кэша в `sw.js` — хеш сборки, поэтому установленное приложение обновится само.

Переопубликовать тег (например, после сбоя GitHub): Actions → CI → Run workflow → выбрать тег.
