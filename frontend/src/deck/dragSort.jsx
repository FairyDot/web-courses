import React, { useRef, useState } from 'react';
import { GripVertical } from 'lucide-react';

// Сортировка перетаскиванием за ручку. Работает и мышью, и пальцем
// (pointer events), а с клавиатуры — стрелками ↑/↓ на ручке.
//
// listRef — контейнер; строки списка помечаются атрибутом data-sort-item.
// onMove(from, to) вызывается один раз, когда элемент отпустили.
export function useDragSort(listRef, onMove) {
  const [drag, setDrag] = useState(null); // { from, to, dy }
  const start = useRef(0);
  const busy = useRef(false);

  function rows() {
    return [...(listRef.current?.children ?? [])].filter(
      (el) => el.dataset.sortItem !== undefined,
    );
  }

  // Индекс, на который встанет элемент, если отпустить его на высоте y.
  function targetIndex(from, y) {
    const list = rows();
    let before = list.length;
    for (let i = 0; i < list.length; i++) {
      const box = list[i].getBoundingClientRect();
      if (y < box.top + box.height / 2) {
        before = i;
        break;
      }
    }
    return before > from ? before - 1 : before;
  }

  async function commit(from, to) {
    if (from === to || busy.current) return;
    busy.current = true;
    try {
      await onMove(from, to);
    } finally {
      busy.current = false;
    }
  }

  function handle(index, count, label) {
    return {
      label,
      onPointerDown(e) {
        if (e.button !== 0 || busy.current) return;
        e.currentTarget.setPointerCapture(e.pointerId);
        start.current = e.clientY;
        setDrag({ from: index, to: index, dy: 0 });
      },
      onPointerMove(e) {
        if (!drag || drag.from !== index) return;
        setDrag({
          from: index,
          to: targetIndex(index, e.clientY),
          dy: e.clientY - start.current,
        });
      },
      onPointerUp() {
        if (!drag) return;
        setDrag(null);
        commit(drag.from, drag.to);
      },
      onPointerCancel() {
        setDrag(null);
      },
      onKeyDown(e) {
        if (e.key === 'ArrowUp' && index > 0) {
          e.preventDefault();
          commit(index, index - 1);
        }
        if (e.key === 'ArrowDown' && index < count - 1) {
          e.preventDefault();
          commit(index, index + 1);
        }
      },
    };
  }

  // Атрибуты строки: подсветка перетаскиваемой и места, куда она встанет.
  function item(index, className = '') {
    let cls = className;
    let style;
    if (drag?.from === index) {
      cls += ' sort-dragging';
      style = { transform: `translateY(${drag.dy}px)` };
    } else if (drag && drag.to === index) {
      cls += drag.to < drag.from ? ' sort-drop-above' : ' sort-drop-below';
    }
    return { 'data-sort-item': '', className: cls.trim() || undefined, style };
  }

  return { handle, item, dragging: drag !== null };
}

export function DragHandle({ label, ...events }) {
  return (
    <button
      type="button"
      className="drag-handle"
      aria-label={`${label}. Перетащите или нажимайте стрелки вверх и вниз`}
      title="Перетащите, чтобы изменить порядок"
      {...events}
    >
      <GripVertical size={16} />
    </button>
  );
}

// Переносит элемент с from на to, остальные сдвигаются на одно место.
// У позиций уникальный индекс в пределах родителя, поэтому сначала
// уводим элемент на свободную позицию, затем по одному сдвигаем соседей
// в освободившееся место и ставим элемент на позицию цели.
export async function moveItem(items, from, to, save) {
  if (from === to || !items[from] || !items[to]) return;
  const positions = items.map((x) => x.position);
  const free = Math.max(0, ...positions) + 1;
  await save(items[from], free);
  const step = from < to ? 1 : -1;
  for (let i = from + step; i !== to + step; i += step)
    await save(items[i], positions[i - step]);
  await save(items[from], positions[to]);
}
