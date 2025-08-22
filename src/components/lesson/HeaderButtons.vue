<template>
  <div v-if="showHeader" class="header-buttons">
    <q-btn-toggle
      :model-value="modelValue"
      :options="optionsBtnGroupHeader"
      @update:model-value="$emit('update:modelValue', $event); $emit('select', $event)"
    />
  </div>
</template>

<script>
export default {
  name: 'HeaderButtons',
  props: {
    showHeader: { type: Boolean, default: false },
    optionsBtnGroupHeader: { type: Array, default: () => [] },
    modelValue: { type: [String, Number, null], default: null }
  }
}
</script>
