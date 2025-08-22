<template>
  <div class="play-controls q-mt-lg">
    <q-btn
      :color="isPlaying ? 'negative' : 'positive'"
      :icon="isPlaying ? 'pause' : 'play_arrow'"
      :label="isPlaying ? 'Pause' : 'Play'"
      @click="$emit('playPause')"
      class="q-mr-sm"
    />
    <q-btn
      color="primary"
      icon="skip_previous"
      label="Previous"
      @click="$emit('prev')"
      class="q-mr-sm"
    />
    <q-btn
      color="primary"
      icon="skip_next"
      label="Next"
      @click="$emit('next')"
    />
  </div>
</template>

<script>
export default {
  name: 'PlaybackControls',
  props: {
    isPlaying: { type: Boolean, default: false }
  }
}
</script>
