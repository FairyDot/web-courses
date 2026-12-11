import React, { useEffect, useState } from 'react';
import { createRoot } from 'react-dom/client';
import {
  Brain,
  Library,
  GraduationCap,
  LogOut,
  Menu,
  PenLine,
  X,
} from 'lucide-react';
import { SessionProvider, useSession } from './lib/session.jsx';
import { Catalog, Progress, Study } from './deck/Study.jsx';
import { Editor, NewCourse, StudioList } from './deck/Studio.jsx';
import { Empty, Form, go, link, usePath } from './deck/common.jsx';
import { Profile } from './deck/Profile.jsx';
import { Review } from './deck/Review.jsx';
import { AchievementToasts } from './deck/achievements.jsx';
import { ThemeToggle } from './deck/ThemeToggle.jsx';
import './deck/app.css';
import './deck/deck.css';
import './deck/shelf.css';
import './deck/studio.css';
import './deck/profile.css';

const BRAND = 'Codeck';

function LogoMark() {
  return (
    <svg className="logo-mark" viewBox="0 0 100 100" aria-hidden="true">
      <g strokeWidth="2.4" strokeLinejoin="round" className="logo-gap">
        <g className="logo-c1">
          <rect x="-20" y="-28" width="40" height="56" rx="6" fill="#56a198" transform="translate(33 56) rotate(-17)" />
        </g>
        <g className="logo-c2">
          <rect x="-20" y="-29" width="40" height="58" rx="6" fill="#e8765c" transform="translate(43 51) rotate(-7)" />
        </g>
        <g transform="translate(62 50) rotate(9)">
          <rect className="logo-front" x="-23" y="-31" width="46" height="62" rx="7" />
          <path
            className="logo-page"
            stroke="none"
            d="M-17.5 -10 Q-8 -9.5 -1.6 -6 L-2.2 13.5 Q-10 11.8 -18.8 12.2 Z M17.5 -10 Q8 -9.5 1.6 -6 L2.2 13.5 Q10 11.8 18.8 12.2 Z"
          />
        </g>
      </g>
    </svg>
  );
}

function Logo() {
  return (
    <a className="logo" href={link('catalog')} aria-label={BRAND + ' — на полку курсов'}>
      <LogoMark />
      <span className="wordmark" aria-hidden="true">
        co<span className="brace">{'{'}</span>deck<span className="brace">{'}'}</span>
      </span>
    </a>
  );
}
function Auth({ returnPath }) {
  const session = useSession(),
    [register, set] = useState(false);
  return (
    <div className="panel auth">
      <h1>{register ? 'Регистрация' : 'Вход'}</h1>
      <p className="muted">
        {register
          ? 'Аккаунт нужен, чтобы сохранять пройденные карты.'
          : 'Продолжи с той карты, на которой остановился.'}
      </p>
      {register && (
        <p className="demo-note">
          Демонстрационный учебный проект. Пожалуйста, не используйте реальные личные данные и
          пароли от действующих сервисов — для тестирования достаточно вымышленного e-mail
          (например, <code>user@example.com</code>).
        </p>
      )}
      <Form
        key={String(register)}
        label={register ? 'Создать аккаунт' : 'Войти'}
        onSave={async (data) => {
          if (register) {
            data.name = data.name.trim();
            if (data.name.length < 2) throw Error('Имя — от 2 до 24 символов.');
          }
          data.email = data.email.trim();
          await session.signIn(register ? 'register' : 'login', data);
          if (!returnPath) go('catalog');
        }}
      >
        {register && (
          <label>
            Имя
            <input
              name="name"
              minLength={2}
              maxLength={24}
              required
              autoComplete="name"
            />
          </label>
        )}
        <label>
          Почта
          <input type="email" name="email" autoComplete="email" maxLength={254} required />
        </label>
        <label>
          Пароль
          <input
            type="password"
            name="password"
            minLength={6}
            maxLength={128}
            required
            autoComplete={register ? 'new-password' : 'current-password'}
          />
        </label>
      </Form>
      <button className="text-btn" onClick={() => set(!register)}>
        {register ? 'Уже есть аккаунт? Войти' : 'Создать аккаунт'}
      </button>
    </div>
  );
}
function App() {
  const path = usePath(),
    page = !path[0] ? 'catalog' : path[0],
    s = useSession(),
    [menu, setMenu] = useState(false),
    [error, setError] = useState('');
  const nav = [
    ['catalog', 'Полка курсов', Library],
    ...(s.user
      ? [
          ['progress', 'Моё обучение', GraduationCap],
          ['review', 'Повторение', Brain, s.reviewDue],
        ]
      : []),
    ...(s.isAuthor ? [['studio', 'Студия', PenLine]] : []),
  ];
  useEffect(() => {
    document.title =
      ({
        catalog: 'Полка курсов',
        learn: 'Уроки',
        progress: 'Моё обучение',
        profile: 'Личный кабинет',
        review: 'Повторение',
        studio: 'Студия автора',
        login: 'Вход',
      }[page] ?? 'Страница') + ' · ' + BRAND;
    setMenu(false);
  }, [page]);
  function content() {
    if (page === 'catalog') return <Catalog />;
    if (page === 'login') return s.user ? <Progress /> : <Auth />;
    if (s.status === 'loading') return <p role="status">Загрузка профиля…</p>;
    if (!s.user) return <Auth returnPath />;
    if (page === 'learn' && path[1]) return <Study path={path} />;
    if (page === 'progress') return <Progress />;
    if (page === 'profile') return <Profile />;
    if (page === 'review') return <Review />;
    if (page === 'studio' && s.isAuthor)
      return !path[1] ? (
        <StudioList />
      ) : path[1] === 'all' && s.isAdmin ? (
        <StudioList all />
      ) : path[1] === 'new' ? (
        <NewCourse />
      ) : (
        <Editor path={path} />
      );
    return (
      <Empty>
        Страница недоступна. <a href={link('catalog')}>К полке курсов</a>
      </Empty>
    );
  }
  return (
    <>
      <a
        href="#main"
        className="skip"
        onClick={(e) => {
          e.preventDefault();
          document.getElementById('main').focus();
        }}
      >
        К содержимому
      </a>
      <header>
        <div className="top">
          <Logo />
          <nav className={menu ? 'open' : ''} aria-label="Основное меню">
            {nav.map(([key, label, Icon, badge]) => (
              <a
                aria-current={
                  page === key || (page === 'learn' && key === 'catalog')
                    ? 'page'
                    : undefined
                }
                href={link(key)}
                onClick={() => setMenu(false)}
                key={key}
              >
                <Icon size={16} />
                {label}
                {badge > 0 && (
                  <span className="nav-badge" aria-label={`к повторению: ${badge}`}>
                    {badge}
                  </span>
                )}
              </a>
            ))}
            {/* На узком экране переключатель темы живёт в меню, а не в шапке */}
            <div className="menu-theme">
              <span aria-hidden="true">Тёмная тема</span>
              <ThemeToggle />
            </div>
          </nav>
          <div className="profile">
            <ThemeToggle />
            {s.user ? (
              <>
                <a
                  className="me-link"
                  href={link('profile')}
                  aria-current={page === 'profile' ? 'page' : undefined}
                  title="Личный кабинет"
                >
                  <span className="avatar">{(s.user.name ?? 'А')[0]}</span>
                  <span className="username">{s.user.name}</span>
                </a>
                <button
                  aria-label="Выйти"
                  onClick={async () => {
                    try {
                      await s.signOut();
                      go('catalog');
                    } catch (e) {
                      setError(e.message);
                    }
                  }}
                >
                  <LogOut size={15} />
                </button>
              </>
            ) : (
              <a className="outline" href={link('login')}>
                Войти
              </a>
            )}
            <button
              className="menu-toggle"
              aria-label="Меню"
              aria-expanded={menu}
              onClick={() => setMenu(!menu)}
            >
              {menu ? <X /> : <Menu />}
            </button>
          </div>
        </div>
      </header>
      <main id="main" tabIndex="-1">
        {(error || s.status === 'offline') && (
          <div className="notice" role="status">
            {error || 'Сервер обучения не отвечает — прогресс не загрузился.'}
            <button
              onClick={() => {
                setError('');
                s.restore();
              }}
            >
              Повторить подключение
            </button>
          </div>
        )}
        <div key={page + ':' + (path[1] ?? '') + ':' + (s.user?.id ?? 'guest')}>
          {content()}
        </div>
      </main>
      <AchievementToasts />
      <footer>
        <span>{BRAND}</span>
      </footer>
    </>
  );
}
createRoot(document.getElementById('root')).render(
  <SessionProvider>
    <App />
  </SessionProvider>,
);
