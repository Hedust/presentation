import { act, fireEvent, render, renderHook, screen } from '@testing-library/react';
import { expect, test } from 'vitest';
import { useDeckLibrary } from '../src/utils/useDeckLibrary';
import App from '../src/App';

const legacy = () => ({ name: 'Original', slides: [], theme: 'studio', transitionMode: 'quick', presenterMinutes: 5, importBackup: null });

test('deletion and undo survive reload and preserve content, settings and unrelated edits', () => {
    let view = renderHook(() => useDeckLibrary(legacy));
    const firstId = view.result.current.activeId;
    act(() => view.result.current.openFile({ path: 'demo.json', name: 'Demo', slides: [{ id: 1, type: 'text', title: 'Demo', notes: 'Private notes' }] }));
    const deletedId = view.result.current.activeId;
    act(() => view.result.current.update(deletedId, { presenterMinutes: 12, importBackup: view.result.current.active.slides }));
    const original = { ...view.result.current.active };
    delete original.blocked;
    delete original.error;
    act(() => view.result.current.remove(deletedId));
    expect(view.result.current.decks).toHaveLength(1);
    expect(view.result.current.activeId).toBe(firstId);
    act(() => view.result.current.update(firstId, { name: 'Keep this edit' }));
    view.unmount();
    view = renderHook(() => useDeckLibrary(legacy));
    expect(view.result.current.deletedDecks).toHaveLength(1);
    act(() => view.result.current.undoDelete());
    expect(view.result.current.active).toEqual(original);
    expect(view.result.current.decks[0].name).toBe('Keep this edit');
    expect(view.result.current.deletedDecks).toHaveLength(0);
});

test('multiple deletions undo in reverse order without switching an unaffected active deck', () => {
    const view = renderHook(() => useDeckLibrary(legacy));
    const firstId = view.result.current.activeId;
    act(() => view.result.current.create());
    const secondId = view.result.current.activeId;
    act(() => view.result.current.create());
    const thirdId = view.result.current.activeId;
    act(() => view.result.current.remove(firstId));
    expect(view.result.current.activeId).toBe(thirdId);
    act(() => view.result.current.remove(secondId));
    act(() => view.result.current.undoDelete());
    act(() => view.result.current.undoDelete());
    expect(view.result.current.decks.map(deck => deck.id)).toEqual([firstId, secondId, thirdId]);
});

test('deleting the last deck opens a blank presentation and leaves the original recoverable', () => {
    const view = renderHook(() => useDeckLibrary(legacy));
    const id = view.result.current.activeId;
    act(() => view.result.current.remove(id));
    expect(view.result.current.active.slides).toEqual([]);
    expect(view.result.current.activeId).not.toBe(id);
    act(() => view.result.current.undoDelete());
    expect(view.result.current.activeId).toBe(id);
});

test('undo after reopening a deleted file preserves both copies and a single source link', () => {
    const view = renderHook(() => useDeckLibrary(legacy));
    const file = { path: 'demo.json', name: 'Demo', slides: [] };
    act(() => view.result.current.openFile(file));
    const id = view.result.current.activeId;
    act(() => view.result.current.update(id, { name: 'Edited copy' }));
    act(() => view.result.current.remove(id));
    act(() => view.result.current.openFile(file));
    const reopenedId = view.result.current.activeId;
    act(() => view.result.current.undoDelete());
    expect(view.result.current.active.name).toBe('Edited copy');
    expect(view.result.current.active.sourceFile).toBeNull();
    act(() => view.result.current.openFile(file));
    expect(view.result.current.activeId).toBe(reopenedId);
});

test('deletion cannot bypass damaged storage protection', () => {
    localStorage.setItem('presentation-library', '{damaged');
    const view = renderHook(() => useDeckLibrary(legacy));
    const id = view.result.current.activeId;
    act(() => view.result.current.remove(id));
    expect(view.result.current.activeId).toBe(id);
    expect(localStorage.getItem('presentation-library')).toBe('{damaged');
});

test('the library exposes delete and undo and restores presenter notes', () => {
    localStorage.setItem('deck-name', 'Delete test');
    localStorage.setItem('sunnyside-slides', JSON.stringify([{ id: 1, type: 'text', title: 'Keep me', notes: 'Keep my notes' }]));
    render(<App />);
    fireEvent.click(screen.getByRole('button', { name: /^File/ }));
    fireEvent.click(screen.getByRole('button', { name: 'Presentations', exact: true }));
    fireEvent.click(screen.getByRole('button', { name: 'Delete Delete test', exact: true }));
    expect(screen.queryByRole('button', { name: 'Open Delete test', exact: true })).toBeNull();
    const undo = screen.getByRole('button', { name: 'Undo deletion', exact: true });
    expect(document.activeElement).toBe(undo);
    fireEvent.click(undo);
    fireEvent.click(screen.getByRole('button', { name: 'Open Delete test', exact: true }));
    expect(screen.getByRole('textbox', { name: 'Presenter notes' }).value).toBe('Keep my notes');
});
