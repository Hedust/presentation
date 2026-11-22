import { act, fireEvent, render, screen } from '@testing-library/react';
import { expect, test, vi } from 'vitest';
import SlideContent from '../src/components/SlideContent';
import SlideInspector from '../src/components/SlideInspector';
import SlideNavigator from '../src/components/SlideNavigator';
import SlidePreview from '../src/components/SlidePreview';
import SlideToolbar from '../src/components/SlideToolbar';
import { normalizeSlide } from '../src/utils/slideSchema';

test('diagram layout survives import and renders caption separately from an uncropped image', () => {
    const slide=normalizeSlide({id:9,type:'image',layout:'diagram',title:'Package flow',image:'/media/flow.svg',description:'Package lists, not upgrades',notes:'Private'});
    expect(slide.layout).toBe('diagram');
    const {container}=render(<SlideContent currentSlide={slide} staticMedia />);
    expect(container.querySelector('.present-diagram-image')?.getAttribute('src')).toBe('/media/flow.svg');
    expect(screen.getByText('Package lists, not upgrades')).toBeTruthy();
    expect(screen.queryByText('Private')).toBeNull();
});

test('comparison displays both markdown columns but never private notes', () => {
    render(<SlideContent currentSlide={{ type: 'text', layout: 'comparison', title: 'Before', description: '**First**', secondaryTitle: 'After', secondaryText: '**Second**', notes: 'Secret' }} />);
    expect(screen.getByRole('heading', { name: 'After' })).toBeTruthy();
    expect(screen.getByText('Second').tagName).toBe('STRONG');
    expect(screen.queryByText('Secret')).toBeNull();
});

test('explained code retains code and explanation in static output', () => {
    const { container } = render(<SlideContent staticMedia currentSlide={{ type: 'code', layout: 'code-explained', title: 'Example', code: 'echo hello', secondaryTitle: 'Why', secondaryText: 'Prints a greeting' }} />);
    expect(screen.getByText('Prints a greeting')).toBeTruthy();
    expect(container.querySelector('pre').textContent).toBe('echo hello');
});

test('static video output avoids a video element and keeps its title', () => {
    const { container } = render(<SlideContent staticMedia currentSlide={{ type: 'video', title: 'Demo clip', image: '/clip.mp4' }} />);
    expect(container.querySelector('video')).toBeNull();
    expect(screen.getByRole('heading', { name: 'Demo clip' })).toBeTruthy();
});

test('layout selection changes only layout and reveals existing secondary content', () => {
    const onChange = vi.fn();
    const slide = { type: 'text', layout: 'comparison', secondaryText: 'Keep me' };
    render(<><SlideToolbar slide={slide} onChange={onChange} index={0} count={1} /><SlideInspector slide={slide} onChange={onChange} /></>);
    expect(screen.getByRole('textbox', { name: 'Second column text' }).value).toBe('Keep me');
    fireEvent.change(screen.getByRole('combobox', { name: 'Layout' }), { target: { value: 'title' } });
    expect(onChange.mock.calls).toEqual([['layout', 'title']]);
    expect(screen.queryByRole('option', { name: 'Full image' })).toBeNull();
});

test('navigator uses shared comparison rendering without nesting interactive elements in selection buttons', () => {
    const { container } = render(<SlideNavigator slides={[{ id: 1, type: 'text', title: 'Compare', layout: 'comparison', secondaryTitle: 'Visible detail', description: '[Link](https://example.com)' }]} selectedId={1} onSelect={() => {}} onReorder={() => {}} />);
    expect(container.querySelector('[inert]').textContent).toContain('Visible detail');
    expect(screen.getByRole('button', { name: 'Select slide 1: Compare' }).querySelector('a, video, button, input')).toBeNull();
});

test('offscreen thumbnails defer content until intersection', () => {
    let reveal;
    vi.stubGlobal('IntersectionObserver', class { constructor(callback) { reveal = callback; } observe() {} disconnect() {} });
    const { container } = render(<SlidePreview compact slide={{ id: 1, type: 'text', title: 'Deferred' }} />);
    expect(container.querySelector('h1')).toBeNull();
    act(() => reveal([{ isIntersecting: true }]));
    expect(container.querySelector('h1').textContent).toBe('Deferred');
});

test('preview reports measured overflow even with short content', () => {
    let resize;
    vi.stubGlobal('ResizeObserver', class { constructor(callback) { resize = callback; } observe() {} disconnect() {} });
    const { container } = render(<SlidePreview slide={{ id: 1, type: 'text', title: 'Short' }} />);
    const title = container.querySelector('h1');
    Object.defineProperties(title, { clientWidth: { value: 100 }, scrollWidth: { value: 200 } });
    act(() => resize([{ contentRect: { width: 640 } }]));
    expect(screen.getByRole('status').textContent).toMatch(/overflow/i);
});

test('visible font descenders alone do not trigger an overflow warning', () => {
    let resize;
    vi.stubGlobal('ResizeObserver', class { constructor(callback) { resize = callback; } observe() {} disconnect() {} });
    const { container } = render(<SlidePreview slide={{id:1,type:'text',title:'After'}} />);
    const title = container.querySelector('h1');
    Object.defineProperties(title, {clientHeight:{value:53},scrollHeight:{value:56}});
    act(() => resize());
    expect(screen.queryByRole('status')).toBeNull();
});
