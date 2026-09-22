import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { commandRunner } from './server/commandRunner.js'

export default defineConfig({ plugins: [react(), commandRunner()], worker: { format: 'es' } })
