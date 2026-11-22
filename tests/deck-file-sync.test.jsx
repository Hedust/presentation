import { act, renderHook, waitFor } from '@testing-library/react';
import { useState } from 'react';
import { beforeEach, expect, test, vi } from 'vitest';
import { normalizeSlides } from '../src/utils/slideSchema';
import { serializeDeck } from '../src/utils/deckFiles';

// An in-memory decks folder standing in for the local server.
const disk = vi.hoisted(() => ({ text: '', version: 0, writes: [], listeners: new Set(), writable: true }));
vi.mock('../src/utils/projectDeckFiles', () => ({
    readDeckCatalog: async () => ({ writable: disk.writable, files: ['demo.json'] }),
    readDeckFile: async () => disk.text === null ? { missing: true } : { text: disk.text, version: `v${disk.version}` },
    writeDeckFile: async (path, text, version) => {
        if (version !== `v${disk.version}`) return { conflict: true };
        disk.text = text; disk.version += 1; disk.writes.push(text);
        return { version: `v${disk.version}` };
    },
    watchDeckFiles: listener => { disk.listeners.add(listener); return () => disk.listeners.delete(listener); },
}));
const { useDeckFileSync } = await import('../src/utils/useDeckFileSync');

const deck = (...titles) => normalizeSlides(titles.map((title, index) => ({ id: index + 1, type: 'text', title })));
// Another program (a text editor, an AI assistant) rewrites the file.
const editOnDisk = (slides, announce = true) => {
    disk.text = JSON.stringify(slides); disk.version += 1;
    if (announce) disk.listeners.forEach(listener => listener('demo.json'));
};
// The part of the editor the hook talks to: slides plus a record of file updates.
function useEditor(initial) {
    const [slides, setSlides] = useState(initial);
    const [fileChanges, setFileChanges] = useState([]);
    const sync = useDeckFileSync({ path: 'demo.json', slides, onFileChange: (next, info) => { setSlides(next); setFileChanges(list => [...list, info]); } });
    return { slides, setSlides, fileChanges, sync };
}
const titles = view => view.result.current.slides.map(slide => slide.title);

beforeEach(() => { Object.assign(disk, { text: serializeDeck(deck('One', 'Two')), version: 1, writes: [], writable: true }); disk.listeners.clear(); });

test('an identical file links silently and app edits are written to it', async () => {
    const view = renderHook(() => useEditor(deck('One', 'Two')));
    await waitFor(() => expect(view.result.current.sync.state).toBe('synced'));
    expect(view.result.current.fileChanges).toEqual([]);
    expect(disk.writes).toEqual([]);
    act(() => view.result.current.setSlides(deck('One', 'Two', 'Three')));
    await waitFor(() => expect(disk.writes).toHaveLength(1));
    expect(JSON.parse(disk.text).map(slide => slide.title)).toEqual(['One', 'Two', 'Three']);
    await waitFor(() => expect(view.result.current.sync.state).toBe('synced'));
});

test('a file that differs on opening replaces the browser copy without being rewritten', async () => {
    editOnDisk(deck('From file'), false);
    const view = renderHook(() => useEditor(deck('Old browser copy')));
    await waitFor(() => expect(titles(view)).toEqual(['From file']));
    expect(view.result.current.fileChanges).toEqual([{ initial: true }]);
    expect(disk.writes).toEqual([]);
});

test('a change made to the file appears in the editor and is not written back', async () => {
    const view = renderHook(() => useEditor(deck('One', 'Two')));
    await waitFor(() => expect(view.result.current.sync.state).toBe('synced'));
    act(() => editOnDisk(deck('One', 'Two, edited outside')));
    await waitFor(() => expect(titles(view)).toEqual(['One', 'Two, edited outside']));
    expect(view.result.current.fileChanges).toEqual([{ initial: false }]);
    await new Promise(resolve => setTimeout(resolve, 600));
    expect(disk.writes).toEqual([]);
});

test('an app edit never overwrites a newer file it has not seen', async () => {
    const view = renderHook(() => useEditor(deck('One', 'Two')));
    await waitFor(() => expect(view.result.current.sync.state).toBe('synced'));
    editOnDisk(deck('Newer on disk'), false);
    act(() => view.result.current.setSlides(deck('Stale app edit')));
    await waitFor(() => expect(titles(view)).toEqual(['Newer on disk']));
    expect(disk.writes).toEqual([]);
    expect(JSON.parse(disk.text)[0].title).toBe('Newer on disk');
});

test('a missing or broken file is left alone, and a read-only folder stays browser-only', async () => {
    disk.text = '{broken';
    const broken = renderHook(() => useEditor(deck('One')));
    await waitFor(() => expect(broken.result.current.sync.state).toBe('invalid'));
    act(() => broken.result.current.setSlides(deck('Edited while broken')));
    await new Promise(resolve => setTimeout(resolve, 600));
    expect(disk.writes).toEqual([]);
    act(() => { disk.text = null; disk.version += 1; disk.listeners.forEach(listener => listener('demo.json')); });
    await waitFor(() => expect(broken.result.current.sync.state).toBe('missing'));
    broken.unmount();
    disk.writable = false;
    const readOnly = renderHook(() => useEditor(deck('One')));
    await new Promise(resolve => setTimeout(resolve, 50));
    expect(readOnly.result.current.sync.state).toBe('local');
});
