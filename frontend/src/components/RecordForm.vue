<script setup>
import { reactive } from 'vue';
import StatusMessage from './StatusMessage.vue';
import { useAction } from '../useAction';

const props = defineProps({
  fields: { type: Array, required: true },
  button: { type: String, required: true },
  success: { type: String, required: true },
  save: { type: Function, required: true },
  disabled: Boolean
});
const values = reactive(Object.fromEntries(props.fields.map(field => [field.key, ''])));
const action = useAction();

function submit() {
  return action.run(async () => {
    await props.save({ ...values });
    for (const field of props.fields) values[field.key] = '';
  }, props.success);
}
</script>

<template>
  <form @submit.prevent="submit">
    <fieldset :disabled="action.state.busy || disabled">
      <div v-for="field in fields" :key="field.key" class="field">
        <label :for="'add-' + field.key">{{ field.label }}</label>
        <input :id="'add-' + field.key" v-model.trim="values[field.key]"
          :type="field.type || 'text'" :inputmode="field.inputmode"
          :placeholder="field.placeholder" maxlength="120" required>
      </div>
      <button type="submit">{{ button }}</button>
    </fieldset>
    <StatusMessage :state="action.state" loading="Saving…" />
  </form>
</template>
