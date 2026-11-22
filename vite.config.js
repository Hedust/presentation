import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { commandRunner } from './server/commandRunner.js'
import { localMedia } from './server/localMedia.js'
import { deckFiles } from './server/deckFiles.js'

export default defineConfig({ plugins: [react(), commandRunner(), localMedia(), deckFiles()], worker: { format: 'es' } })
