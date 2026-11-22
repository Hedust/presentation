import { normalizeSlides } from './slideSchema';

// The text of a deck file <-> the slides the editor works with.
export function parseDeckText(text) {
    const slides = JSON.parse(text.replace(/^\uFEFF/, ''));
    if (!Array.isArray(slides) || slides.some(slide => !slide || typeof slide !== 'object' || Array.isArray(slide))) {
        throw new Error('Expected an array of slide objects');
    }
    return normalizeSlides(slides);
}
export const serializeDeck = slides => `${JSON.stringify(slides, null, 2)}\n`;

export async function loadDeckFiles(files) {
    const results = await Promise.all(Object.entries(files).sort(([a], [b]) => a.localeCompare(b)).map(async ([file, read]) => {
        const path = file.replace(/^\/decks\//, '');
        try {
            return { deck: { path, name: path.replace(/\.json$/i, ''), slides: parseDeckText(await read()) } };
        } catch (error) {
            return { error: `${path}: ${error instanceof SyntaxError ? 'Invalid JSON' : error.message || 'Could not load file'}` };
        }
    }));
    return { decks: results.flatMap(result => result.deck ? [result.deck] : []), errors: results.flatMap(result => result.error ? [result.error] : []) };
}
