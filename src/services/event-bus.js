import mitt from 'mitt'

// Create event bus using mitt for Vue 3 compatibility
const emitter = mitt()

// Create EventBus with Vue 2-like API for compatibility
export const EventBus = {
  $emit: (event, data) => emitter.emit(event, data),
  $on: (event, callback) => emitter.on(event, callback),
  $off: (event, callback) => emitter.off(event, callback)
}
