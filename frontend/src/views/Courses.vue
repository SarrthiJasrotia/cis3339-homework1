<script setup>
import { onMounted } from 'vue';
import { useSchool } from '../store';
import { useAction } from '../useAction';
import { courseFields } from '../fields';
import RecordForm from '../components/RecordForm.vue';
import RecordTable from '../components/RecordTable.vue';
import StatusMessage from '../components/StatusMessage.vue';

const school = useSchool();
const action = useAction();

function remove(course) {
  if (!window.confirm(`Delete ${course.id} and all its enrollments?`)) return;
  return action.run(() => school.deleteCourse(course.id), 'Course deleted.');
}

onMounted(() => action.run(school.loadCourses));
</script>

<template>
  <h1>Courses</h1>
  <div class="page-grid">
    <section class="panel">
      <h2>Add a Course</h2>
      <RecordForm :disabled="action.state.busy" :fields="courseFields" :save="school.saveCourse" button="Add Course" success="Course added." />
    </section>
    <section class="panel">
      <h2>Course List</h2>
      <StatusMessage :state="action.state" loading="Loading courses…" />
      <button v-if="action.state.error" class="secondary" @click="action.run(school.loadCourses)">Reload courses</button>
      <RecordTable v-if="!action.state.busy && (school.courses.length || !action.state.error)" :columns="courseFields"
        :rows="school.courses" label="Course list" empty="No courses have been added.">
        <template #action="{ row }">
          <button class="danger" :aria-label="'Delete course ' + row.id" @click="remove(row)">Delete</button>
        </template>
      </RecordTable>
    </section>
  </div>
</template>
