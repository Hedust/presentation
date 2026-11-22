import { fireEvent, render, screen } from '@testing-library/react';
import { expect, test, vi } from 'vitest';
import { loadDeckFiles } from '../src/utils/deckFiles';
import { createThemeRegistry } from '../src/utils/themeRegistry';

test('folder discovery isolates malformed decks and preserves slide content', async () => {
    const result = await loadDeckFiles({
        '/decks/lessons/demo.json': async () => JSON.stringify([{ id: 1, title: 'Demo', notes: 'Private notes', type: 'image', layout: 'diagram', image: '/media/a.svg' }]),
        '/decks/broken.json': async () => '{broken',
        '/decks/object.json': async () => '{}',
        '/decks/invalid-slide.json': async () => '[null]',
        '/decks/empty.json': async () => '[]',
    });
    expect(result.decks.map(d => d.path)).toEqual(['empty.json', 'lessons/demo.json']);
    expect(result.decks[1]).toMatchObject({ name: 'lessons/demo', slides: [{ notes: 'Private notes', layout: 'diagram', image: '/media/a.svg' }] });
    expect(result.errors).toHaveLength(3);
});

test('theme discovery supports new themes and rejects invalid or duplicate IDs', () => {
    const fallback = { id: 'dungeon', label: 'Dungeon', pageTitle: 'Default', icons: { slides: 'icon' } };
    const warn = vi.fn();
    const registry = createThemeRegistry({
        './ocean.js': { id: 'ocean', label: 'Ocean' },
        './ocean-copy.js': { id: 'ocean', label: 'Duplicate' },
        './bad.js': { id: '__proto__', label: 'Bad' },
        './missing-id.js': { label: 'No ID' },
        './missing-default.js': undefined,
        './dungeon.js': fallback,
    }, fallback, warn);
    expect(registry.ocean.icons.slides).toBe('icon');
    expect(registry.ocean.pageTitle).toBe('Default');
    expect(Object.keys(registry).sort()).toEqual(['dungeon', 'ocean']);
    expect(warn).toHaveBeenCalledTimes(4);
});

vi.mock('../src/utils/projectDeckFiles', () => ({
    readDeckCatalog: async () => ({ writable: false, files: [] }),
    watchDeckFiles: () => () => {},
    readProjectDecks: async () => ({ decks: [{ path: 'lessons/demo.json', name: 'lessons/demo', slides: [{ id: 1, type: 'text', title: 'From folder', notes: 'Keep these notes' }] }], errors: ['broken.json: Invalid JSON'] }),
}));

test('opening a folder deck creates a saved editable copy and keeps the current deck', async () => {
    const { default: App } = await import('../src/App');
    localStorage.setItem('sunnyside-slides', JSON.stringify([{ id: 5, type: 'text', title: 'Existing' }]));
    localStorage.setItem('deck-name', 'Existing presentation');
    render(<App />);
    fireEvent.click(screen.getByRole('button', { name: 'File', exact: true }));
    fireEvent.click(screen.getByRole('button', { name: 'Presentations', exact: true }));
    fireEvent.click(await screen.findByRole('button', { name: 'Open file lessons/demo.json' }));
    expect(screen.getByRole('textbox', { name: 'Presentation name' }).value).toBe('lessons/demo');
    expect(screen.getByRole('textbox', { name: 'Presenter notes' }).value).toBe('Keep these notes');
    const stored = JSON.parse(localStorage.getItem('presentation-library'));
    expect(stored.decks).toHaveLength(2);
    expect(stored.decks[0].slides[0].title).toBe('Existing');
}, 15000);
