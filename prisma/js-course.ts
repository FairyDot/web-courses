import type { ModuleContent } from './html-course.js';

export const jsModules: readonly ModuleContent[] = [
  {
    key: 'js-basics',
    name: 'Основы JavaScript',
    lessons: [
      {
        key: 'first-script',
        name: 'Первый скрипт',
        description: 'Как подключить JavaScript и где смотреть результат',
        theory:
          'JavaScript добавляет странице поведение: реакцию на клики, проверку форм, загрузку данных без перезагрузки. HTML описывает структуру, CSS — внешний вид, JavaScript — то, что происходит.\n\n### Подключение\nСкрипт подключают тегом `<script src="app.js"></script>`. Атрибут `defer` откладывает выполнение до момента, когда HTML полностью разобран, — тогда скрипт может сразу работать с элементами страницы.\n\n### Консоль\n`console.log(значение)` печатает значение во вкладке «Консоль» инструментов разработчика (F12). Там же видны ошибки: если скрипт не работает, первым делом смотри консоль.\n\n### Инструкции\nКод выполняется сверху вниз. Инструкции принято завершать точкой с запятой, комментарии пишут после `//`.',
        example: '<script src="app.js" defer></script>\n\n// app.js\nconsole.log(\'Скрипт подключён\');\n// Комментарий: браузер его не выполняет',
        workshop:
          '### Попробуй\nСоздай `app.js`, подключи его с `defer` и выведи в консоль своё имя. Открой инструменты разработчика и найди сообщение.\n\n### Частая ошибка\nЕсли в консоли `404` для `app.js`, проверь путь в `src`. Если ошибка `Uncaught SyntaxError`, в коде опечатка — консоль покажет номер строки.',
        exercises: [
          {
            type: 'SINGLE_CHOICE',
            question: 'Что делает атрибут defer у тега <script>?',
            options: ['Запрещает выполнение скрипта', 'Откладывает выполнение до разбора всего HTML', 'Загружает скрипт только на телефонах'],
            correctIndexes: [1],
            tags: ['JavaScript', 'Подключение'],
          },
          {
            type: 'TEXT_INPUT',
            question: 'Какой метод выводит значение в консоль браузера? Напиши вместе с объектом, без скобок.',
            acceptedAnswers: ['console.log', 'console.log()'],
            tags: ['JavaScript', 'Консоль'],
          },
          {
            type: 'MULTIPLE_CHOICE',
            question: 'Где искать причину, если скрипт не работает?',
            options: ['Во вкладке «Консоль» инструментов разработчика', 'В пути атрибута src', 'В настройках шрифтов браузера', 'В заголовке вкладки'],
            correctIndexes: [0, 1],
            tags: ['JavaScript', 'Отладка'],
          },
        ],
      },
      {
        key: 'variables',
        name: 'Переменные и типы',
        description: 'let, const и основные типы данных',
        theory:
          'Переменная — имя для значения.\n\n- `const` — значение нельзя переприсвоить. Используй по умолчанию.\n- `let` — значение можно поменять позже.\n- `var` — устаревший способ, в новом коде не нужен.\n\n### Типы\n- **string** — строка: `\'привет\'`, `` `шаблон ${имя}` ``.\n- **number** — число: `42`, `3.14`.\n- **boolean** — `true` или `false`.\n- **null** — «значения нет» намеренно, **undefined** — значение не задано.\n- **object** и **array** — составные значения, о них позже.\n\nОператор `typeof` возвращает тип значения строкой: `typeof 42` даёт `\'number\'`.',
        example: 'const name = \'Аня\';\nlet score = 0;\nscore = score + 10;\n\nconsole.log(`Игрок ${name}: ${score} очков`);\nconsole.log(typeof score); // \'number\'',
        workshop:
          '### Попробуй\nОбъяви `const` с годом рождения и вычисли возраст. Затем попробуй переприсвоить `const` — в консоли появится ошибка `TypeError`.\n\n### Шаблонные строки\nОбратные кавычки позволяют вставлять значения через `${...}`. Это удобнее, чем склеивать строки плюсом.',
        exercises: [
          {
            type: 'SINGLE_CHOICE',
            question: 'Как объявить переменную, значение которой не будет переприсваиваться?',
            options: ['let', 'const', 'var'],
            correctIndexes: [1],
            tags: ['JavaScript', 'Переменные'],
          },
          {
            type: 'TEXT_INPUT',
            question: 'Какой оператор возвращает тип значения строкой?',
            acceptedAnswers: ['typeof'],
            tags: ['JavaScript', 'Типы'],
          },
          {
            type: 'MULTIPLE_CHOICE',
            question: 'Какие значения относятся к типу boolean?',
            options: ['true', '"true"', 'false', '0'],
            correctIndexes: [0, 2],
            tags: ['JavaScript', 'Типы'],
          },
        ],
      },
      {
        key: 'conditions',
        name: 'Сравнения и условия',
        description: 'if, else и строгое равенство',
        theory:
          '### Сравнение\n- `===` — строгое равенство: совпадают и значение, и тип. `5 === \'5\'` — `false`.\n- `==` — нестрогое: приводит типы, `5 == \'5\'` — `true`. Из-за неожиданных приведений используй `===`.\n- `!==`, `>`, `<`, `>=`, `<=` — остальные сравнения.\n\n### Логические операторы\n`&&` — «и», `||` — «или», `!` — «не».\n\n### Условие\n```\nif (условие) {\n  // если истина\n} else if (другое) {\n  // если истинно другое\n} else {\n  // иначе\n}\n```\nЗначения `0`, `\'\'`, `null`, `undefined`, `NaN` в условии считаются ложными, остальные — истинными.',
        example: 'const age = 17;\n\nif (age >= 18) {\n  console.log(\'Доступ открыт\');\n} else if (age >= 14) {\n  console.log(\'Нужно согласие родителей\');\n} else {\n  console.log(\'Доступ закрыт\');\n}',
        workshop:
          '### Попробуй\nНапиши условие, которое по числу баллов выводит оценку: 90 и выше — «отлично», 70 и выше — «хорошо», иначе — «попробуй ещё».\n\n### Проверь себя\nВыведи в консоль `5 == \'5\'` и `5 === \'5\'`. Разница — главная причина использовать строгое сравнение.',
        exercises: [
          {
            type: 'SINGLE_CHOICE',
            question: 'Чему равно выражение 5 === \'5\'?',
            options: ['true', 'false', 'Ошибка'],
            correctIndexes: [1],
            tags: ['JavaScript', 'Сравнение'],
          },
          {
            type: 'TEXT_INPUT',
            question: 'Какой оператор означает логическое «и»?',
            acceptedAnswers: ['&&'],
            tags: ['JavaScript', 'Логика'],
          },
          {
            type: 'MULTIPLE_CHOICE',
            question: 'Какие значения считаются ложными в условии if?',
            options: ['0', '\'\' (пустая строка)', '\'0\'', 'null'],
            correctIndexes: [0, 1, 3],
            tags: ['JavaScript', 'Условия'],
          },
        ],
      },
    ],
  },
  {
    key: 'js-data',
    name: 'Функции и данные',
    lessons: [
      {
        key: 'functions',
        name: 'Функции',
        description: 'Объявление, параметры и return',
        theory:
          'Функция — именованный кусок кода, который можно вызывать много раз.\n\n```\nfunction greet(name) {\n  return `Привет, ${name}!`;\n}\ngreet(\'Аня\'); // \'Привет, Аня!\'\n```\n\n- `name` — **параметр**, `\'Аня\'` — **аргумент**.\n- `return` возвращает результат и завершает функцию. Без `return` функция вернёт `undefined`.\n\n### Стрелочные функции\nКороткая запись: `const double = (n) => n * 2;`. Если тело — одно выражение, `return` не пишут.\n\nХорошая функция делает одно дело и называется глаголом: `calcTotal`, `showError`.',
        example: 'function calcTotal(price, count) {\n  return price * count;\n}\n\nconst double = (n) => n * 2;\n\nconsole.log(calcTotal(250, 3)); // 750\nconsole.log(double(21));        // 42',
        workshop:
          '### Попробуй\nНапиши функцию `isAdult(age)`, которая возвращает `true` или `false`. Вызови её с разными числами.\n\n### Частая ошибка\nЗабытый `return`: функция что-то считает, но вызов даёт `undefined`.',
        exercises: [
          {
            type: 'TEXT_INPUT',
            question: 'Какое ключевое слово возвращает результат из функции?',
            acceptedAnswers: ['return'],
            tags: ['JavaScript', 'Функции'],
          },
          {
            type: 'SINGLE_CHOICE',
            question: 'Что вернёт функция без return?',
            options: ['null', '0', 'undefined'],
            correctIndexes: [2],
            tags: ['JavaScript', 'Функции'],
          },
          {
            type: 'SINGLE_CHOICE',
            question: 'Чему равно double(5), если const double = (n) => n * 2?',
            options: ['5', '10', '25'],
            correctIndexes: [1],
            tags: ['JavaScript', 'Функции'],
          },
        ],
      },
      {
        key: 'arrays',
        name: 'Массивы',
        description: 'Списки значений и методы map, filter',
        theory:
          'Массив — упорядоченный список: `const tags = [\'html\', \'css\', \'js\'];`.\n\n- Индексы начинаются с **нуля**: `tags[0]` — `\'html\'`.\n- `tags.length` — количество элементов.\n- `push(x)` добавляет в конец, `pop()` убирает последний.\n- `includes(x)` — есть ли элемент.\n\n### Перебор\n- `for (const tag of tags) { ... }` — пройти по всем элементам.\n- `map(fn)` — новый массив из результатов функции.\n- `filter(fn)` — новый массив только из элементов, для которых функция вернула `true`.\n\n`map` и `filter` не меняют исходный массив.',
        example: 'const prices = [120, 450, 80, 990];\n\nconst withTax = prices.map((p) => p * 1.2);\nconst cheap = prices.filter((p) => p < 200);\n\nconsole.log(prices.length); // 4\nconsole.log(cheap);         // [120, 80]',
        workshop:
          '### Попробуй\nСоздай массив оценок, найди только пятёрки через `filter` и посчитай их количество через `length`.\n\n### Проверь себя\nЧто выведет `prices[4]` для массива из четырёх элементов? `undefined` — такого индекса нет.',
        exercises: [
          {
            type: 'SINGLE_CHOICE',
            question: 'Какой индекс у первого элемента массива?',
            options: ['0', '1', '-1'],
            correctIndexes: [0],
            tags: ['JavaScript', 'Массивы'],
          },
          {
            type: 'TEXT_INPUT',
            question: 'Какой метод массива оставляет только элементы, подходящие под условие?',
            acceptedAnswers: ['filter', 'filter()'],
            tags: ['JavaScript', 'Массивы'],
          },
          {
            type: 'TEXT_INPUT',
            question: 'Какое свойство возвращает количество элементов массива?',
            acceptedAnswers: ['length', '.length'],
            tags: ['JavaScript', 'Массивы'],
          },
        ],
      },
      {
        key: 'objects',
        name: 'Объекты',
        description: 'Свойства, точечная запись и JSON',
        theory:
          'Объект хранит значения под именами — **свойствами**:\n\n```\nconst user = { name: \'Аня\', age: 20, isAdmin: false };\n```\n\n- Чтение: `user.name` или `user[\'name\']`.\n- Запись: `user.age = 21;` — даже у `const`-объекта свойства можно менять, нельзя переприсвоить саму переменную.\n- `Object.keys(user)` — массив имён свойств.\n\n### Массив объектов\nТак обычно выглядят данные с сервера: `[{ id: 1, title: \'HTML\' }, { id: 2, title: \'CSS\' }]`.\n\n### JSON\nТекстовый формат обмена данными. `JSON.stringify(obj)` превращает объект в строку, `JSON.parse(str)` — строку обратно в объект.',
        example: 'const course = { title: \'CSS\', lessons: 9 };\ncourse.lessons += 1;\n\nconst text = JSON.stringify(course);\nconsole.log(text);                   // {"title":"CSS","lessons":10}\nconsole.log(JSON.parse(text).title); // CSS',
        workshop:
          '### Попробуй\nОпиши себя объектом: имя, город, любимые языки (массив). Выведи в консоль второй язык.\n\n### Подсказка\n`console.table(массивОбъектов)` показывает данные таблицей — удобно для отладки.',
        exercises: [
          {
            type: 'SINGLE_CHOICE',
            question: 'Как прочитать свойство name у объекта user?',
            options: ['user->name', 'user.name', 'user(name)'],
            correctIndexes: [1],
            tags: ['JavaScript', 'Объекты'],
          },
          {
            type: 'TEXT_INPUT',
            question: 'Какой метод превращает строку JSON обратно в объект? Напиши вместе с JSON, без скобок.',
            acceptedAnswers: ['JSON.parse', 'JSON.parse()'],
            tags: ['JavaScript', 'JSON'],
          },
          {
            type: 'SINGLE_CHOICE',
            question: 'const user = { age: 20 }; Что произойдёт при user.age = 21?',
            options: ['Ошибка, потому что const', 'Свойство изменится на 21', 'Создастся новая переменная'],
            correctIndexes: [1],
            tags: ['JavaScript', 'Объекты'],
          },
        ],
      },
    ],
  },
  {
    key: 'js-browser',
    name: 'JavaScript в браузере',
    lessons: [
      {
        key: 'dom',
        name: 'DOM: поиск и изменение элементов',
        description: 'querySelector, textContent и classList',
        theory:
          'Браузер превращает HTML в дерево объектов — **DOM**. Через него JavaScript читает и меняет страницу.\n\n### Поиск\n- `document.querySelector(\'.card\')` — первый элемент по CSS-селектору.\n- `document.querySelectorAll(\'li\')` — все подходящие элементы.\n\n### Изменение\n- `el.textContent = \'Новый текст\'` — заменить текст. Безопасно: HTML-теги покажутся как текст.\n- `el.classList.add(\'active\')`, `remove`, `toggle` — управлять классами, а оформление оставить в CSS.\n- `el.setAttribute(\'aria-expanded\', \'true\')` — атрибуты.\n\n### Создание\n`document.createElement(\'li\')` создаёт элемент, `list.append(li)` добавляет его на страницу.',
        example: '<ul class="list"></ul>\n\nconst list = document.querySelector(\'.list\');\nconst item = document.createElement(\'li\');\nitem.textContent = \'Выучить DOM\';\nitem.classList.add(\'done\');\nlist.append(item);',
        workshop:
          '### Попробуй\nНайди заголовок страницы через `querySelector` и замени его текст. Затем добавь ему класс и задай этому классу цвет в CSS.\n\n### Почему textContent, а не innerHTML\n`innerHTML` разбирает строку как HTML. Если в строке окажется текст от пользователя, это дыра для вредоносного кода. Для текста используй `textContent`.',
        exercises: [
          {
            type: 'TEXT_INPUT',
            question: 'Какой метод document находит первый элемент по CSS-селектору?',
            acceptedAnswers: ['querySelector', 'document.querySelector', 'querySelector()'],
            tags: ['JavaScript', 'DOM'],
          },
          {
            type: 'SINGLE_CHOICE',
            question: 'Как безопасно заменить текст элемента?',
            options: ['el.textContent = текст', 'el.innerHTML = текст', 'el.style = текст'],
            correctIndexes: [0],
            tags: ['JavaScript', 'DOM'],
          },
          {
            type: 'SINGLE_CHOICE',
            question: 'Что делает el.classList.toggle(\'open\')?',
            options: ['Всегда добавляет класс', 'Добавляет класс, если его нет, и убирает, если есть', 'Удаляет все классы'],
            correctIndexes: [1],
            tags: ['JavaScript', 'DOM'],
          },
        ],
      },
      {
        key: 'events',
        name: 'События',
        description: 'addEventListener, клики и ввод',
        theory:
          'Событие — сигнал о том, что что-то произошло: клик, ввод текста, отправка формы.\n\n```\nbutton.addEventListener(\'click\', (event) => {\n  console.log(\'Нажали\', event.target);\n});\n```\n\n- Первый аргумент — тип события: `click`, `input`, `submit`, `keydown`.\n- Второй — функция-обработчик. Она получает объект события.\n- `event.target` — элемент, на котором произошло событие.\n- `event.preventDefault()` отменяет действие браузера по умолчанию, например перезагрузку страницы при отправке формы.\n\nВешай обработчики на `<button>`, а не на `<div>`: кнопка доступна с клавиатуры и понятна скринридеру.',
        example: '<button class="like">Нравится: 0</button>\n\nconst button = document.querySelector(\'.like\');\nlet likes = 0;\nbutton.addEventListener(\'click\', () => {\n  likes += 1;\n  button.textContent = `Нравится: ${likes}`;\n});',
        workshop:
          '### Попробуй\nСделай поле ввода и абзац под ним. По событию `input` показывай в абзаце количество введённых символов.\n\n### Проверь доступность\nНажми Tab, дойди до кнопки и нажми Enter или пробел — у настоящего `<button>` клик сработает и с клавиатуры.',
        exercises: [
          {
            type: 'TEXT_INPUT',
            question: 'Какой метод подписывает элемент на событие?',
            acceptedAnswers: ['addEventListener', 'addEventListener()'],
            tags: ['JavaScript', 'События'],
          },
          {
            type: 'SINGLE_CHOICE',
            question: 'Как отменить перезагрузку страницы при отправке формы?',
            options: ['event.stop()', 'event.preventDefault()', 'return true'],
            correctIndexes: [1],
            tags: ['JavaScript', 'События'],
          },
          {
            type: 'MULTIPLE_CHOICE',
            question: 'Какие из этих строк — типы событий?',
            options: ['click', 'input', 'submit', 'color'],
            correctIndexes: [0, 1, 2],
            tags: ['JavaScript', 'События'],
          },
        ],
      },
      {
        key: 'fetch',
        name: 'Запросы к серверу',
        description: 'fetch, async/await и обработка ошибок',
        theory:
          '`fetch(адрес)` отправляет HTTP-запрос и возвращает **промис** — обещание результата, который придёт позже.\n\n```\nasync function loadCourses() {\n  const response = await fetch(\'/api/catalog\');\n  if (!response.ok) throw new Error(\'Сервер ответил \' + response.status);\n  return response.json();\n}\n```\n\n- `async` перед функцией разрешает внутри неё `await`.\n- `await` ждёт результат промиса, не блокируя страницу.\n- `response.ok` — `true` для статусов 200–299. fetch не считает ошибкой ответ 404 или 500 — проверяй сам.\n- `response.json()` разбирает тело ответа как JSON.\n\nОборачивай запрос в `try { ... } catch (error) { ... }` и показывай пользователю понятное сообщение, а не пустой экран.',
        example: 'async function showCatalog() {\n  try {\n    const response = await fetch(\'/api/catalog\');\n    if (!response.ok) throw new Error(`Ошибка ${response.status}`);\n    const courses = await response.json();\n    console.log(courses.map((c) => c.name));\n  } catch (error) {\n    console.log(\'Не удалось загрузить курсы:\', error.message);\n  }\n}\nshowCatalog();',
        workshop:
          '### Попробуй\nОткрой вкладку «Сеть» в инструментах разработчика и вызови `showCatalog()` в консоли этого сайта. Найди запрос `/api/catalog` и посмотри ответ.\n\n### Подумай о состояниях\nУ любого запроса есть три состояния: загрузка, успех и ошибка. Покажи каждое: «Загружаем…», данные и сообщение с кнопкой «Повторить».',
        exercises: [
          {
            type: 'SINGLE_CHOICE',
            question: 'Что возвращает fetch?',
            options: ['Сразу готовые данные', 'Промис с ответом сервера', 'Строку HTML'],
            correctIndexes: [1],
            tags: ['JavaScript', 'Сеть'],
          },
          {
            type: 'TEXT_INPUT',
            question: 'Какое ключевое слово ждёт результат промиса внутри async-функции?',
            acceptedAnswers: ['await'],
            tags: ['JavaScript', 'Асинхронность'],
          },
          {
            type: 'SINGLE_CHOICE',
            question: 'Сервер ответил 404. Что будет с response.ok?',
            options: ['true', 'false', 'fetch выбросит ошибку сам'],
            correctIndexes: [1],
            tags: ['JavaScript', 'Сеть'],
          },
        ],
      },
    ],
  },
];
