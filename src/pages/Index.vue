<template>
  <LessonView />
</template>

<script>
import LessonView from '../components/lesson/LessonView.vue'
export default {
  name: 'PageIndex',
  components: { LessonView }
}
</script>

<style>
/************************************************************
NOTE: This file is a thin container that renders LessonView.
All presentation and logic now live in components/lesson/LessonView.vue
************************************************************/
</style>


