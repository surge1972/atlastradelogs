import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

export default defineConfig({
  plugins: [react()],
  build: {
    rollupOptions: {
      output: {
        entryFileNames: `assets/os-[hash].js`,
        chunkFileNames: `assets/ck-[hash].js`,
        assetFileNames: `assets/st-[hash].[ext]`,
      }
    }
  }
})
