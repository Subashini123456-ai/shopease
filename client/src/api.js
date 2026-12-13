const BASE = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';

export async function api(path, { method = 'GET', body, token } = {}) {
  const res = await fetch(BASE + path, {
    method,
    headers: { 'Content-Type': 'application/json', ...(token && { Authorization: 'Bearer ' + token }) },
    body: body && JSON.stringify(body)
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.message || 'Something went wrong');
  return data;
}

// uploaded pictures come back as /api/images/<id> -> prefix with the server address
const ORIGIN = BASE.replace(/\/api$/, '');
export const imgUrl = (s) => (s && s.startsWith('/api/') ? ORIGIN + s : s);

export async function uploadImages(files, token) {
  const fd = new FormData();
  files.forEach((f) => fd.append('images', f));
  const res = await fetch(BASE + '/upload', { method: 'POST', headers: { Authorization: 'Bearer ' + token }, body: fd });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.message || 'Upload failed');
  return data;
}
