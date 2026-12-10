import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { refreshSession, signIn as apiSignIn, signOut as apiSignOut } from '../api/client.js';
import { Api } from '../api/endpoints.js';

const SessionContext = createContext(null);

export function SessionProvider({ children }) {
  const [status, setStatus] = useState('loading');
  const [user, setUser] = useState(null);
  const [courses, setCourses] = useState(null);
  const [error, setError] = useState('');
  const [reviewDue, setReviewDue] = useState(0);

  const loadReview = useCallback(async () => {
    try { setReviewDue((await Api.reviewStats()).due ?? 0); } catch { setReviewDue(0); }
  }, []);

  const loadPersonal = useCallback(async () => {
    const [profile, progress] = await Promise.all([Api.me(), Api.progress()]);
    setUser(profile);
    setCourses(progress);
    setStatus('ready');
    setError('');
    loadReview();
  }, [loadReview]);

  const restore = useCallback(() => {
    setStatus('loading');
    refreshSession().then(loadPersonal).catch((e) => {
      setUser(null);
      setCourses(null);
      if (e.status === 401) { setStatus('guest'); setError(''); }
      else { setStatus('offline'); setError(e.message); }
    });
  }, [loadPersonal]);

  useEffect(restore, [restore]);

  const value = useMemo(() => ({
    status, user, courses, error, restore, reviewDue,
    reloadReview: loadReview,
    async reloadUser() { setUser(await Api.me()); },
    isAuthor: user?.role === 'AUTHOR' || user?.role === 'ADMIN',
    isAdmin: user?.role === 'ADMIN',
    canEdit: (course) => Boolean(user && course && ['DRAFT', 'CHANGES_REQUESTED'].includes(course.status) && (user.role === 'ADMIN' || (user.role === 'AUTHOR' && course.authorId === user.id))),
    async signIn(mode, body) { await apiSignIn(mode, body); await loadPersonal(); },
    async signOut() { await apiSignOut(); setUser(null); setCourses(null); setReviewDue(0); setStatus('guest'); },
    async reloadProgress() { setCourses(await Api.progress()); },
    markBlock(lessonId, blockId) {
      if (!blockId) return;
      setCourses((cs) => cs?.map((c) => ({
        ...c,
        modules: c.modules.map((m) => ({
          ...m,
          lessons: m.lessons.map((l) => (l.id === lessonId && !l.completedIds.includes(blockId)
            ? { ...l, completedIds: [...l.completedIds, blockId] } : l)),
        })),
      })));
    },
  }), [status, user, courses, error, restore, loadPersonal, reviewDue, loadReview]);

  return <SessionContext.Provider value={value}>{children}</SessionContext.Provider>;
}

export const useSession = () => useContext(SessionContext);
