import { act, renderHook } from '@testing-library/react';
import { expect, test } from 'vitest';
import { useDeckLibrary } from '../src/utils/useDeckLibrary';

const legacy = () => ({ name: 'Original', slides: [], theme: 'studio', transitionMode: 'quick', presenterMinutes: 5, importBackup: null });
const file = { path: 'talks/demo.json', name: 'talks/demo', slides: [{ id: 1, type: 'text', title: 'Demo', notes: 'Private' }] };

test('reopening a file reuses its deck after edits, renaming and reload', () => {
    let view = renderHook(() => useDeckLibrary(legacy));
    act(() => view.result.current.openFile(file));
    const id = view.result.current.activeId;
    act(() => view.result.current.update(id, { name: 'Renamed', slides: [{ ...file.slides[0], title: 'Edited' }] }));
    act(() => view.result.current.openFile(file));
    expect(view.result.current.decks).toHaveLength(2);
    expect(view.result.current.active.slides[0].title).toBe('Edited');
    view.unmount();
    view = renderHook(() => useDeckLibrary(legacy));
    act(() => view.result.current.openFile({ ...file, slides: [{ ...file.slides[0], title: 'Changed on disk' }] }));
    expect(view.result.current.activeId).toBe(id);
    expect(view.result.current.active.name).toBe('Renamed');
    expect(view.result.current.active.slides[0].title).toBe('Edited');
    expect(view.result.current.decks).toHaveLength(2);
});

test('existing unlinked identical decks are reused, preferring the active copy', () => {
    const view = renderHook(() => useDeckLibrary(legacy));
    act(() => view.result.current.create({ ...legacy(), slides: file.slides }, file.name));
    act(() => view.result.current.create({ ...legacy(), slides: file.slides }, file.name));
    const activeId = view.result.current.activeId;
    act(() => view.result.current.openFile(file));
    expect(view.result.current.decks).toHaveLength(3);
    expect(view.result.current.activeId).toBe(activeId);
    expect(view.result.current.active.sourceFile).toBe(file.path);
});

test('explicit duplicates stay independent and files with the same display name stay distinct', () => {
    const view = renderHook(() => useDeckLibrary(legacy));
    act(() => view.result.current.openFile(file));
    const fileId = view.result.current.activeId;
    act(() => view.result.current.create(view.result.current.active));
    expect(view.result.current.active.sourceFile).toBeNull();
    act(() => view.result.current.openFile(file));
    expect(view.result.current.activeId).toBe(fileId);
    act(() => view.result.current.openFile({ ...file, path: 'other/demo.json' }));
    expect(view.result.current.activeId).not.toBe(fileId);
    expect(view.result.current.decks).toHaveLength(4);
});

test('an unrelated deck with the same name is never overwritten or linked', () => {
    const view = renderHook(() => useDeckLibrary(legacy));
    act(() => view.result.current.create({ ...legacy(), slides: [{ ...file.slides[0], notes: 'Different private notes' }] }, file.name));
    const originalId = view.result.current.activeId;
    act(() => view.result.current.openFile(file));
    expect(view.result.current.decks).toHaveLength(3);
    expect(view.result.current.decks.find(deck => deck.id === originalId).slides[0].notes).toBe('Different private notes');
});
