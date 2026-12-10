import React from 'react';
import { Empty, State, useData } from './common.jsx';

const date = (d) => new Date(d).toLocaleDateString('ru');

export function StudioStats({ courseId }) {
  const stats = useData(`/course/${courseId}/stats`);
  return (
    <section className="studio-card">
      <header className="studio-head">
        <h2>Ученики</h2>
        <p>Кто проходит курс и где ученики ошибаются чаще всего.</p>
      </header>
      <State resource={stats}>
        {(s) => (
          <>
            <div className="stat-tiles">
              <div className="tile accent">
                <small>Учеников</small>
                <strong>{s.studentsCount}</strong>
                <span>активны за неделю — {s.activeThisWeek}</span>
              </div>
              <div className="tile">
                <small>Прошли курс</small>
                <strong>{s.completedCount}</strong>
              </div>
              <div className="tile">
                <small>Средний прогресс</small>
                <strong>{s.averagePercent}%</strong>
              </div>
              <div className="tile">
                <small>Шагов в курсе</small>
                <strong>{s.totalSteps}</strong>
              </div>
            </div>

            {s.hardestExercises.length > 0 && (
              <div className="stats-block">
                <h3>Задания с самым большим числом ошибок</h3>
                <ol className="stats-hard">
                  {s.hardestExercises.map((e) => (
                    <li key={e.id}>
                      <span>{e.title}</span>
                      <small>ошибок: {e.mistakes}</small>
                    </li>
                  ))}
                </ol>
              </div>
            )}

            <div className="stats-block">
              <h3>Список учеников</h3>
              {s.students.length ? (
                <div className="stats-table-wrap">
                  <table className="stats-table">
                    <thead>
                      <tr>
                        <th>Имя</th>
                        <th>Прогресс</th>
                        <th>Начал</th>
                        <th>Последняя активность</th>
                      </tr>
                    </thead>
                    <tbody>
                      {s.students.map((st) => (
                        <tr key={st.id}>
                          <td>{st.name}</td>
                          <td>
                            {st.completedAt ? (
                              <span className="stats-done">пройден {date(st.completedAt)}</span>
                            ) : (
                              <span className="stats-progress">
                                <span className="stats-bar" style={{ '--p': st.percent / 100 }} />
                                {st.percent}%
                              </span>
                            )}
                          </td>
                          <td>{date(st.startedAt)}</td>
                          <td>{date(st.lastActivityAt)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              ) : (
                <Empty>Курс пока никто не начал.</Empty>
              )}
            </div>
          </>
        )}
      </State>
    </section>
  );
}
