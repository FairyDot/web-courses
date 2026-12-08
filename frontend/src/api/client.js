
let accessToken = '';
let refreshing = null;

export class ApiError extends Error {
  constructor(message, status) {
    super(message);
    this.status = status;
  }
}

async function request(path, { method = 'GET', body } = {}) {
  const headers = {};
  if (accessToken) headers.Authorization = 'Bearer ' + accessToken;
  if (body !== undefined) headers['Content-Type'] = 'application/json';

  let response;
  try {
    response = await fetch('/api' + path, {
      method,
      credentials: 'same-origin',
      headers,
      body: body === undefined ? undefined : JSON.stringify(body),
    });
  } catch {
    throw new ApiError('Нет связи с сервером. Проверь, что API запущен.', 0);
  }

  const raw = await response.text();
  let data = null;
  try { data = raw ? JSON.parse(raw) : null; } catch { data = raw; }

  if (!response.ok) {
    const fallback = response.status >= 500 ? 'Сервер не смог обработать запрос' : 'Запрос отклонён сервером';
    const message = [data?.message ?? fallback].flat().join('. ');
    throw new ApiError(message, response.status);
  }
  return data;
}

const tokenFrom = (value) => (typeof value === 'string' ? value : value?.accessToken ?? '');

export function refreshSession() {
  refreshing ??= request('/auth/refresh', { method: 'POST' })
    .then((value) => { accessToken = tokenFrom(value); })
    .finally(() => { refreshing = null; });
  return refreshing;
}

export async function api(path, options) {
  try {
    return await request(path, options);
  } catch (error) {
    if (error.status !== 401 || path.startsWith('/auth/')) throw error;
    await refreshSession();
    return request(path, options);
  }
}

export async function signIn(mode, body) {
  accessToken = tokenFrom(await request('/auth/' + mode, { method: 'POST', body }));
}

export async function signOut() {
  try { await request('/auth/logout', { method: 'POST' }); }
  finally { accessToken = ''; }
}
