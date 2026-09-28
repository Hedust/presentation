import { ensureUniqueIds, normalizeSlide } from './slideSchema';

export async function loadDeckFiles(files) {
    const results = await Promise.all(Object.entries(files).sort(([a], [b]) => a.localeCompare(b)).map(async ([file, read]) => {
        const path = file.replace(/^\/decks\//, '');
        try {
            const slides = JSON.parse((await read()).replace(/^\uFEFF/, ''));
            if (!Array.isArray(slides) || slides.some(slide => !slide || typeof slide !== 'object' || Array.isArray(slide))) {
                throw new Error('Expected an array of slide objects');
            }
            return { deck: { path, name: path.replace(/\.json$/i, ''), slides: ensureUniqueIds(slides.map((slide, i) => normalizeSlide(slide, i + 1))) } };
        } catch (error) {
            return { error: `${path}: ${error instanceof SyntaxError ? 'Invalid JSON' : error.message || 'Could not load file'}` };
        }
    }));
    return { decks: results.flatMap(result => result.deck ? [result.deck] : []), errors: results.flatMap(result => result.error ? [result.error] : []) };
}
