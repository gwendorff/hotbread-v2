import { defineStore } from 'pinia'

export const useUiStore = defineStore('ui', {
  state: () => ({
    isLoading: false,
    hasError: false,
    errorMessage: '',
    dialogs: {},
    selectedWordOffset: 0
  }),
  actions: {
    startLoading() { this.isLoading = true; this.hasError = false; this.errorMessage = '' },
    stopLoading() { this.isLoading = false },
    setError(msg) { this.hasError = true; this.errorMessage = msg || '' },
    clearError() { this.hasError = false; this.errorMessage = '' },
    setSelectedWordOffset(v) { this.selectedWordOffset = Number(v) || 0 }
  }
})
