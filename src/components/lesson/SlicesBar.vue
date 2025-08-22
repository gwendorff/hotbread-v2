<template>
  <div>
    <nav ref="navRoot" :style="{ gridTemplateColumns: `repeat(${length}, 1fr)` }">
      <div v-for="index in length" :key="index">
        <div></div>
      </div>
    </nav>
  </div>
</template>

<script>
import AnimationManager from '../../services/animations/AnimationManager'

export default {
  name: 'SlicesBar',
  props: {
    length: { type: Number, required: true }
  },
  data () {
    return {
      animMgr: new AnimationManager()
    }
  },
  methods: {
    fillPrevBar (index) {
      if (!this.$refs.navRoot) return
      this.animMgr.fillPrevBar(this.$refs.navRoot, index)
    },
    playBar (index, durationMs) {
      if (!this.$refs.navRoot) return
      return this.animMgr.playBar(this.$refs.navRoot, index, durationMs)
    },
    pause () { this.animMgr.pause() }
  }
}
</script>

<style lang="stylus" scoped>
nav {
  box-sizing: border-box;
  display: grid;
  grid-column-gap: 0.5em;
  height: 0.4em;
  padding: 0 0.1em;
  padding-top: 0em;
  width: 100%;
}

nav > div {
  background: rgba(0, 0, 0, 0.25);
  height: 100%;
}

nav > div > div {
  background: $primary;
  height: 100%;
  width: 0%;
}
</style>
