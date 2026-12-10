import React, { useEffect, useState } from 'react';
import { Moon, Sun } from 'lucide-react';

// Тема хранится в атрибуте <html data-theme>. Первый раз её ставит скрипт
// в index.html (до отрисовки, чтобы не было вспышки светлой темы).
// Пока пользователь сам не выбрал тему, она следует за системной.
const KEY = 'theme';
const COLORS = { light: '#f4ece0', dark: '#1c1612' };

function applyTheme(theme) {
  document.documentElement.dataset.theme = theme;
  document
    .querySelector('meta[name="theme-color"]')
    ?.setAttribute('content', COLORS[theme]);
}

function saved() {
  try {
    return localStorage.getItem(KEY);
  } catch {
    return null;
  }
}

export function ThemeToggle() {
  const [theme, setTheme] = useState(
    () => document.documentElement.dataset.theme ?? 'light',
  );

  useEffect(() => {
    const media = matchMedia('(prefers-color-scheme: dark)');
    const onChange = (e) => {
      if (saved()) return;
      const next = e.matches ? 'dark' : 'light';
      applyTheme(next);
      setTheme(next);
    };
    media.addEventListener('change', onChange);
    return () => media.removeEventListener('change', onChange);
  }, []);

  const dark = theme === 'dark';
  function toggle() {
    const next = dark ? 'light' : 'dark';
    try {
      localStorage.setItem(KEY, next);
    } catch {
      // приватный режим: тема просто не запомнится
    }
    applyTheme(next);
    setTheme(next);
  }

  return (
    <button
      type="button"
      className="theme-toggle"
      role="switch"
      aria-checked={dark}
      aria-label="Тёмная тема"
      title={dark ? 'Включить светлую тему' : 'Включить тёмную тему'}
      onClick={toggle}
    >
      <Sun className="theme-track-icon" size={13} aria-hidden="true" />
      <Moon className="theme-track-icon" size={13} aria-hidden="true" />
      <span className="theme-knob" aria-hidden="true">
        {dark ? <Moon size={13} /> : <Sun size={13} />}
      </span>
    </button>
  );
}
