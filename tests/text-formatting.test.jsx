import { fireEvent, render, screen, within } from '@testing-library/react';
import { useState } from 'react';
import { expect, test, vi } from 'vitest';
import PresentationMode from '../src/components/PresentationMode';
import PrintDeck from '../src/components/PrintDeck';
import NotesDock from '../src/components/NotesDock';
import SlideInspector from '../src/components/SlideInspector';
import SlideToolbar from '../src/components/SlideToolbar';
import SlidePreview from '../src/components/SlidePreview';
import { normalizeSlide } from '../src/utils/slideSchema';

const formatted = normalizeSlide({ id: 1, type: 'text', title: 'Styled', description: 'Body text', titleSize: 'xlarge', textSize: 'small', textAlign: 'justify' });
const scale = (frame, name) => parseFloat(frame.style.getPropertyValue(name));

test.each([
    ['presentation stage', () => render(<PresentationMode slides={[formatted]} transitionMode="instant" onExit={() => {}} />), '.presentation-content'],
    ['editor preview', () => render(<SlidePreview slide={formatted} />), '.slide-preview-canvas'],
    ['PDF page', () => render(<PrintDeck slides={[formatted]} deckName="Deck" theme="studio" onClose={() => {}} />), '.slide-preview-canvas'],
])('the %s applies the slide title size, text size and alignment', (_, renderView, selector) => {
    const frame = renderView().container.querySelector(selector);
    expect(scale(frame, '--slide-title-scale')).toBeGreaterThan(1);
    expect(scale(frame, '--slide-text-scale')).toBeLessThan(1);
    expect(frame.classList.contains('slide-align-justify')).toBe(true);
});

test('slides without body text ignore leftover text settings but keep their title size', () => {
    const command = normalizeSlide({ id: 3, type: 'command', title: 'Run it', description: 'Hidden in the preview', titleSize: 'large', textSize: 'xlarge', textAlign: 'right' });
    const frame = render(<SlidePreview slide={command} />).container.querySelector('.slide-preview-canvas');
    expect(scale(frame, '--slide-title-scale')).toBeGreaterThan(1);
    expect(frame.style.getPropertyValue('--slide-text-scale') || '1').toBe('1');
    expect(frame.classList.contains('slide-align-right')).toBe(false);
});

test('unformatted slides keep the theme sizes and layout alignment', () => {
    const frame = render(<SlidePreview slide={normalizeSlide({ id: 2, type: 'image', layout: 'split', title: 'Plain' })} />).container.querySelector('.slide-preview-canvas');
    expect(frame.style.getPropertyValue('--slide-title-scale') || '1').toBe('1');
    expect(frame.style.getPropertyValue('--slide-text-scale') || '1').toBe('1');
    expect([...frame.classList].filter(name => name.startsWith('slide-align'))).toEqual([]);
});

// The selected slide's editing surface: tools above it, content beside it, notes below it.
const SlideEditor = props => <><SlideToolbar {...props} index={0} count={1} /><SlideInspector {...props} /><NotesDock {...props} /></>;
const inspect = (slide, onChange = () => {}) => render(<SlideEditor slide={normalizeSlide(slide)} onChange={onChange} />);

test('title and text size show the slide values and change only their own field', () => {
    const onChange = vi.fn();
    inspect({ type: 'text', titleSize: 'large' }, onChange);
    expect(screen.getByRole('combobox', { name: 'Title size' }).value).toBe('large');
    expect(screen.getByRole('combobox', { name: 'Text size' }).value).toBe('normal');
    fireEvent.change(screen.getByRole('combobox', { name: 'Text size' }), { target: { value: 'xlarge' } });
    expect(onChange.mock.calls).toEqual([['textSize', 'xlarge']]);
});

test('alignment shows the current choice and switches to another', () => {
    const onChange = vi.fn();
    inspect({ type: 'image', layout: 'split', textAlign: 'center' }, onChange);
    expect(screen.getByRole('radio', { name: 'Align center' }).checked).toBe(true);
    fireEvent.click(screen.getByRole('radio', { name: 'Justify' }));
    expect(onChange.mock.calls).toEqual([['textAlign', 'justify']]);
});

test.each([
    ['text', 'comparison', true],
    ['link', 'standard', true],
    ['image', 'diagram', true],
    ['code', 'code-explained', true],
    ['code', 'standard', false],
    ['video', 'standard', false],
    ['command', 'standard', false],
])('%s slides with the %s layout offer text size and alignment: %s', (type, layout, offered) => {
    inspect({ type, layout });
    expect(screen.getByRole('combobox', { name: 'Title size' })).toBeTruthy();
    expect(screen.queryByRole('combobox', { name: 'Text size' }) !== null).toBe(offered);
    expect(screen.queryByRole('group', { name: 'Alignment' }) !== null).toBe(offered);
});

function EditableInspector({ slide: initial }) {
    const [slide, setSlide] = useState(() => normalizeSlide(initial));
    return <SlideEditor slide={slide} onChange={(name, value) => setSlide(current => ({ ...current, [name]: value }))} />;
}

test('a formatting button changes the selected text of its own field and keeps it selected', () => {
    render(<EditableInspector slide={{ type: 'text', layout: 'comparison', description: 'first column', secondaryText: 'make it bold' }} />);
    const field = screen.getByRole('textbox', { name: 'Second column text' });
    field.setSelectionRange(8, 12);
    fireEvent.click(within(screen.getByRole('group', { name: 'Second column text formatting' })).getByRole('button', { name: 'Bold' }));
    expect(field.value).toBe('make it **bold**');
    expect(field.value.slice(field.selectionStart, field.selectionEnd)).toBe('bold');
    expect(screen.getByRole('textbox', { name: 'Description' }).value).toBe('first column');
});

test('Ctrl+B and Ctrl+I format the selection in presenter notes', () => {
    render(<EditableInspector slide={{ type: 'text', notes: 'key point' }} />);
    const notes = screen.getByRole('textbox', { name: 'Presenter notes' });
    notes.setSelectionRange(0, 3);
    fireEvent.keyDown(notes, { key: 'b', ctrlKey: true });
    expect(notes.value).toBe('**key** point');
    fireEvent.keyDown(notes, { key: 'i', ctrlKey: true });
    expect(notes.value).toBe('**_key_** point');
});
