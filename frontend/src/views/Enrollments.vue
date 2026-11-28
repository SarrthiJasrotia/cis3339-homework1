<script setup>
import { onMounted, ref } from 'vue';
import { RouterLink } from 'vue-router';
import { useSchool } from '../store';
import { useAction } from '../useAction';
import { studentFields } from '../fields';
import RecordTable from '../components/RecordTable.vue';
import StatusMessage from '../components/StatusMessage.vue';

const school = useSchool();
const studentId = ref('');
const courseId = ref('');
const rosterCourse = ref('');
const displayedCourse = ref('');
const roster = ref([]);
const options = useAction();
const enrollment = useAction();
const listing = useAction();

function loadOptions() {
  return options.run(() => Promise.all([school.loadStudents(), school.loadCourses()]));
}

function loadRoster() {
  return listing.run(async () => {
    displayedCourse.value = '';
    roster.value = await school.loadRoster(rosterCourse.value);
    displayedCourse.value = rosterCourse.value;
  });
}

function enroll() {
  return enrollment.run(async () => {
    await school.enroll({ studentId: studentId.value, courseId: courseId.value });
    if (displayedCourse.value === courseId.value && rosterCourse.value === courseId.value) {
      await loadRoster();
    }
    studentId.value = '';
  }, 'Student enrolled.');
}

onMounted(loadOptions);
</script>

<template>
  <h1>Enrollments</h1>
  <StatusMessage :state="options.state" loading="Loading students and courses…" />
  <button v-if="options.state.error" class="secondary" @click="loadOptions">Reload options</button>
  <div v-else class="page-grid">
    <section class="panel">
      <h2>Enroll a Student</h2>
      <form @submit.prevent="enroll">
        <fieldset :disabled="options.state.busy || enrollment.state.busy || listing.state.busy">
          <div class="field">
            <label for="enrollment-student">Student</label>
            <select id="enrollment-student" v-model="studentId" required>
              <option value="" disabled>Select a student</option>
              <option v-for="student in school.students" :key="student.id" :value="student.id">
                {{ student.name }} ({{ student.id }})
              </option>
            </select>
          </div>
          <div class="field">
            <label for="enrollment-course">Course</label>
            <select id="enrollment-course" v-model="courseId" required>
              <option value="" disabled>Select a course</option>
              <option v-for="course in school.courses" :key="course.id" :value="course.id">
                {{ course.id }} · {{ course.name }}
              </option>
            </select>
          </div>
          <button :disabled="!school.students.length || !school.courses.length">Enroll Student</button>
        </fieldset>
        <StatusMessage :state="enrollment.state" loading="Saving enrollment…" />
      </form>
      <p v-if="!options.state.busy && !school.students.length"><RouterLink to="/students">Add a student</RouterLink> to enroll them.</p>
      <p v-if="!options.state.busy && !school.courses.length"><RouterLink to="/courses">Add a course</RouterLink> to open enrollment.</p>
    </section>
    <section class="panel">
      <h2>Course Roster</h2>
      <form @submit.prevent="loadRoster">
        <fieldset :disabled="options.state.busy || listing.state.busy || enrollment.state.busy || !school.courses.length">
          <label for="roster-course">Course</label>
          <div class="search-line">
            <select id="roster-course" v-model="rosterCourse" required>
              <option value="" disabled>Select a course</option>
              <option v-for="course in school.courses" :key="course.id" :value="course.id">
                {{ course.id }} · {{ course.name }}
              </option>
            </select>
            <button>List Students</button>
          </div>
        </fieldset>
      </form>
      <StatusMessage :state="listing.state" loading="Loading roster…" />
      <template v-if="displayedCourse && !listing.state.busy">
        <h3>{{ displayedCourse }} roster</h3>
        <RecordTable :columns="studentFields" :rows="roster" label="Enrolled students"
          empty="No students are enrolled in this course." />
      </template>
      <p v-else-if="!listing.state.busy && !listing.state.error" class="empty">
        {{ school.courses.length ? 'Select a course to view its roster.' : 'The roster is available once a course is added.' }}
      </p>
    </section>
  </div>
</template>
