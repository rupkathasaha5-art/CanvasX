export async function api(path, method = 'GET', body, signal) {
  const response = await fetch('/api' + path, {
    method, signal,
    headers: { 'Content-Type': body instanceof File ? body.type : 'application/json', 'X-CanvasX': '1' },
    body: body instanceof File ? body : JSON.stringify(body),
  });
  if (response.status === 204) return;
  const data = await response.json().catch(() => null);
  if (!response.ok || !data) {
    const error = new Error(data?.error?.message || 'Could not reach CanvasX. Please try again.');
    error.status = response.status;
    if (response.status === 401 && data?.error?.code === 'UNAUTHORIZED' && !(path === '/me' && method === 'GET')) {
      window.location.replace('/login?expired');
    }
    throw error;
  }
  return data;
}
