<script setup>
defineProps({
  columns: { type: Array, required: true },
  rows: { type: Array, required: true },
  label: { type: String, required: true },
  empty: { type: String, required: true }
});
</script>

<template>
  <div v-if="rows.length" class="table-wrap" tabindex="0" role="region" :aria-label="label">
    <table :aria-label="label">
      <thead>
        <tr>
          <th v-for="column in columns" :key="column.key" scope="col">{{ column.label }}</th>
          <th v-if="$slots.action" scope="col">Action</th>
        </tr>
      </thead>
      <tbody>
        <tr v-for="row in rows" :key="row.id">
          <td v-for="column in columns" :key="column.key">{{ row[column.key] }}</td>
          <td v-if="$slots.action"><slot name="action" :row="row" /></td>
        </tr>
      </tbody>
    </table>
  </div>
  <p v-else class="empty">{{ empty }}</p>
</template>
