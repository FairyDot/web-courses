type Choice = {
  type: 'SINGLE_CHOICE' | 'MULTIPLE_CHOICE';
  question: string;
  options: readonly string[];
  correctIndexes: readonly number[];
};

type TextAnswer = {
  type: 'TEXT_INPUT';
  question: string;
  acceptedAnswers: readonly string[];
};

type ExerciseContent = Choice | TextAnswer;

type ModuleContent = {
  key: string;
  name: string;
  lessons: readonly {
    key: string;
    name: string;
    description: string;
    theory: string;
    example: string;
    exercises: readonly [ExerciseContent, ExerciseContent];
  }[];
};

function single(
  question: string,
  options: readonly string[],
  correctIndex: number,
): Choice {
  return {
    type: 'SINGLE_CHOICE',
    question,
    options,
    correctIndexes: [correctIndex],
  };
}

function multiple(
  question: string,
  options: readonly string[],
  ...correctIndexes: number[]
): Choice {
  return { type: 'MULTIPLE_CHOICE', question, options, correctIndexes };
}

function text(question: string, ...acceptedAnswers: string[]): TextAnswer {
  return { type: 'TEXT_INPUT', question, acceptedAnswers };
}

export const htmlModules: readonly ModuleContent[] = [
  {
    key: 'basics',
    name: 'Основы HTML',
    lessons: [
      {
        key: 'first-tags',
        name: 'Знакомство с HTML',
        description: 'Заголовки, абзацы и HTML-элементы',
        theory:
          'HTML описывает структуру страницы. Тег `<h1>` обозначает заголовок первого уровня, а `<p>` — абзац. Многие элементы состоят из открывающего тега, содержимого и закрывающего тега.',
        example: '<h1>Мой первый сайт</h1>\n<p>Я изучаю HTML.</p>',
        exercises: [
          single('Какой тег обозначает абзац?', ['<h1>', '<p>', '<img>'], 1),
          multiple(
            'Какие два тега в примере открывают элементы, у которых есть закрывающий тег?',
            ['<h1>', '<img>', '<p>', '<br>'],
            0,
            2,
          ),
        ],
      },
      {
        key: 'document',
        name: 'Каркас HTML-документа',
        description: 'Назначение doctype, html, head и body',
        theory:
          'Декларация `<!doctype html>` помогает браузеру выбрать стандартный режим отображения. В `<head>` находятся метаданные страницы, а в `<body>` — её основное содержимое. `<title>` задаёт название вкладки.',
        example:
          '<!doctype html>\n<html lang="ru">\n  <head>\n    <meta charset="utf-8">\n    <title>Мой сайт</title>\n  </head>\n  <body>\n    <p>Привет!</p>\n  </body>\n</html>',
        exercises: [
          text(
            'Впиши имя элемента, который содержит основное содержимое страницы.',
            'body',
            '<body>',
          ),
          single(
            'Где указывают название вкладки?',
            ['В <h1>', 'В <body>', 'В <title>'],
            2,
          ),
        ],
      },
      {
        key: 'headings',
        name: 'Заголовки и уровни вложенности',
        description: 'Как построить понятное оглавление страницы',
        theory:
          'Уровень заголовка отражает место раздела в структуре документа. На простой странице удобно начать с `<h1>`, использовать `<h2>` для основных разделов и `<h3>` для их подразделов.',
        example:
          '<h1>Путеводитель</h1>\n<h2>Города</h2>\n<h3>Казань</h3>\n<h2>Транспорт</h2>',
        exercises: [
          multiple(
            'Какие элементы обозначают заголовки?',
            ['<p>', '<h2>', '<h4>', '<strong>'],
            1,
            2,
          ),
          text(
            'Впиши имя тега для подраздела, вложенного в раздел с заголовком h2.',
            'h3',
            '<h3>',
          ),
        ],
      },
      {
        key: 'text',
        name: 'Смысловая разметка текста',
        description: 'Важность текста, смысловое ударение и перенос строки',
        theory:
          'Элемент `<strong>` обозначает особую важность, а `<em>` — смысловое ударение. `<br>` подходит для переноса строки внутри адреса или стихотворения. Для отдельных абзацев используй `<p>`.',
        example:
          '<p><strong>Важно:</strong> отправь работу <em>сегодня</em>.</p>\n<p>Улица Ленина, 10<br>Казань</p>',
        exercises: [
          single(
            'Какой элемент обозначает особую важность текста?',
            ['<em>', '<br>', '<strong>'],
            2,
          ),
          multiple(
            'Какие элементы размечают смысл отдельных слов внутри фразы?',
            ['<strong>', '<p>', '<em>', '<br>'],
            0,
            2,
          ),
        ],
      },
      {
        key: 'lists',
        name: 'Списки и пункты',
        description: 'Нумерованные и маркированные списки',
        theory:
          'Используй `<ol>`, когда порядок элементов важен, например в инструкции. `<ul>` подходит для списка без значимого порядка. Каждый пункт обоих списков записывается внутри `<li>`.',
        example:
          '<ol>\n  <li>Открой редактор.</li>\n  <li>Создай файл index.html.</li>\n</ol>',
        exercises: [
          text('Впиши имя тега одного пункта списка.', 'li', '<li>'),
          single(
            'Какой элемент подходит для списка шагов ремонта, порядок которых важен?',
            ['<ul>', '<ol>', '<p>'],
            1,
          ),
        ],
      },
    ],
  },
  {
    key: 'structure',
    name: 'Ссылки, изображения и структура страницы',
    lessons: [
      {
        key: 'links',
        name: 'Ссылки и переходы внутри страницы',
        description: 'Адрес ссылки и навигация по фрагментам',
        theory:
          'Элемент `<a>` создаёт ссылку, а `href` задаёт её адрес. Чтобы перейти к разделу на той же странице, укажи `#` и значение `id` целевого элемента. Текст ссылки помогает понять, куда она ведёт.',
        example:
          '<a href="#contacts">Контакты</a>\n<h2 id="contacts">Контакты</h2>',
        exercises: [
          single(
            'Какой атрибут задаёт адрес ссылки?',
            ['src', 'href', 'alt'],
            1,
          ),
          multiple(
            'Какие два значения нужно согласовать для перехода к разделу faq на той же странице?',
            [
              'href="#faq" у ссылки',
              'src="faq" у ссылки',
              'id="faq" у раздела',
              'alt="#faq" у раздела',
            ],
            0,
            2,
          ),
        ],
      },
      {
        key: 'images',
        name: 'Изображения и альтернативный текст',
        description: 'Разница между src и alt',
        theory:
          'Элемент `<img>` вставляет изображение. `src` указывает файл, а `alt` описывает смысл изображения в контексте страницы. Для чисто декоративного изображения, которое ничего не сообщает, используй `alt=""`.',
        example:
          '<img src="tram.jpg" alt="Красный трамвай на городской улице">',
        exercises: [
          text(
            'Впиши имя атрибута с альтернативным текстом изображения.',
            'alt',
          ),
          single(
            'Как записать alt для чисто декоративного изображения?',
            ['alt="Фото"', 'alt=""', 'alt="decorative.png"'],
            1,
          ),
        ],
      },
      {
        key: 'landmarks',
        name: 'Смысловые области страницы',
        description: 'Шапка, навигация, основное содержимое и подвал',
        theory:
          'Смысловые элементы описывают роль содержимого. `<header>` может содержать вступление и шапку, `<nav>` группирует основные ссылки, `<main>` выделяет главное содержимое, а `<footer>` — заключительную часть страницы или раздела.',
        example:
          '<header>\n  <nav><a href="/">Главная</a></nav>\n</header>\n<main><h1>О сайте</h1></main>\n<footer>Контакты редакции</footer>',
        exercises: [
          multiple(
            'Какие элементы из списка подходят для смысловых областей страницы?',
            ['<main>', '<span>', '<nav>', '<b>'],
            0,
            2,
          ),
          text(
            'Впиши имя элемента, которым обычно размечают подвал страницы.',
            'footer',
            '<footer>',
          ),
        ],
      },
      {
        key: 'articles',
        name: 'Статьи, разделы и подписи',
        description: 'Как выбирать между article, section и figure',
        theory:
          '`<article>` подходит для самостоятельной публикации, например новости. `<section>` группирует тематический раздел, которому обычно дают заголовок. `<figure>` оборачивает иллюстрацию или другой самостоятельный материал, а `<figcaption>` задаёт подпись к нему.',
        example:
          '<article>\n  <h2>Открытие выставки</h2>\n  <figure>\n    <img src="hall.jpg" alt="Вход в выставочный зал">\n    <figcaption>Первый день выставки</figcaption>\n  </figure>\n</article>',
        exercises: [
          single(
            'Чем разметить одну самостоятельную новость?',
            ['<figure>', '<article>', '<figcaption>'],
            1,
          ),
          multiple(
            'Какие два элемента образуют иллюстрацию с подписью в примере?',
            ['<figure>', '<section>', '<figcaption>', '<nav>'],
            0,
            2,
          ),
        ],
      },
      {
        key: 'tables',
        name: 'Таблицы с данными',
        description: 'Строки, заголовочные ячейки и подписи',
        theory:
          'Таблица подходит для данных, связанных строками и столбцами. `<caption>` даёт таблице название, `<tr>` создаёт строку, `<th>` обозначает заголовочную ячейку, а `<td>` — обычную ячейку. `scope="col"` указывает, что заголовок относится к столбцу.',
        example:
          '<table>\n  <caption>Расписание</caption>\n  <tr><th scope="col">Урок</th><th scope="col">Время</th></tr>\n  <tr><td>HTML</td><td>10:00</td></tr>\n</table>',
        exercises: [
          text('Впиши имя тега заголовочной ячейки.', 'th', '<th>'),
          single(
            'Какой элемент задаёт название всей таблицы?',
            ['<tr>', '<td>', '<caption>'],
            2,
          ),
        ],
      },
    ],
  },
  {
    key: 'forms',
    name: 'Формы и доступность',
    lessons: [
      {
        key: 'labels',
        name: 'Поля формы и их подписи',
        description: 'Как связать label с input',
        theory:
          '`<label>` задаёт подпись поля. При явной связи значение `for` у подписи должно совпасть с `id` у поля. Атрибут `name` задаёт имя поля в отправляемых данных. `placeholder` показывает подсказку внутри поля и может исчезнуть при вводе.',
        example:
          '<label for="email">Электронная почта</label>\n<input id="email" name="email" type="email">',
        exercises: [
          single(
            'Какой атрибут label связывает подпись с id поля?',
            ['type', 'name', 'for'],
            2,
          ),
          multiple(
            'Какие два атрибута образуют явную пару для связи подписи и поля?',
            [
              'for у label',
              'id у input',
              'type у input',
              'placeholder у input',
            ],
            0,
            1,
          ),
        ],
      },
      {
        key: 'input-types',
        name: 'Типы полей и базовая валидация',
        description: 'Email, числа и обязательные поля',
        theory:
          '`type="email"` помогает браузеру проверить базовый формат адреса. Для числового поля `min` и `max` задают границы. `required` требует заполнения поля. Сервер всё равно должен проверять полученные данные самостоятельно.',
        example:
          '<label for="age">Возраст</label>\n<input id="age" name="age" type="number" min="18" max="100" required>',
        exercises: [
          text(
            'Впиши имя атрибута, который делает поле обязательным.',
            'required',
          ),
          single(
            'Какое значение type подходит для базовой проверки формата email?',
            ['text', 'email', 'password'],
            1,
          ),
        ],
      },
      {
        key: 'form-choices',
        name: 'Выбор в HTML-формах',
        description: 'Когда использовать radio, checkbox или select',
        theory:
          'Радиокнопки с одинаковым `name` позволяют выбрать один вариант из группы. Независимые флажки `checkbox` позволяют отметить несколько вариантов. `<select>` без `multiple` подходит для одиночного выбора из раскрывающегося списка.',
        example:
          '<fieldset>\n  <legend>Формат занятий</legend>\n  <label><input type="radio" name="format" value="online"> Онлайн</label>\n  <label><input type="radio" name="format" value="offline"> Очно</label>\n</fieldset>',
        exercises: [
          multiple(
            'Какие два элемента в описанной конфигурации подходят для одиночного выбора?',
            [
              'Радиокнопки с одним name',
              'Независимые флажки checkbox',
              'select без multiple',
              'textarea',
            ],
            0,
            2,
          ),
          text('Впиши значение type для независимого флажка.', 'checkbox'),
        ],
      },
      {
        key: 'submit',
        name: 'Отправка формы и кнопки',
        description: 'Роль action, method и type у кнопки',
        theory:
          '`action` задаёт адрес отправки формы, а `method` — HTTP-метод. `GET` переносит данные в строку запроса и подходит, например, для поиска. Для отправки данных на создание записи обычно используют `POST`. У кнопки явно укажи `type="submit"` для отправки или `type="button"` для другого действия.',
        example:
          '<form action="/search" method="get">\n  <label for="query">Поиск</label>\n  <input id="query" name="q" required>\n  <button type="submit">Найти</button>\n</form>',
        exercises: [
          single(
            'Какое значение type отправляет форму?',
            ['button', 'reset', 'submit'],
            2,
          ),
          multiple(
            'Какие два атрибута формы определяют адрес и HTTP-метод отправки?',
            ['action', 'method', 'id', 'placeholder'],
            0,
            1,
          ),
        ],
      },
      {
        key: 'accessibility',
        name: 'Итоговая проверка доступности',
        description: 'Понятные названия, подписи и навигация с клавиатуры',
        theory:
          'Открой страницу и попробуй пройти её клавишей Tab. Ссылки и кнопки должны получать видимый фокус. Подписывай поля через `<label>`, называй кнопки по действию и указывай язык документа через `lang` на `<html>`.',
        example:
          '<!doctype html>\n<html lang="ru">\n  <head>\n    <meta charset="utf-8">\n    <title>Уроки HTML</title>\n  </head>\n  <body>\n    <a href="/lessons">К списку уроков</a>\n    <button type="button">Показать подсказку</button>\n  </body>\n</html>',
        exercises: [
          text(
            'Впиши имя атрибута элемента html, задающего язык документа.',
            'lang',
          ),
          single(
            'Какой текст ссылки понятнее вне окружающего абзаца?',
            ['Здесь', 'К списку уроков', 'Подробнее'],
            1,
          ),
        ],
      },
    ],
  },
];
