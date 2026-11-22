import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { expect, test, vi } from 'vitest';
import App from '../src/App';

test('an intentionally empty deck survives reload', () => {
    localStorage.setItem('sunnyside-slides', '[]');
    render(<App />);
    expect(screen.queryByText('Forge a deck worthy of the crypt')).toBeNull();
    expect(JSON.parse(localStorage.getItem('sunnyside-slides'))).toEqual([]);
});

test('storage failure is visible and export remains available', async () => {
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => { throw new Error('Quota'); });
    vi.spyOn(console, 'error').mockImplementation(() => {});
    render(<App />);
    expect((await screen.findByRole('alert')).textContent).toMatch(/save|saved|storage/i);
    fireEvent.click(screen.getByRole('button', { name: 'File', exact: true }));
    expect(screen.getByRole('button', { name: 'Export JSON', exact: true }).disabled).toBe(false);
});

test('empty import is supported and the previous deck can be restored', async () => {
    localStorage.setItem('sunnyside-slides', JSON.stringify([{id:1,title:'Original slide',type:'text'}]));
    vi.spyOn(window, 'alert').mockImplementation(() => {});
    const { container } = render(<App />);
    fireEvent.change(container.querySelector('input[type=file]'), {target:{files:[new File(['[]'],'empty.json',{type:'application/json'})]}});
    await waitFor(() => expect(JSON.parse(localStorage.getItem('sunnyside-slides'))).toEqual([]));
    fireEvent.click(screen.getByRole('button', { name: /undo import/i }));
    await waitFor(() => expect(JSON.parse(localStorage.getItem('sunnyside-slides'))[0].title).toBe('Original slide'));
});

test('unreadable saved data is not overwritten with a default deck', () => {
    localStorage.setItem('sunnyside-slides','{broken-json');
    vi.spyOn(console,'error').mockImplementation(()=>{});
    render(<App />);
    expect(screen.getByRole('alert').textContent).toMatch(/could not be loaded/i);
    expect(localStorage.getItem('sunnyside-slides')).toBe('{broken-json');
});

test('import backup remains recoverable after remount', () => {
    localStorage.setItem('sunnyside-slides','[]');
    localStorage.setItem('deck-before-import',JSON.stringify([{id:1,type:'text',title:'Recoverable'}]));
    render(<App />);
    fireEvent.click(screen.getByRole('button',{name:'Undo import'}));
    expect(JSON.parse(localStorage.getItem('sunnyside-slides'))[0].title).toBe('Recoverable');
});
