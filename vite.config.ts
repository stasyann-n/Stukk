import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

export default defineConfig({
  plugins: [react()],
  build: {
    rolldownOptions: {
      input: ['index.html', 'auth-test.html'],
      output: {
        codeSplitting: {
          groups: [{ name: 'supabase', test: /node_modules[/\\]@supabase[/\\]/ }],
        },
      },
    },
  },
})
