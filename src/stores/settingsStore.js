import { defineStore } from 'pinia'

export const useSettingsStore = defineStore('settings', {
  state: () => ({
    language: 'en',
    theme: 'light',
    shortcuts: {},
  }),
  actions: {
    setLanguage(l) { this.language = l },
    setTheme(t) { this.theme = t },
    setShortcuts(s) { this.shortcuts = s || {} },
  }
})
