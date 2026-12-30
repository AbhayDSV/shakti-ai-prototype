import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// Relative base so the built `dist` folder can be hosted from any path.
export default defineConfig({ plugins: [react()], base: './' })
