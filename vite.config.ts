import { defineConfig } from 'vite'

export default defineConfig({
  base: './',
  server: {port: 1784},
  build: {
    rollupOptions: {
      output: {
        manualChunks(id) {
          if (id.includes('/three/build/three.core.')) return 'three-core'
          if (id.includes('/three/build/three.module.')) return 'three-renderer'
          if (id.includes('/gsap/')) return 'motion'
        }
      }
    }
  }
})
