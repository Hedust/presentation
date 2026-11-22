import { fireEvent, render, screen } from '@testing-library/react';
import { expect, test, vi } from 'vitest';
import SlideContent from '../src/components/SlideContent';

const slide = { id: 1, type: 'text', title: 'Old title', description: 'Some **bold** text' };

test('without edit, slide text is plain content', () => {
    const { container } = render(<SlideContent currentSlide={slide} />);
    expect(container.querySelector('[contenteditable]')).toBeNull();
    expect(screen.getByRole('heading', { name: 'Old title' })).toBeTruthy();
});

test('the title and text typed on the slide are reported as the slide fields', () => {
    const onChange = vi.fn();
    const { container } = render(<SlideContent currentSlide={slide} edit={{ onChange, onEndEdit: () => {} }} />);
    const title = screen.getByRole('heading', { name: 'Old title' });
    title.textContent = 'New title';
    fireEvent.input(title);
    const text = screen.getByRole('textbox', { name: 'Description on the slide' });
    expect(text.querySelector('strong').textContent).toBe('bold');
    text.innerHTML = '<p>Some <strong>bold</strong> text and <i>more</i></p><ul><li>item</li></ul>';
    fireEvent.input(text);
    expect(onChange.mock.calls).toEqual([['title', 'New title'], ['description', 'Some **bold** text and _more_\n\n- item']]);
    expect(container.querySelectorAll('[contenteditable]')).toHaveLength(2);
});

test('text changed elsewhere replaces what the slide shows', () => {
    const edit = { onChange: () => {}, onEndEdit: () => {} };
    const view = render(<SlideContent currentSlide={slide} edit={edit} />);
    view.rerender(<SlideContent currentSlide={{ ...slide, title: 'From the file', description: 'Updated' }} edit={edit} />);
    expect(screen.getByRole('heading', { name: 'From the file' })).toBeTruthy();
    expect(screen.getByRole('textbox', { name: 'Description on the slide' }).textContent.trim()).toBe('Updated');
});
