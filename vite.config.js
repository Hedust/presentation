import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { commandRunner } from './server/commandRunner.js'
import { localMedia } from './server/localMedia.js'

export default defineConfig({ plugins: [react(), commandRunner(), localMedia()], worker: { format: 'es' } })
