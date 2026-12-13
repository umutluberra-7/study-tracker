import { request } from './request.js';

export function getCourses() {
  return request('/courses');
}

export function getCourse(id) {
  return request(`/courses/${encodeURIComponent(id)}`);
}

export function createCourse(data) {
  return request('/courses', { method: 'POST', body: data });
}

export function deleteCourse(id) {
  return request(`/courses/${encodeURIComponent(id)}`, { method: 'DELETE' });
}
