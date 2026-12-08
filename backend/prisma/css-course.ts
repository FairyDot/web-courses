import type { ModuleContent } from './html-course.js';

export const cssModules: readonly ModuleContent[] = [
  {
    key: 'css-basics',
    name: 'Основы CSS',
    lessons: [
      {
        key: 'connect',
        name: 'Подключение стилей',
        description: 'Три способа подключить CSS и почему лучше внешний файл',
        theory:
          'CSS (Cascading Style Sheets) описывает, как выглядят элементы страницы: цвет, размер шрифта, отступы, расположение. HTML отвечает за смысл, CSS — за внешний вид.\n\n### Три способа подключения\n1. **Внешний файл** — `<link rel="stylesheet" href="style.css">` в `<head>`. Один файл стилей подключается ко всем страницам сайта, и браузер кэширует его.\n2. **Тег `<style>`** внутри `<head>` — удобно для небольших примеров на одной странице.\n3. **Атрибут `style`** у элемента — `<p style="color: red">`. Такой стиль трудно переиспользовать и поддерживать.\n\n### Правило CSS\nПравило состоит из селектора и блока объявлений: `p { color: navy; }`. `color` — свойство, `navy` — значение, объявление заканчивается точкой с запятой.',
        example: '<head>\n  <link rel="stylesheet" href="style.css">\n</head>\n\n/* style.css */\np {\n  color: navy;\n  font-size: 18px;\n}',
        workshop:
          '### Попробуй\nСоздай рядом с `index.html` файл `style.css`, подключи его через `<link>` и задай абзацам цвет. Обнови страницу.\n\n### Частая ошибка\nЕсли стили не применились, проверь путь в `href` и то, что `<link>` стоит внутри `<head>`. Во вкладке «Сеть» инструментов разработчика видно, загрузился ли файл.',
        exercises: [
          {
            type: 'SINGLE_CHOICE',
            question: 'Какой способ подключения CSS лучше всего подходит для сайта из многих страниц?',
            options: ['Атрибут style у каждого элемента', 'Внешний файл через <link>', 'Тег <style> на каждой странице'],
            correctIndexes: [1],
            tags: ['CSS', 'Подключение'],
          },
          {
            type: 'TEXT_INPUT',
            question: 'Какое значение атрибута rel нужно указать у <link>, чтобы подключить таблицу стилей?',
            acceptedAnswers: ['stylesheet', 'rel="stylesheet"'],
            tags: ['CSS', 'Подключение'],
          },
          {
            type: 'MULTIPLE_CHOICE',
            question: 'Из чего состоит объявление в правиле p { color: navy; }?',
            options: ['Свойство color', 'Селектор p', 'Значение navy', 'Тег <style>'],
            correctIndexes: [0, 2],
            tags: ['CSS', 'Синтаксис'],
          },
        ],
      },
      {
        key: 'selectors',
        name: 'Селекторы',
        description: 'Как выбрать нужные элементы: по тегу, классу, id и вложенности',
        theory:
          'Селектор говорит браузеру, к каким элементам применить правило.\n\n- `p` — **по тегу**: все абзацы.\n- `.card` — **по классу**: все элементы с `class="card"`. Классов у элемента может быть несколько.\n- `#main` — **по id**: один элемент с `id="main"`. Id на странице должен быть уникальным.\n- `nav a` — **потомки**: ссылки внутри `nav` на любой глубине.\n- `ul > li` — **дочерние**: только прямые потомки.\n- `a:hover` — **псевдокласс**: состояние элемента, например наведение курсора.\n\nДля оформления почти всегда используют классы: они переиспользуются и не связаны со структурой страницы.',
        example: '.card {\n  padding: 16px;\n}\n\nnav a:hover {\n  text-decoration: underline;\n}\n\n#main > h1 {\n  font-size: 32px;\n}',
        workshop:
          '### Попробуй\nДобавь двум абзацам класс `note` и задай `.note` фон. Затем наведи курсор на ссылку и посмотри, как работает `:hover`.\n\n### Проверь себя\nВ инструментах разработчика выдели элемент: на панели стилей видно, какие правила к нему применились и какие перечёркнуты.',
        exercises: [
          {
            type: 'TEXT_INPUT',
            question: 'Каким символом начинается селектор по классу?',
            acceptedAnswers: ['.', 'точка', 'точкой'],
            tags: ['CSS', 'Селекторы'],
          },
          {
            type: 'SINGLE_CHOICE',
            question: 'Что выберет селектор ul > li?',
            options: ['Все li на странице', 'Только li, которые являются прямыми детьми ul', 'Все ul внутри li'],
            correctIndexes: [1],
            tags: ['CSS', 'Селекторы'],
          },
          {
            type: 'SINGLE_CHOICE',
            question: 'Какой селектор описывает ссылку под курсором?',
            options: ['a:hover', 'a.hover', 'a#hover'],
            correctIndexes: [0],
            tags: ['CSS', 'Псевдоклассы'],
          },
        ],
      },
      {
        key: 'cascade',
        name: 'Каскад и специфичность',
        description: 'Какое правило побеждает, если их несколько',
        theory:
          'Если к элементу подходят несколько правил с одним свойством, браузер выбирает одно по правилам **каскада**.\n\n### Специфичность\nУ каждого селектора есть вес. Упрощённо: id весит больше класса, а класс — больше тега. Поэтому `#title` перекроет `.title`, а `.title` — `h1`.\n\n### Порядок\nПри равной специфичности побеждает правило, которое объявлено **позже**.\n\n### Наследование\nНекоторые свойства, например `color` и `font-family`, наследуются: заданный у `body` цвет получат вложенные элементы. Отступы и рамки не наследуются.\n\n`!important` перебивает обычные правила, но ломает предсказуемость. Используй его только как крайнюю меру.',
        example: 'h1 { color: black; }\n.title { color: navy; }   /* победит у <h1 class="title"> */\n\np { color: gray; }\np { color: green; }      /* победит: объявлено позже */',
        workshop:
          '### Эксперимент\nЗадай заголовку цвет через тег, класс и id одновременно. Удаляй правила по одному и смотри, какой цвет остаётся.\n\n### Подсказка\nВ инструментах разработчика перечёркнутые объявления — это проигравшие в каскаде.',
        exercises: [
          {
            type: 'SINGLE_CHOICE',
            question: 'Какое правило применится к <h1 class="title">?',
            options: ['h1 { color: black }', '.title { color: navy }', 'Применятся оба цвета сразу'],
            correctIndexes: [1],
            tags: ['CSS', 'Каскад'],
          },
          {
            type: 'MULTIPLE_CHOICE',
            question: 'Какие свойства наследуются вложенными элементами?',
            options: ['color', 'margin', 'font-family', 'border'],
            correctIndexes: [0, 2],
            tags: ['CSS', 'Наследование'],
          },
          {
            type: 'SINGLE_CHOICE',
            question: 'Два правила с одинаковой специфичностью задают разный цвет. Какое победит?',
            options: ['Первое в файле', 'Последнее в файле', 'То, что короче'],
            correctIndexes: [1],
            tags: ['CSS', 'Каскад'],
          },
        ],
      },
    ],
  },
  {
    key: 'css-box',
    name: 'Блоки, цвет и текст',
    lessons: [
      {
        key: 'box-model',
        name: 'Блочная модель',
        description: 'content, padding, border и margin',
        theory:
          'Каждый элемент — прямоугольник из четырёх слоёв, изнутри наружу:\n\n1. **content** — содержимое;\n2. **padding** — внутренний отступ, фон элемента виден под ним;\n3. **border** — рамка;\n4. **margin** — внешний отступ, прозрачный.\n\n### Размеры\nПо умолчанию `width` задаёт ширину только содержимого, а padding и border добавляются сверху. С `box-sizing: border-box` ширина включает padding и border — так считать проще, поэтому это правило часто задают всем элементам.\n\n### Схлопывание\nВертикальные margin соседних блоков не складываются: остаётся больший из них.',
        example: '*, *::before, *::after {\n  box-sizing: border-box;\n}\n\n.card {\n  width: 300px;\n  padding: 16px;\n  border: 2px solid #222;\n  margin-bottom: 24px;\n}',
        workshop:
          '### Попробуй\nВыдели `.card` в инструментах разработчика: на схеме блочной модели видно каждый слой. Переключи `box-sizing` и сравни итоговую ширину.\n\n### Вопрос для себя\nКакой ширины будет карточка с `width: 300px`, `padding: 16px` и рамкой 2px без `border-box`? Ответ: 336px.',
        exercises: [
          {
            type: 'SINGLE_CHOICE',
            question: 'Какой слой блочной модели прозрачен и отделяет элемент от соседей?',
            options: ['padding', 'border', 'margin'],
            correctIndexes: [2],
            tags: ['CSS', 'Блочная модель'],
          },
          {
            type: 'TEXT_INPUT',
            question: 'Какое значение box-sizing включает padding и border в ширину элемента?',
            acceptedAnswers: ['border-box'],
            tags: ['CSS', 'Блочная модель'],
          },
          {
            type: 'SINGLE_CHOICE',
            question: 'У блока margin-bottom: 20px, у следующего margin-top: 30px. Какое расстояние между ними?',
            options: ['50px', '30px', '20px'],
            correctIndexes: [1],
            tags: ['CSS', 'Блочная модель'],
          },
        ],
      },
      {
        key: 'colors-units',
        name: 'Цвет и единицы',
        description: 'hex, rgb, px, rem и проценты',
        theory:
          '### Цвет\n- Ключевые слова: `navy`, `white`.\n- **hex**: `#aa4900` — по два знака на красный, зелёный и синий.\n- **rgb**: `rgb(170 73 0)`; с прозрачностью — `rgb(170 73 0 / 50%)`.\n\nТекст должен быть контрастным к фону: для обычного текста нужно соотношение не меньше 4.5:1.\n\n### Единицы длины\n- `px` — пиксели CSS, фиксированный размер.\n- `rem` — доля размера шрифта корневого элемента. Если пользователь увеличит шрифт в браузере, размеры в rem вырастут вместе с ним.\n- `em` — доля размера шрифта текущего элемента.\n- `%` — доля от родителя.\n- `vw`, `vh` — доля ширины и высоты окна.',
        example: 'html { font-size: 100%; }  /* обычно 16px */\n\n.title {\n  font-size: 2rem;          /* 32px */\n  color: #aa4900;\n  background: rgb(251 244 228);\n}\n\n.hero { min-height: 60vh; }',
        workshop:
          '### Попробуй\nЗадай заголовку размер в `rem`, затем увеличь шрифт в настройках браузера. Сравни с заголовком в `px`.\n\n### Проверь контраст\nВ инструментах разработчика у цвета текста есть индикатор контраста — он покажет, хватает ли его.',
        exercises: [
          {
            type: 'SINGLE_CHOICE',
            question: 'Чему равно 1.5rem при корневом шрифте 16px?',
            options: ['15px', '24px', '1.5px'],
            correctIndexes: [1],
            tags: ['CSS', 'Единицы'],
          },
          {
            type: 'TEXT_INPUT',
            question: 'Какая единица означает 1% ширины окна браузера?',
            acceptedAnswers: ['vw', '1vw'],
            tags: ['CSS', 'Единицы'],
          },
          {
            type: 'MULTIPLE_CHOICE',
            question: 'Какие записи задают цвет?',
            options: ['#aa4900', 'rgb(170 73 0)', '16px', 'navy'],
            correctIndexes: [0, 1, 3],
            tags: ['CSS', 'Цвет'],
          },
        ],
      },
      {
        key: 'typography',
        name: 'Текст и шрифты',
        description: 'font-family, line-height и длина строки',
        theory:
          'Читаемость текста зависит от нескольких свойств.\n\n- `font-family` — список шрифтов через запятую, последним идёт общий тип: `Georgia, serif`. Если первого шрифта нет, браузер возьмёт следующий.\n- `font-size` — размер. Основной текст обычно 16–18px.\n- `line-height` — межстрочный интервал. Для основного текста удобно 1.5–1.7, без единиц измерения.\n- `font-weight` — насыщенность: `400` обычный, `700` жирный.\n- `max-width: 65ch` — ограничивает длину строки примерно 65 символами, чтобы глаз не терял строку.',
        example: 'body {\n  font-family: "Segoe UI", system-ui, sans-serif;\n  font-size: 17px;\n  line-height: 1.6;\n}\n\narticle p {\n  max-width: 65ch;\n}',
        workshop:
          '### Попробуй\nВозьми длинную статью без стилей и добавь только `line-height` и `max-width`. Сравни, насколько легче читать.\n\n### Важно\nНе выключай увеличение текста и не задавай слишком мелкий шрифт: многие читают с увеличенным масштабом.',
        exercises: [
          {
            type: 'SINGLE_CHOICE',
            question: 'Зачем в конце font-family пишут общий тип вроде sans-serif?',
            options: ['Чтобы шрифт загрузился быстрее', 'Как запасной вариант, если других шрифтов нет', 'Чтобы текст стал жирным'],
            correctIndexes: [1],
            tags: ['CSS', 'Типографика'],
          },
          {
            type: 'TEXT_INPUT',
            question: 'Какое свойство задаёт межстрочный интервал?',
            acceptedAnswers: ['line-height'],
            tags: ['CSS', 'Типографика'],
          },
          {
            type: 'SINGLE_CHOICE',
            question: 'Какое значение font-weight соответствует жирному начертанию?',
            options: ['400', '700', '100'],
            correctIndexes: [1],
            tags: ['CSS', 'Типографика'],
          },
        ],
      },
    ],
  },
  {
    key: 'css-layout',
    name: 'Раскладка',
    lessons: [
      {
        key: 'flexbox',
        name: 'Flexbox',
        description: 'Раскладка в одну линию: строка или колонка',
        theory:
          '`display: flex` превращает элемент во flex-контейнер, а его прямых детей — во flex-элементы, которые выстраиваются в линию.\n\n- `flex-direction: row | column` — направление главной оси.\n- `justify-content` — выравнивание **вдоль** главной оси: `flex-start`, `center`, `space-between`.\n- `align-items` — выравнивание **поперёк** главной оси.\n- `gap` — расстояние между элементами.\n- `flex-wrap: wrap` — разрешает перенос на новую строку.\n- `flex: 1` у элемента — забрать свободное место.\n\nFlexbox хорош для меню, панелей с кнопками, карточек в ряд.',
        example: '.toolbar {\n  display: flex;\n  justify-content: space-between;\n  align-items: center;\n  gap: 12px;\n}\n\n.toolbar .search {\n  flex: 1;\n}',
        workshop:
          '### Попробуй\nСделай шапку: логотип слева, меню справа. Хватит `display: flex` и `justify-content: space-between`.\n\n### Подсказка\nВ инструментах разработчика рядом с flex-контейнером есть значок `flex` — он подсвечивает оси и промежутки.',
        exercises: [
          {
            type: 'SINGLE_CHOICE',
            question: 'Какое свойство выравнивает flex-элементы вдоль главной оси?',
            options: ['align-items', 'justify-content', 'flex-wrap'],
            correctIndexes: [1],
            tags: ['CSS', 'Flexbox'],
          },
          {
            type: 'TEXT_INPUT',
            question: 'Какое свойство задаёт расстояние между flex-элементами без margin?',
            acceptedAnswers: ['gap'],
            tags: ['CSS', 'Flexbox'],
          },
          {
            type: 'SINGLE_CHOICE',
            question: 'Как выстроить flex-элементы в колонку?',
            options: ['flex-direction: column', 'display: column', 'align-items: column'],
            correctIndexes: [0],
            tags: ['CSS', 'Flexbox'],
          },
        ],
      },
      {
        key: 'grid',
        name: 'Grid',
        description: 'Двумерная сетка из строк и колонок',
        theory:
          '`display: grid` задаёт сетку сразу по двум осям.\n\n- `grid-template-columns: 1fr 2fr` — две колонки, вторая вдвое шире. `fr` — доля свободного места.\n- `repeat(3, 1fr)` — три равные колонки.\n- `repeat(auto-fill, minmax(240px, 1fr))` — столько колонок, сколько поместится, но не уже 240px. Так делают адаптивные сетки карточек без медиазапросов.\n- `gap` — промежутки между ячейками.\n- `grid-column: 1 / -1` — растянуть элемент на всю ширину сетки.\n\nFlexbox — для линии, Grid — для сетки.',
        example: '.cards {\n  display: grid;\n  grid-template-columns: repeat(auto-fill, minmax(240px, 1fr));\n  gap: 20px;\n}\n\n.cards .wide {\n  grid-column: 1 / -1;\n}',
        workshop:
          '### Попробуй\nСделай галерею из 9 карточек с `auto-fill` и `minmax`. Меняй ширину окна: колонки перестраиваются сами.\n\n### Проверь\nВключи отображение сетки в инструментах разработчика — будут видны линии и номера колонок.',
        exercises: [
          {
            type: 'TEXT_INPUT',
            question: 'Какая единица в Grid означает долю свободного места?',
            acceptedAnswers: ['fr', '1fr'],
            tags: ['CSS', 'Grid'],
          },
          {
            type: 'SINGLE_CHOICE',
            question: 'Что делает grid-template-columns: repeat(3, 1fr)?',
            options: ['Три строки одинаковой высоты', 'Три колонки одинаковой ширины', 'Повторяет элемент три раза'],
            correctIndexes: [1],
            tags: ['CSS', 'Grid'],
          },
          {
            type: 'SINGLE_CHOICE',
            question: 'Как растянуть элемент сетки на все колонки?',
            options: ['grid-column: 1 / -1', 'width: all', 'grid-row: span all'],
            correctIndexes: [0],
            tags: ['CSS', 'Grid'],
          },
        ],
      },
      {
        key: 'responsive',
        name: 'Адаптивная вёрстка',
        description: 'Медиазапросы и подход mobile first',
        theory:
          'Сайт открывают и на телефоне, и на широком мониторе. Адаптивная вёрстка подстраивает раскладку под ширину экрана.\n\n### Viewport\nБез `<meta name="viewport" content="width=device-width, initial-scale=1">` телефон покажет страницу уменьшенной копией десктопа.\n\n### Медиазапросы\n`@media (min-width: 768px) { ... }` — правила внутри применяются, только если окно не уже 768px.\n\n### Mobile first\nСначала пишут стили для узкого экрана, затем расширяют их через `min-width`. Так базовые стили проще, а телефоны не загружают лишнего.\n\nПроверяй страницу на ширине 375px: не должно быть горизонтальной прокрутки.',
        example: '.layout {\n  display: grid;\n  gap: 16px;\n}\n\n@media (min-width: 768px) {\n  .layout {\n    grid-template-columns: 240px 1fr;\n  }\n}',
        workshop:
          '### Попробуй\nВключи режим устройства в инструментах разработчика и пройди ширины 375, 768 и 1280. Найди, где раскладка ломается, и добавь медиазапрос.\n\n### Не забудь\nТекст и кнопки на телефоне должны оставаться удобными: область нажатия не меньше 44px.',
        exercises: [
          {
            type: 'SINGLE_CHOICE',
            question: 'Когда применятся правила внутри @media (min-width: 768px)?',
            options: ['Если окно уже 768px', 'Если окно шире или равно 768px', 'Всегда'],
            correctIndexes: [1],
            tags: ['CSS', 'Адаптивность'],
          },
          {
            type: 'TEXT_INPUT',
            question: 'Как называется подход, при котором сначала пишут стили для телефона? (два слова на английском)',
            acceptedAnswers: ['mobile first', 'mobile-first'],
            tags: ['CSS', 'Адаптивность'],
          },
          {
            type: 'MULTIPLE_CHOICE',
            question: 'Что нужно для нормального отображения на телефоне?',
            options: ['meta viewport с width=device-width', 'Отсутствие горизонтальной прокрутки на 375px', 'Шрифт 10px', 'Только фиксированная ширина 1200px'],
            correctIndexes: [0, 1],
            tags: ['CSS', 'Адаптивность'],
          },
        ],
      },
    ],
  },
];
