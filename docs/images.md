# Картинки: ChatGPT

Машины, детали и «лишние» детали рисует ChatGPT. Основной способ — **подписка ChatGPT Plus**: автор вставляет
запрос в проект ChatGPT и скачивает картинку, всё остальное делает Claude. Запасной — **API OpenAI**
(отдельная оплата за картинки): Claude рисует сам, без кликов, удобно для пачки деталей.

**Фоны не рисуем:** фон машины — `bg.svg`, нарисованный кодом, на его геометрию опираются концовки
(море акулы, рампа быка). Новый фон — задача для кода, не для ChatGPT.

## Способ 1: ChatGPT Plus

Программно управлять сайтом ChatGPT нельзя (условия OpenAI запрещают автоматически забирать оттуда результаты),
поэтому три шага остаются за автором — вставить, выбрать, скачать.

### Настройка (один раз)
1. ChatGPT → **Projects** → New project → «Собери машину — художник».
2. Project settings → **Instructions**: вставить текст из `tools/images/chatgpt-project.md` (всё, что ниже линии).
3. Образцы стиля: `python tools/images/refs.py --open` — откроется папка `art-inbox/refs/` с готовыми машинами игры;
   перетащить все `ref-*.png` в **Files** проекта. Новая машина в игре → догрузить её `ref-<машина>.png`.

### Каждая картинка
| Шаг | Кто | Что |
|---|---|---|
| 1 | автор | «Нужна лестница для пожарной» |
| 2 | Claude | `python tools/images/ask.py part fire "the roof ladder"` — запрос в буфере обмена |
| 3 | автор | новый чат в проекте → вставить (Ctrl+V) → если не нравится, «ещё вариант» → **скачать** понравившуюся |
| 4 | автор | «готово» |
| 5 | Claude | `python tools/images/take.py fire ladder` — забирает свежую картинку из «Загрузок» в `art-inbox/fire/` |
| 6 | Claude | `python tools/images/prep.py ... --max 800` — обрезка, фон, размер, имя по роли → в `assets/`, строчка в `CREDITS.md` |

Виды запросов `ask.py`: `whole "<машина>"` — машина целиком (с неё начинаем новую машину);
`part <машина> "<деталь>"` — деталь в стиле машины (её образец из проекта или картинка выше в том же чате);
`wrong "<предмет>"` — «лишняя» деталь, которую ребёнок не должен поставить.
Детали новой машины просите **в том же чате**, где нарисована сама машина: так ChatGPT держит цвета.

Если ChatGPT нарисовал не на прозрачном фоне — `take.py` предупредит, `prep.py --key-bg` уберёт однотонный фон.
Если машина смотрит влево — `prep.py --flip`.

## Способ 2: API OpenAI

Подписка Plus к API не относится: нужен ключ на https://platform.openai.com и пополненный баланс (Billing).
Для моделей картинок OpenAI может попросить подтвердить организацию (Settings → Organization → Verify).

1. API keys → Create new secret key → сохранить в переменной окружения пользователя (вставив ключ вместо `...`):
   ```powershell
   [Environment]::SetEnvironmentVariable('OPENAI_API_KEY', '...', 'User')
   ```
   Перезапустить терминал и Claude. Ключ **никогда** не пишем в файлы проекта и не отправляем в чат.
2. Рисует `generate.py` (стиль из `tools/images/style.txt` добавляется сам), варианты — в `art-inbox/<машина>/`:
   ```powershell
   python tools/images/generate.py fire whole "a red fire truck with a ladder on the roof" -n 3
   python tools/images/generate.py fire ladder "only the roof ladder of this fire truck" --ref art-inbox/fire/whole-....png
   ```
   Модель — `chatgpt-image-latest` (как в ChatGPT); другая — `OPENAI_IMAGE_MODEL` или `--model gpt-image-2`.

## В игру (оба способа)

```powershell
python tools/images/prep.py art-inbox/fire/whole-....png assets/machines/fire/img/final_1.png --max 820
```
Имена — по роли (`final_1.png`, `slots-ladder-png.png`, см. `docs/adding-a-machine.md`), никогда по имени скачанного файла.
Рядом с каждой картинкой в `art-inbox/` лежит `.json` с источником, запросом и датой — оттуда строчка в `CREDITS.md`.

## Правила

- Стиль: инструкции проекта (`tools/images/chatgpt-project.md`) и `tools/images/style.txt` — менять их вместе.
- Нельзя: чужие бренды, логотипы, надписи, реальные модели машин и мультгерои, страшное.
- Варианты выбирает автор. `art-inbox/` — не в git; в игру попадает только выбранное.
- Не совпадает с местом детали — не подгонять молча, сказать автору.
