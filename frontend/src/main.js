import { createApp } from 'vue';
import { createPinia } from 'pinia';
import { createRouter, createWebHistory } from 'vue-router';
import App from './App.vue';
import Students from './views/Students.vue';
import Courses from './views/Courses.vue';
import Enrollments from './views/Enrollments.vue';
import './style.css';

const router = createRouter({
  history: createWebHistory(),
  routes: [
    { path: '/', redirect: '/students' },
    { path: '/students', component: Students },
    { path: '/courses', component: Courses },
    { path: '/enrollments', component: Enrollments }
  ]
});

createApp(App).use(createPinia()).use(router).mount('#app');
