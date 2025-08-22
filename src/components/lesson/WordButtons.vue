<template>
  <div v-if="showButtons" class="word-buttons">
    <div v-if="showSingleButtons" class="ungroupedButtonWords">
      <q-btn
        v-for="(button, index) in arrButtonWords"
        :key="index"
        :label="button.label"
        :color="button.color"
        class="q-ma-sm"
        @click="$emit('word', button.id)"
      />
    </div>

    <div v-if="showGroupButton" class="groupedButtonWords">
      <q-btn-toggle
        :model-value="modelValue"
        :options="optionsBtnGroupWords"
        @update:model-value="$emit('update:modelValue', $event); $emit('word', $event)"
      />
    </div>
  </div>
</template>

<script>
export default {
  name: 'WordButtons',
  props: {
    showButtons: { type: Boolean, default: false },
    showSingleButtons: { type: Boolean, default: false },
    showGroupButton: { type: Boolean, default: false },
    arrButtonWords: { type: Array, default: () => [] },
    optionsBtnGroupWords: { type: Array, default: () => [] },
    modelValue: { type: [String, Number, null], default: null }
  }
}
</script>

<style lang="stylus" scoped>
.groupedButtonWords { padding-top: 20px; }
.ungroupedButtonWords { padding-top: 20px; }
</style>
