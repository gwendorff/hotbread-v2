import { defineConfig } from 'vitest/config'

export default defineConfig({
  test: {
    environment: 'node',
    include: ['tests/unit/**/*.spec.js'],
    reporters: 'default',
    coverage: { enabled: false },
  },
})

