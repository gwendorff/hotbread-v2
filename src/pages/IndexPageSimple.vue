<template>
  <q-page
    class="flex flex-center"
    style="padding: 20px;"
  >
    <div class="q-pa-md">
      <h4>HotBread - App de Pronunciación</h4>
      <p>Tu aplicación ha sido actualizada exitosamente a Quasar v2 con Vue 3!</p>
      
      <div class="q-mt-md">
        <q-btn
          color="primary"
          icon="play_arrow"
          label="Reproducir"
          @click="testAudio"
          class="q-mr-md"
        />
        
        <q-btn
          color="secondary"
          icon="volume_up"
          label="Test Audio"
          @click="playTestSound"
        />
      </div>

      <div class="q-mt-md" v-if="audioStatus">
        <q-card class="q-pa-md">
          <div>Estado: {{ audioStatus }}</div>
        </q-card>
      </div>

      <div class="q-mt-md">
        <h6>Archivos de Audio disponibles:</h6>
        <ul>
          <li>2.14.1 Ex. Short Vowels Minimal Sets.mp3</li>
          <li>Soundtrack.mp3</li>
        </ul>
      </div>
    </div>
  </q-page>
</template>

<script setup>
import { ref } from 'vue'
import { useQuasar } from 'quasar'

const $q = useQuasar()
const audioStatus = ref('')

const testAudio = () => {
  audioStatus.value = 'Función de audio ejecutándose...'
  $q.notify({
    message: '¡La aplicación funciona correctamente!',
    color: 'positive',
    position: 'top'
  })
}

const playTestSound = () => {
  try {
    const audio = new Audio('/statics/Soundtrack.mp3')
    audio.volume = 0.3
    audio.play()
    audioStatus.value = 'Reproduciendo audio de prueba...'
    
    audio.onended = () => {
      audioStatus.value = 'Audio terminado.'
    }
    
    audio.onerror = (e) => {
      audioStatus.value = 'Error al reproducir audio: ' + e.message
      $q.notify({
        message: 'Error al cargar el archivo de audio',
        color: 'negative',
        position: 'top'
      })
    }
  } catch (error) {
    audioStatus.value = 'Error: ' + error.message
  }
}
</script>

<style scoped>
.q-page {
  min-height: 100vh;
}
</style>
