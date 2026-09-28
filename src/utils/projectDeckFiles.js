import { loadDeckFiles } from './deckFiles';

// Raw, lazy imports keep malformed JSON isolated and deck contents out of the startup bundle.
const files = import.meta.glob('/decks/**/*.json', { query: '?raw', import: 'default' });
export const readProjectDecks = () => loadDeckFiles(files);
