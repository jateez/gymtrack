import { defineConfig } from 'cf/config'

export default defineConfig({
  worker: {
    name: 'gymtrack',
    compatibilityDate: '2026-12-01',
    assets: {
      notFoundHandling: 'none',
    },
  },
})
