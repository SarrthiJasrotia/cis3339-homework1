<script setup>
defineProps({ state: { type: Object, required: true }, loading: { type: String, default: 'Working…' } });
</script>

<template>
  <p v-if="state.error" class="notice error" role="alert">{{ state.error }}</p>
  <p v-else-if="state.busy" class="notice" role="status">{{ loading }}</p>
  <p v-else-if="state.success" class="notice success" role="status">{{ state.success }}</p>
</template>
