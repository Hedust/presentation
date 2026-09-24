import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { expect, test, vi } from 'vitest';
import PrintDeck from '../src/components/PrintDeck';

test('PDF pages omit private notes and keep interactive media inert', async () => {
    const print = vi.spyOn(window, 'print').mockImplementation(() => {});
    const slides = [
        {id:1,type:'text',title:'Public content',description:'Audience text',notes:'PRIVATE SECRET'},
        {id:2,type:'video',title:'Film',image:'movie.mp4',notes:'OTHER SECRET'},
        {id:3,type:'command',title:'Demo',command:'echo hello',notes:'MORE SECRET'},
    ];
    const {container} = render(<PrintDeck slides={slides} deckName="Export test" theme="studio" onClose={() => {}} />);
    expect(container.querySelectorAll('.print-slide')).toHaveLength(3);
    expect(container.textContent).not.toMatch(/SECRET/);
    expect(container.querySelector('video, iframe')).toBeNull();
    expect(screen.queryByRole('button',{name:/run command/i})).toBeNull();
    fireEvent.click(screen.getByRole('button',{name:'Print / Save PDF'}));
    await waitFor(() => expect(print).toHaveBeenCalledOnce());
});

test('closing the export view returns to the editor', () => {
    const close = vi.fn();
    render(<PrintDeck slides={[]} deckName="Empty" theme="studio" onClose={close} />);
    fireEvent.click(screen.getByRole('button',{name:'Back to editor'}));
    expect(close).toHaveBeenCalledOnce();
    expect(screen.getByRole('button',{name:'Print / Save PDF'}).disabled).toBe(true);
});

test('missing images are reported before printing and can be explicitly skipped', async () => {
    const print = vi.spyOn(window,'print').mockImplementation(() => {});
    render(<PrintDeck slides={[{id:1,type:'image',title:'Unavailable image',image:'/missing.png'}]} deckName="Missing media" theme="studio" onClose={() => {}} />);
    fireEvent.click(screen.getByRole('button',{name:'Print / Save PDF'}));
    await screen.findByRole('alert');
    expect(print).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole('button',{name:'Print without missing images'}));
    expect(print).toHaveBeenCalledOnce();
});
