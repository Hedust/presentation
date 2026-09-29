import { act, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { beforeAll, expect, test, vi } from 'vitest';
import PresentationMode from '../src/components/PresentationMode';
import SlideContent from '../src/components/SlideContent';
import { normalizeSlide } from '../src/utils/slideSchema';

// Code slides load CodeBlock lazily. Compiling it (with react-syntax-highlighter)
// took 5-13 s on a busy machine, which made the timed wait below flaky; load it
// up front so that wait only covers rendering.
beforeAll(() => import('../src/components/CodeBlock'), 60000);

const sequence = [
    { id: 1, type: 'text', title: 'Steps', description: '- First point\n- Second point', reveal: true },
    { id: 2, type: 'text', title: 'Next slide' },
];

test('forward/back navigation reveals bullets before changing slide and restores the preceding final step', () => {
    const { container } = render(<PresentationMode slides={sequence} transitionMode="instant" onExit={() => {}} />);
    expect(screen.queryAllByRole('listitem')).toHaveLength(0);
    fireEvent.keyDown(window, { key: 'ArrowRight' });
    expect(screen.getAllByRole('listitem')).toHaveLength(1);
    expect(screen.getByRole('heading', { name: 'Steps' })).toBeTruthy();
    fireEvent.keyDown(window, { key: ' ' });
    expect(screen.getAllByRole('listitem')).toHaveLength(2);
    fireEvent.keyDown(window, { key: 'ArrowLeft' });
    expect(screen.getAllByRole('listitem')).toHaveLength(1);
    fireEvent.keyDown(window, { key: 'ArrowRight' });
    fireEvent.keyDown(window, { key: 'ArrowRight' });
    expect(screen.getByRole('heading', { name: 'Next slide' })).toBeTruthy();
    fireEvent.keyDown(window, { key: 'ArrowLeft' });
    expect(screen.getAllByRole('listitem')).toHaveLength(2);
    expect(container.querySelector('.slide-wipe')).toBeNull();
});

test('stepping through a deck does not re-register the keyboard listener', () => {
    const addListener = vi.spyOn(window, 'addEventListener');
    const keydownListeners = () => addListener.mock.calls.filter(([type]) => type === 'keydown').length;
    render(<PresentationMode slides={sequence} transitionMode="instant" onExit={() => {}} />);
    const registered = keydownListeners();
    fireEvent.keyDown(window, { key: 'ArrowRight' });
    fireEvent.keyDown(window, { key: 'ArrowRight' });
    fireEvent.keyDown(window, { key: 'ArrowRight' });
    expect(screen.getByRole('heading', { name: 'Next slide' })).toBeTruthy();
    expect(keydownListeners()).toBe(registered);
});

test('a single slide can advance and undo all its reveal steps without leaving', () => {
    render(<PresentationMode slides={[sequence[0]]} transitionMode="instant" onExit={() => {}} />);
    fireEvent.click(screen.getByRole('button', { name: 'Next step' }));
    fireEvent.click(screen.getByRole('button', { name: 'Next step' }));
    expect(screen.getByRole('button', { name: 'Next slide' }).disabled).toBe(true);
    fireEvent.click(screen.getByRole('button', { name: 'Previous step' }));
    expect(screen.getAllByRole('listitem')).toHaveLength(1);
});

test('comparison columns reveal in reading order and print/default rendering contains everything', () => {
    const slide = { ...sequence[0], layout: 'comparison', description: '- Left', secondaryTitle: 'Right title', secondaryText: '- Right' };
    const view = render(<SlideContent currentSlide={slide} revealStep={1} />);
    expect(screen.getAllByRole('listitem')).toHaveLength(1);
    expect(screen.queryByRole('heading', { name: 'Right title' })).toBeNull();
    view.rerender(<SlideContent currentSlide={slide} staticMedia />);
    expect(screen.getAllByRole('listitem')).toHaveLength(2);
    expect(screen.getByRole('heading', { name: 'Right title' })).toBeTruthy();
});

test('a comparison heading without body text remains reachable as a step', () => {
    render(<PresentationMode slides={[{ ...sequence[0], layout: 'comparison', description: '', secondaryTitle: 'Right title', secondaryText: '' }]} transitionMode="instant" onExit={() => {}} />);
    fireEvent.keyDown(window, { key: 'ArrowRight' });
    expect(screen.getByRole('heading', { name: 'Right title' })).toBeTruthy();
});

test('clicking revealed content advances while interactive links keep their own action', () => {
    render(<PresentationMode slides={[{ ...sequence[0], type: 'link', href: 'https://example.com', linkText: 'Reference' }]} transitionMode="instant" onExit={() => {}} />);
    fireEvent.click(screen.getByRole('heading', { name: 'Steps' }));
    expect(screen.getAllByRole('listitem')).toHaveLength(1);
    fireEvent.click(screen.getByRole('link', { name: 'Reference' }));
    expect(screen.getAllByRole('listitem')).toHaveLength(1);
});

test('image stages step forward/back while the complete view shows the final diagram', () => {
    const slide = { id: 3, type: 'image', title: 'Diagram', layout: 'diagram', image: '/media/start.svg', reveal: true, imageSteps: ['/media/middle.svg', '/media/end.svg'] };
    const view = render(<PresentationMode slides={[slide]} transitionMode="instant" onExit={() => {}} />);
    expect(screen.getByRole('img').getAttribute('src')).toBe('/media/start.svg');
    fireEvent.click(screen.getByRole('img'));
    expect(screen.getByRole('img').getAttribute('src')).toBe('/media/middle.svg');
    fireEvent.keyDown(window, { key: 'ArrowLeft' });
    expect(screen.getByRole('img').getAttribute('src')).toBe('/media/start.svg');
    view.unmount();
    render(<SlideContent currentSlide={slide} staticMedia />);
    expect(screen.getByRole('img').getAttribute('src')).toBe('/media/end.svg');
});

test('code groups preserve line positions and reveal any trailing lines', async () => {
    const slide = { id: 4, type: 'code', title: 'Code', code: 'const a = 1;\nconst b = 2;\nconsole.log(a + b);', reveal: true, codeStepEnds: '2' };
    const { container } = render(<PresentationMode slides={[slide]} transitionMode="instant" onExit={() => {}} />);
    await waitFor(() => expect(container.querySelectorAll('[data-code-line]')).toHaveLength(3), { timeout: 5000 });
    expect(container.querySelectorAll('[data-code-line][aria-hidden="true"]')).toHaveLength(3);
    fireEvent.keyDown(window, { key: 'ArrowRight' });
    expect(container.querySelectorAll('[data-code-line][aria-hidden="true"]')).toHaveLength(1);
    fireEvent.keyDown(window, { key: 'ArrowRight' });
    expect(container.querySelectorAll('[data-code-line][aria-hidden="true"]')).toHaveLength(0);
});

test('new settings round-trip through normalization and invalid data gets safe defaults', () => {
    const settings = { ...sequence[0], codeStepEnds: '2, 4', imageSteps: ['/media/a.svg'], plannedSeconds: 45 };
    expect(normalizeSlide(JSON.parse(JSON.stringify(normalizeSlide(settings))))).toMatchObject(settings);
    expect(normalizeSlide({ reveal: 'yes', imageSteps: [null, {}, '', '/media/ok.svg'], plannedSeconds: -9, codeStepEnds: [] })).toMatchObject({ reveal: false, imageSteps: ['/media/ok.svg'], plannedSeconds: 0, codeStepEnds: '' });
});

test('classic transitions do not lock or animate within a slide', () => {
    vi.useFakeTimers();
    const { container } = render(<PresentationMode slides={sequence} transitionMode="classic" onExit={() => {}} />);
    fireEvent.keyDown(window, { key: 'ArrowRight' });
    fireEvent.keyDown(window, { key: 'ArrowRight' });
    expect(screen.getAllByRole('listitem')).toHaveLength(2);
    expect(container.querySelector('.slide-wipe')).toBeNull();
    fireEvent.keyDown(window, { key: 'ArrowRight' });
    expect(container.querySelector('.slide-wipe')).not.toBeNull();
    act(() => vi.advanceTimersByTime(800));
    vi.useRealTimers();
});
