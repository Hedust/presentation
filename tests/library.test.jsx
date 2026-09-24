import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { expect, test, vi } from 'vitest';
import App from '../src/App';

const openLibrary = () => {
    fireEvent.click(screen.getByRole('button', { name: /^File/ }));
    fireEvent.click(screen.getByRole('button', { name: 'Presentations', exact: true }));
};

test('creating and switching decks preserves separate slide content across reload', () => {
    localStorage.setItem('sunnyside-slides', JSON.stringify([{id:1,title:'Original',type:'text'}]));
    localStorage.setItem('deck-name', 'First deck');
    const view = render(<App />);
    openLibrary();
    fireEvent.click(screen.getByRole('button', { name: 'New presentation', exact: true }));
    fireEvent.change(screen.getByRole('textbox', { name: 'Presentation name' }), {target:{value:'Second deck'}});
    fireEvent.click(screen.getByRole('button', { name: 'New Slide', exact: true }));
    fireEvent.change(screen.getByRole('textbox', { name: 'Title', exact: true }), {target:{value:'Second content'}});
    openLibrary(); fireEvent.click(screen.getByRole('button', { name: 'Open First deck', exact: true }));
    expect(screen.getByRole('textbox', {name:'Title',exact:true}).value).toBe('Original');
    expect(screen.getByRole('button', {name:'Undo',exact:true}).disabled).toBe(true);
    view.unmount(); render(<App />);
    openLibrary(); fireEvent.click(screen.getByRole('button', { name: 'Open Second deck', exact: true }));
    expect(screen.getByRole('textbox', {name:'Title',exact:true}).value).toBe('Second content');
});

test('import backups belong to their deck, not the last opened presentation', async () => {
    localStorage.setItem('sunnyside-slides', JSON.stringify([{id:1,title:'Before import',type:'text'}]));
    localStorage.setItem('deck-name','First');
    const {container} = render(<App />);
    fireEvent.change(container.querySelector('input[type=file]'), {target:{files:[new File(['[]'],'empty.json',{type:'application/json'})]}});
    await waitFor(() => expect(screen.getByRole('button',{name:'Undo import'})).toBeTruthy());
    openLibrary(); fireEvent.click(screen.getByRole('button',{name:'New presentation',exact:true}));
    expect(screen.queryByRole('button',{name:'Undo import'})).toBeNull();
    openLibrary(); fireEvent.click(screen.getByRole('button',{name:'Open First',exact:true}));
    fireEvent.click(screen.getByRole('button',{name:'Undo import'}));
    expect(screen.getByRole('textbox',{name:'Title',exact:true}).value).toBe('Before import');
});

test('malformed library data is preserved and reported', () => {
    localStorage.setItem('presentation-library', '{unreadable');
    render(<App />);
    expect(screen.getByRole('alert').textContent).toMatch(/library.*load|load.*library/i);
    expect(localStorage.getItem('presentation-library')).toBe('{unreadable');
});

test('a failed library write remains visible when changing the active deck', () => {
    localStorage.setItem('sunnyside-slides','[]');
    const original = Storage.prototype.setItem;
    vi.spyOn(Storage.prototype,'setItem').mockImplementation(function(key,value){
        if (key === 'presentation-library') throw new Error('Quota exceeded');
        return original.call(this,key,value);
    });
    render(<App />);
    expect(screen.getByRole('alert').textContent).toMatch(/library.*sav|sav.*library/i);
    fireEvent.change(screen.getByRole('textbox',{name:'Presentation name'}),{target:{value:'Unsaved deck'}});
    fireEvent.click(screen.getByRole('button',{name:'New Slide',exact:true}));
    fireEvent.change(screen.getByRole('textbox',{name:'Title',exact:true}),{target:{value:'Keep in memory'}});
    openLibrary(); fireEvent.click(screen.getByRole('button',{name:'New presentation',exact:true}));
    expect(screen.getByRole('alert').textContent).toMatch(/library.*sav|sav.*library/i);
    openLibrary(); fireEvent.click(screen.getByRole('button',{name:'Open Unsaved deck',exact:true}));
    expect(screen.getByRole('textbox',{name:'Title',exact:true}).value).toBe('Keep in memory');
});

test('a damaged legacy deck remains protected even when a new deck is created', () => {
    localStorage.setItem('sunnyside-slides','{damaged');
    render(<App />);
    openLibrary(); fireEvent.click(screen.getByRole('button',{name:'New presentation',exact:true}));
    expect(screen.getByRole('alert').textContent).toMatch(/load|saved/i);
    expect(localStorage.getItem('sunnyside-slides')).toBe('{damaged');
});

test('duplicating a presentation preserves layouts and settings with independent editing', () => {
    localStorage.setItem('deck-name','Original deck');
    localStorage.setItem('sunnyside-slides',JSON.stringify([{id:1,type:'text',layout:'comparison',title:'Before',secondaryTitle:'After',secondaryText:'Kept',notes:'Private'}]));
    render(<App />);
    fireEvent.click(screen.getByRole('button',{name:'Settings',exact:true}));
    fireEvent.change(screen.getByRole('spinbutton',{name:'Target duration (minutes)'}),{target:{value:'12'}});
    fireEvent.click(screen.getByRole('button',{name:'Settings',exact:true}));
    openLibrary(); fireEvent.click(screen.getByRole('button',{name:'Duplicate Original deck',exact:true}));
    expect(screen.getByRole('textbox',{name:'Second column text'}).value).toBe('Kept');
    expect(screen.getByRole('textbox',{name:'Presenter notes'}).value).toBe('Private');
    fireEvent.change(screen.getByRole('textbox',{name:'Second column text'}),{target:{value:'Changed copy'}});
    fireEvent.click(screen.getByRole('button',{name:'Settings',exact:true}));
    expect(screen.getByRole('spinbutton',{name:'Target duration (minutes)'}).value).toBe('12');
    fireEvent.click(screen.getByRole('button',{name:'Settings',exact:true}));
    openLibrary(); fireEvent.click(screen.getByRole('button',{name:'Open Original deck',exact:true}));
    expect(screen.getByRole('textbox',{name:'Second column text'}).value).toBe('Kept');
});
