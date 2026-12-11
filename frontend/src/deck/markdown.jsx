import React from 'react';
import Markdown, { defaultUrlTransform } from 'react-markdown';

// Картинки в уроках — только свои, из frontend/public/illustrations.
// Чужие адреса ломаются, их содержимое можно подменить после проверки,
// а сервер-источник видит IP учеников. То же правило на бэке —
// imageIssue в course-readiness.ts. Загрузка своих картинок — позже.
export const isOwnImage = (src) =>
  typeof src === 'string' && src.startsWith('/illustrations/') && !src.includes('..');

function urlTransform(url, key) {
  if (key === 'src') return isOwnImage(url) ? url : null;
  return defaultUrlTransform(url);
}

function LessonImage({ src, alt, node, ...rest }) {
  if (!src)
    return (
      <span className="md-img-blocked">
        Картинка не показывается{alt ? `: ${alt}` : ''}
      </span>
    );
  return <img src={src} alt={alt ?? ''} loading="lazy" {...rest} />;
}

const components = { img: LessonImage };

export function Md({ children }) {
  return (
    <Markdown urlTransform={urlTransform} components={components}>
      {children}
    </Markdown>
  );
}
