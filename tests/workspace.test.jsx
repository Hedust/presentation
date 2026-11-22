import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { expect, test, vi } from 'vitest';
import App from '../src/App';

const seed = () => localStorage.setItem('sunnyside-slides', JSON.stringify([
    { id: 1, title: 'Opening', type: 'text', description: '**Welcome**', notes: 'Private opening notes' },
    { id: 2, title: 'Demo', type: 'command', command: 'node demo.js', cwd: '/demo', appUrl: 'http://localhost:3000', terminal: true },
]));
const saved = () => JSON.parse(localStorage.getItem('sunnyside-slides'));

test('inline edits update the preview and storage, with grouped undo and redo', async () => {
    seed(); render(<App />);
    const title = screen.getByRole('textbox', { name: 'Title', exact: true });
    fireEvent.change(title, { target: { value: 'Opening revised' } });
    fireEvent.change(title, { target: { value: 'Opening final' } });
    expect(saved()[0].title).toBe('Opening final');
    await waitFor(() => expect(within(screen.getByRole('region', { name: 'Slide preview' })).getByRole('heading', { name: 'Opening final' })).toBeTruthy());
    fireEvent.click(screen.getByRole('button', { name: 'Undo', exact: true }));
    expect(saved()[0].title).toBe('Opening');
    fireEvent.click(screen.getByRole('button', { name: 'Redo', exact: true }));
    expect(saved()[0].title).toBe('Opening final');
});

test('duplicate preserves command settings and undo restores a deleted slide', () => {
    seed(); render(<App />);
    fireEvent.click(screen.getByRole('button', { name: 'Select slide 2: Demo' }));
    fireEvent.click(screen.getByRole('button', { name: 'Duplicate slide' }));
    expect(saved()).toHaveLength(3);
    expect(saved()[2]).toMatchObject({ title: 'Demo copy', command: 'node demo.js', cwd: '/demo', appUrl: 'http://localhost:3000', terminal: true });
    expect(new Set(saved().map(s => s.id)).size).toBe(3);
    fireEvent.click(screen.getByRole('button', { name: 'Delete slide', exact: true }));
    expect(saved()).toHaveLength(2);
    fireEvent.click(screen.getByRole('button', { name: 'Undo', exact: true }));
    expect(saved()[2].title).toBe('Demo copy');
});

test('keyboard undo preserves native input history and works outside text fields', () => {
    seed(); render(<App />);
    fireEvent.click(screen.getByRole('button', { name: 'Duplicate slide' }));
    fireEvent.keyDown(screen.getByRole('textbox', { name: 'Title', exact: true }), { key: 'z', ctrlKey: true });
    expect(saved()).toHaveLength(3);
    fireEvent.keyDown(window, { key: 'z', ctrlKey: true });
    expect(saved()).toHaveLength(2);
    fireEvent.keyDown(window, { key: 'z', ctrlKey: true, shiftKey: true });
    expect(saved()).toHaveLength(3);
});

test('reordering preserves selection and can be undone', () => {
    seed(); render(<App />);
    fireEvent.click(screen.getByRole('button', { name: 'Move slide down' }));
    expect(saved().map(s => s.title)).toEqual(['Demo', 'Opening']);
    expect(screen.getByRole('textbox', { name: 'Title', exact: true }).value).toBe('Opening');
    fireEvent.click(screen.getByRole('button', { name: 'Undo', exact: true }));
    expect(saved().map(s => s.title)).toEqual(['Opening', 'Demo']);
});

test('presentation starts at the selected slide, with no command execution in preview', async () => {
    seed(); const fetchSpy = vi.spyOn(globalThis, 'fetch'); render(<App />);
    // The editor may look at the decks folder; the command slide must not run.
    const commandCalls = () => fetchSpy.mock.calls.filter(([url]) => !String(url).startsWith('/decks/'));
    fireEvent.click(screen.getByRole('button', { name: 'Select slide 2: Demo' }));
    expect(commandCalls()).toEqual([]);
    fireEvent.click(screen.getByRole('button', { name: 'Present from here' }));
    // PresentationMode is lazy-loaded; cold transforms can exceed the default 1s.
    expect(await screen.findByRole('heading', { name: 'Demo' }, { timeout: 10000 })).toBeTruthy();
    expect(screen.queryByRole('heading', { name: 'Opening', exact: true })).toBeNull();
    expect(commandCalls()).toEqual([]);
}, 15000);

test('new slides recover from an empty deck and a fresh edit clears redo', () => {
    localStorage.setItem('sunnyside-slides', '[]'); render(<App />);
    fireEvent.click(screen.getByRole('button', { name: 'New Slide' }));
    expect(saved()).toHaveLength(1);
    fireEvent.click(screen.getByRole('button', { name: 'Undo', exact: true }));
    expect(saved()).toEqual([]);
    fireEvent.click(screen.getByRole('button', { name: 'New Slide' }));
    expect(screen.getByRole('button', { name: 'Redo', exact: true }).disabled).toBe(true);
});
