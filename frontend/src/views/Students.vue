<script setup>
import { onMounted, ref } from 'vue';
import { useSchool } from '../store';
import { useAction } from '../useAction';
import { studentFields } from '../fields';
import RecordForm from '../components/RecordForm.vue';
import RecordTable from '../components/RecordTable.vue';
import StatusMessage from '../components/StatusMessage.vue';

const school = useSchool();
const query = ref('');
const activeQuery = ref('');
const results = ref([]);
const action = useAction();

function search(term) {
  return action.run(async () => {
    results.value = await school.searchStudents(term);
    activeQuery.value = term;
    query.value = term;
  });
}

async function save(record) {
  const student = await school.saveStudent(record);
  if (!activeQuery.value || [student.name, student.id].some(value =>
    value.toLowerCase().includes(activeQuery.value.toLowerCase()))) {
    results.value = [...results.value, student].sort((a, b) => a.name.localeCompare(b.name));
  }
}

function remove(student) {
  if (!window.confirm(`Delete ${student.name} (${student.id}) and their enrollments?`)) return;
  return action.run(async () => {
    await school.deleteStudent(student.id);
    results.value = results.value.filter(row => row.id !== student.id);
  }, 'Student deleted.');
}

onMounted(() => search(''));
</script>

<template>
  <h1>Students</h1>
  <div class="page-grid">
    <section class="panel">
      <h2>Add a Student</h2>
      <RecordForm :disabled="action.state.busy" :fields="studentFields" :save="save" button="Add Student" success="Student added." />
    </section>
    <section class="panel">
      <h2>Search for a Student</h2>
      <form @submit.prevent="search(query)">
        <label for="student-search">Student name or ID</label>
        <div class="search-line">
          <input id="student-search" v-model.trim="query" maxlength="120" placeholder="Enter a name or ID">
          <button :disabled="action.state.busy">Search</button>
          <button v-if="activeQuery" type="button" class="secondary" :disabled="action.state.busy"
            @click="search('')">Clear</button>
        </div>
      </form>
      <h3>Results</h3>
      <StatusMessage :state="action.state" loading="Loading students…" />
      <RecordTable v-if="!action.state.busy && (results.length || !action.state.error)" :columns="studentFields"
        :rows="results" label="Student results" :empty="activeQuery ? 'No students match your search.' : 'No students have been added.'">
        <template #action="{ row }">
          <button class="danger" :aria-label="'Delete student ' + row.id" @click="remove(row)">Delete</button>
        </template>
      </RecordTable>
    </section>
  </div>
</template>
