let access = '';
let refreshing;
async function request(path, body, method) {
  const response = await fetch('/api' + path, { method, credentials: 'same-origin',
    headers: { ...(access && {Authorization: 'Bearer ' + access}), ...(body && {'Content-Type':'application/json'}) },
    body: body && JSON.stringify(body) });
  const raw = await response.text();
  let data;
  try { data = JSON.parse(raw); } catch { data = raw; }
  if (!response.ok) throw Object.assign(new Error([data?.message || 'Сервер недоступен или запрос отклонён'].flat().join('. ')), {status:response.status});
  return data;
}
export function refresh() {
  refreshing ??= request('/auth/refresh', undefined, 'POST').then(value => { access = value; }).finally(() => { refreshing = undefined; });
  return refreshing;
}
export async function api(path, body, method = body ? 'POST' : 'GET') {
  try { return await request(path, body, method); }
  catch (e) {
    if (e.status !== 401) throw e;
    await refresh();
    return request(path, body, method);
  }
}
export async function authenticate(mode, body) { access = await request('/auth/' + mode, body, 'POST'); }
export async function logout() { await request('/auth/logout', undefined, 'POST'); access = ''; }
