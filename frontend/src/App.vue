<script setup>
import { RouterLink, RouterView } from 'vue-router';
</script>

<template>
  <header class="site-header">
    <div class="container header-inner">
      <span class="brand">Student Management System</span>
      <nav aria-label="Main navigation">
        <RouterLink to="/students">Students</RouterLink>
        <RouterLink to="/courses">Courses</RouterLink>
        <RouterLink to="/enrollments">Enrollments</RouterLink>
      </nav>
    </div>
  </header>
  <main class="container content">
    <RouterView />
  </main>
</template>
