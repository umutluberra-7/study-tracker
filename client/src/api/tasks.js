import { request } from './request.js';

export function getTasks({ status, course, page, limit } = {}) {
  const params = new URLSearchParams();
  if (status) params.set('status', status);
  if (course) params.set('course', course);
  if (page) params.set('page', String(page));
  if (limit) params.set('limit', String(limit));
  const query = params.toString();
  return request(`/tasks${query ? `?${query}` : ''}`);
}

export function createTask(data) {
  return request('/tasks', { method: 'POST', body: data });
}

export function updateTask(id, changes) {
  return request(`/tasks/${encodeURIComponent(id)}`, { method: 'PATCH', body: changes });
}

export function deleteTask(id) {
  return request(`/tasks/${encodeURIComponent(id)}`, { method: 'DELETE' });
}
