import { ref } from 'vue';
import { defineStore } from 'pinia';

async function request(path, method = 'GET', payload) {
  let response;
  try {
    response = await fetch(`/api${path}`, {
      method,
      headers: payload ? { 'Content-Type': 'application/json' } : undefined,
      body: payload ? JSON.stringify(payload) : undefined
    });
  } catch {
    throw new Error('Could not reach the server. Check your connection and try again.');
  }
  const data = await response.json().catch(() => null);
  if (!response.ok || data === null) {
    throw new Error(data?.error ?? 'Could not complete the request. Try again.');
  }
  return data;
}

export const useSchool = defineStore('school', () => {
  const students = ref([]);
  const courses = ref([]);

  async function loadStudents() {
    students.value = await request('/students');
  }

  async function loadCourses() {
    courses.value = await request('/courses');
  }

  function searchStudents(search) {
    return request(`/students?search=${encodeURIComponent(search)}`);
  }

  async function saveStudent(record) {
    const student = await request('/students', 'POST', record);
    students.value.push(student);
    return student;
  }

  async function deleteStudent(id) {
    await request(`/students/${encodeURIComponent(id)}`, 'DELETE');
    students.value = students.value.filter(student => student.id !== id);
  }

  async function saveCourse(record) {
    const course = await request('/courses', 'POST', record);
    courses.value.push(course);
    courses.value.sort((first, second) => first.id.localeCompare(second.id));
  }

  async function deleteCourse(id) {
    await request(`/courses/${encodeURIComponent(id)}`, 'DELETE');
    courses.value = courses.value.filter(course => course.id !== id);
  }

  function enroll(record) {
    return request('/enrollments', 'POST', record);
  }

  function loadRoster(id) {
    return request(`/courses/${encodeURIComponent(id)}/students`);
  }

  return { students, courses, loadStudents, loadCourses, searchStudents, saveStudent, deleteStudent,
    saveCourse, deleteCourse, enroll, loadRoster };
});
