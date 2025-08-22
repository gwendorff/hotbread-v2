<template>
  <div class="lesson-nav q-mt-md" v-if="visible">
    <q-btn dense flat icon="skip_previous" :disable="loading || lessons.length === 0" @click="$emit('prev')" :title="'Previous lesson'" class="q-mr-sm" />
    <q-select
      dense outlined emit-value map-options
      v-model="localId"
      :options="lessons"
      option-value="id"
      option-label="label"
      :disable="loading || lessons.length === 0"
      style="min-width: 260px"
      @update:model-value="val => $emit('select', val)"
    />
    <q-btn dense flat icon="skip_next" :disable="loading || lessons.length === 0" @click="$emit('next')" :title="'Next lesson'" class="q-ml-sm" />
    <q-spinner v-if="loading" size="sm" color="primary" class="q-ml-md" />
  </div>
</template>

<script>
export default {
  name: 'LessonNav',
  props: {
    lessons: { type: Array, default: () => [] }, // [{ id, label }]
    currentId: { type: String, default: '' },
    loading: { type: Boolean, default: false },
    visible: { type: Boolean, default: true }
  },
  data () {
    return { localId: this.currentId }
  },
  watch: {
    currentId (v) { this.localId = v }
  }
}
</script>

<style scoped>
.lesson-nav {
  display: flex;
  align-items: center;
}
</style>
