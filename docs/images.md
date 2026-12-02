# Картинки: генерация через OpenAI (ChatGPT)

Картинки рисует модель OpenAI — та же, что рисует в ChatGPT (`chatgpt-image-latest`). Работает через API:
скрипт `tools/images/generate.py` кладёт варианты в `art-inbox/` (не в git), автор выбирает,
`tools/images/prep.py` готовит выбранное для игры.

## Ключ (один раз)

Подписка ChatGPT Plus **не даёт** доступа к API — это отдельный счёт с оплатой за картинки.

1. https://platform.openai.com → войти тем же аккаунтом → Billing: пополнить баланс (несколько долларов хватит надолго).
   Для моделей картинок OpenAI может попросить подтвердить организацию (Settings → Organization → Verify).
2. API keys → Create new secret key → скопировать.
3. Сохранить ключ в переменной окружения пользователя Windows (в PowerShell, вставив ключ вместо `...`):
   ```powershell
   [Environment]::SetEnvironmentVariable('OPENAI_API_KEY', '...', 'User')
   ```
   Перезапустить терминал и Claude. Ключ **никогда** не пишем в файлы проекта и не отправляем в чат.
4. `pip install -r requirements.txt` (там есть `openai`).

Другая модель: переменная `OPENAI_IMAGE_MODEL` или `--model gpt-image-2`.

## Без API

Можно рисовать прямо в ChatGPT: возьмите текст из `tools/images/style.txt` + описание, приложите `final_1.png`
машины как образец, сохраните картинку в `art-inbox/<машина>/` — дальше тот же `prep.py`.

## Как рисуем машину

1. **Машина целиком** — образец для всего остального:
   ```powershell
   python tools/images/generate.py fire whole "a red fire truck with a ladder on the roof and a water cannon" -n 3
   ```
2. **Детали** — по одной, с образцом, чтобы совпали цвета и обводка:
   ```powershell
   python tools/images/generate.py fire ladder "only the roof ladder of this fire truck, nothing else" --ref art-inbox/fire/whole-....png
   ```
3. **Фон** (1200×800, низ — земля):
   ```powershell
   python tools/images/generate.py fire bg "a quiet town street with small houses and trees, flat ground in the lower part" --opaque --size 1536x1024
   ```
4. **Выбранное — в игру** (имя по роли, см. `docs/adding-a-machine.md`):
   ```powershell
   python tools/images/prep.py art-inbox/fire/whole-....png assets/machines/fire/img/final_1.png --max 820
   ```
   `--key-bg` — если модель нарисовала на белом фоне; `--flip` — если машина смотрит влево.

Рядом с каждой картинкой лежит `.json` с промптом, моделью и датой — оттуда строчка в `CREDITS.md`.

## Правила

- Общий стиль — `tools/images/style.txt` (добавляется сам; правьте его, а не каждый промпт).
- Нельзя: чужие бренды, логотипы, надписи, реальные модели машин и мультгерои, страшное.
- Варианты выбирает автор. Один запрос = до 4 вариантов, каждый платный.
- Не совпадает с местом детали — не подгонять молча, сказать автору.
