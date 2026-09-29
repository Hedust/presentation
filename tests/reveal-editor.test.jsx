import { fireEvent, render, screen, within } from '@testing-library/react';
import { expect, test } from 'vitest';
import App from '../src/App';

test('reveal and per-slide timing are editable, saved across reload and previewable', () => {
    localStorage.setItem('sunnyside-slides', JSON.stringify([{ id: 1, type: 'text', title: 'Plan', description: '- One\n- Two' }]));
    let view = render(<App />);
    fireEvent.click(screen.getByRole('checkbox', { name: 'Reveal content step by step' }));
    fireEvent.change(screen.getByRole('spinbutton', { name: 'Planned time (seconds)' }), { target: { value: '45' } });
    fireEvent.click(screen.getByRole('checkbox', { name: 'Preview steps' }));
    const preview = within(screen.getByRole('region', { name: 'Slide preview' }));
    expect(preview.queryAllByRole('listitem')).toHaveLength(0);
    fireEvent.click(screen.getByRole('button', { name: 'Preview next step' }));
    expect(preview.getAllByRole('listitem')).toHaveLength(1);
    view.unmount();
    view = render(<App />);
    expect(screen.getByRole('checkbox', { name: 'Reveal content step by step' }).checked).toBe(true);
    expect(screen.getByRole('spinbutton', { name: 'Planned time (seconds)' }).value).toBe('45');
});

test('image stages can be added, reordered and removed without changing the original image', () => {
    localStorage.setItem('sunnyside-slides', JSON.stringify([{ id: 1, type: 'image', title: 'Diagram', image: '/media/start.svg', reveal: true }]));
    render(<App />);
    fireEvent.click(screen.getByRole('button', { name: 'Add image step' }));
    fireEvent.change(screen.getByRole('textbox', { name: 'Step 1 image URL' }), { target: { value: '/media/a.svg' } });
    fireEvent.click(screen.getByRole('button', { name: 'Add image step' }));
    fireEvent.change(screen.getByRole('textbox', { name: 'Step 2 image URL' }), { target: { value: '/media/b.svg' } });
    fireEvent.click(screen.getByRole('button', { name: 'Move image step 2 up' }));
    expect(screen.getByRole('textbox', { name: 'Step 1 image URL' }).value).toBe('/media/b.svg');
    fireEvent.click(screen.getByRole('button', { name: 'Remove image step 2' }));
    expect(screen.queryByRole('textbox', { name: 'Step 2 image URL' })).toBeNull();
    expect(screen.getByRole('textbox', { name: 'Image URL', exact: true }).value).toBe('/media/start.svg');
});
