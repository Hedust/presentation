import { loadDeckFiles } from './deckFiles';

// Access to the project's decks folder through the local server
// (server/deckFiles.js). A static build serves the same URLs read-only.
const urlOf = path => `/decks/${path.split('/').map(encodeURIComponent).join('/')}`;

export async function readDeckCatalog() {
    const response = await fetch('/decks/__catalog.json', { cache: 'no-store' });
    if (!response.ok) throw new Error('The decks folder is not available');
    const data = await response.json();
    return { writable: data?.writable === true, files: Array.isArray(data?.files) ? data.files.filter(file => typeof file === 'string') : [] };
}

// `version` identifies the exact file content; pass it back when saving.
export async function readDeckFile(path) {
    const response = await fetch(urlOf(path), { cache: 'no-store' });
    if (response.status === 404) return { missing: true };
    if (!response.ok) throw new Error(`Could not read ${path}`);
    return { text: await response.text(), version: response.headers.get('etag') };
}

// Saves over the version last read, or creates the file when `version` is null.
// `conflict` means the file changed (or already exists): read it again first.
// `leaving` lets a small save finish while the page is closing.
export async function writeDeckFile(path, text, version, { leaving = false } = {}) {
    const response = await fetch(urlOf(path), {
        method: 'PUT', body: text, keepalive: leaving && new Blob([text]).size < 60000,
        headers: { 'Content-Type': 'application/json', ...(version ? { 'If-Match': version } : { 'If-None-Match': '*' }) },
    });
    if (response.status === 412) return { conflict: true };
    if (!response.ok) throw new Error(`Could not save ${path}`);
    return { version: response.headers.get('etag') };
}

export async function readProjectDecks() {
    const { files } = await readDeckCatalog();
    return loadDeckFiles(Object.fromEntries(files.map(path => [`/decks/${path}`, async () => {
        const file = await readDeckFile(path);
        if (file.missing) throw new Error('File not found');
        return file.text;
    }])));
}

// The dev server announces every added, changed or removed deck file.
const listeners = new Set();
if (import.meta.hot) import.meta.hot.on('decks:changed', data => listeners.forEach(listener => listener(data?.path)));
export function watchDeckFiles(listener) {
    listeners.add(listener);
    return () => { listeners.delete(listener); };
}
