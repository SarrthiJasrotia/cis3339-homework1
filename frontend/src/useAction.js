import { reactive } from 'vue';

export function useAction() {
  const state = reactive({ busy: false, error: '', success: '' });

  async function run(action, success = '') {
    if (state.busy) return;
    Object.assign(state, { busy: true, error: '', success: '' });
    try {
      await action();
      state.success = success;
    } catch (error) {
      state.error = error.message;
    } finally {
      state.busy = false;
    }
  }

  return { state, run };
}
