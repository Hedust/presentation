import { useState } from 'react';
import { act, fireEvent, render, renderHook, screen } from '@testing-library/react';
import { afterEach, expect, test, vi } from 'vitest';
import PresenterView from '../src/components/PresenterView';
import { usePresenterTimer } from '../src/utils/usePresenterTimer';

const slides = [
    { id: 'a', type: 'text', title: 'First', notes: '**Remember**\n\n- Explain the example\n\n<script>bad()</script>' },
    { id: 'b', type: 'text', title: 'Second', plannedSeconds: 30 },
    { id: 'c', type: 'text', title: 'Third' },
    { id: 'd', type: 'text', title: 'Fourth' },
];
const snapshot = { minutes: 2, elapsed: 0, slideElapsed: {}, running: true, setMinutes: () => {}, toggle: () => {}, reset: () => {} };
const view = (props = {}) => <PresenterView slides={slides} index={0} onNavigate={() => {}} timer={snapshot} {...props} />;
afterEach(() => { vi.useRealTimers(); vi.restoreAllMocks(); localStorage.clear(); });

test('slide timing preserves subsecond navigation, revisits, paused navigation and reset', () => {
    vi.useFakeTimers();
    const { result, rerender } = renderHook(({ id }) => usePresenterTimer(2, id), { initialProps: { id: 'a' } });
    act(() => vi.advanceTimersByTime(1250));
    rerender({ id: 'b' });
    expect(result.current.slideElapsed.a).toBe(1250);
    act(() => vi.advanceTimersByTime(2750));
    act(() => result.current.toggle());
    expect(result.current.slideElapsed.b).toBe(2750);
    expect(result.current.elapsed).toBe(4000);
    act(() => vi.advanceTimersByTime(20000));
    rerender({ id: 'a' });
    act(() => vi.advanceTimersByTime(10000));
    act(() => result.current.toggle());
    act(() => vi.advanceTimersByTime(550));
    rerender({ id: 'b' });
    expect(result.current.slideElapsed.a).toBe(1800);
    expect(result.current.slideElapsed.b).toBe(2750);
    expect(result.current.elapsed).toBe(4550);
    act(() => result.current.reset());
    expect(result.current.elapsed).toBe(0);
    expect(Object.values(result.current.slideElapsed).reduce((a, b) => a + b, 0)).toBe(0);
    act(() => vi.advanceTimersByTime(1000));
    expect(result.current.slideElapsed.b).toBe(1000);
});

test('speaker notes render sanitized Markdown', () => {
    render(view());
    const notes = screen.getByRole('region', { name: 'Speaker notes' });
    expect(notes.querySelector('strong')?.textContent).toBe('Remember');
    expect(notes.querySelector('li')?.textContent).toBe('Explain the example');
    expect(notes.querySelector('script')).toBeNull();
});

test('notes size and independent panel ratios persist when the private view is reopened', () => {
    const first = render(view());
    fireEvent.change(screen.getByLabelText('Notes font size'), { target: { value: '28' } });
    fireEvent.change(screen.getByLabelText('Current slide panel width'), { target: { value: '70' } });
    fireEvent.change(screen.getByLabelText('Notes panel width'), { target: { value: '65' } });
    first.unmount();
    const reopened = render(view());
    expect(screen.getByLabelText('Notes font size').value).toBe('28');
    expect(screen.getByLabelText('Current slide panel width').value).toBe('70');
    expect(screen.getByLabelText('Notes panel width').value).toBe('65');
    expect(reopened.container.querySelector('.presenter-view').style.getPropertyValue('--notes-font-size')).toBe('28px');
    expect(reopened.container.querySelector('.presenter-view').style.getPropertyValue('--preview-columns')).toBe('70fr 30fr');
    expect(reopened.container.querySelector('.presenter-view').style.getPropertyValue('--detail-columns')).toBe('65fr 35fr');
});

test.each(['{broken', '{"notesFontSize":900,"previewRatio":-1,"detailRatio":"bad"}', 'null'])(
    'invalid saved settings and unavailable storage do not break private controls (%s)', (stored) => {
        vi.spyOn(Storage.prototype, 'getItem').mockReturnValue(stored);
        vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => { throw new Error('Quota exceeded'); });
        render(view());
        const font = screen.getByLabelText('Notes font size');
        expect(Number(font.value)).toBeGreaterThanOrEqual(14);
        expect(Number(font.value)).toBeLessThanOrEqual(36);
        fireEvent.change(font, { target: { value: '26' } });
        expect(font.value).toBe('26');
    },
);

test('pace uses the current scheduled window and shares only the remaining target across session slides', () => {
    const fixture = [{ ...slides[0], plannedSeconds: 90 }, ...slides.slice(1)];
    const props = { slides: fixture, startingIndex: 1, index: 1 };
    const rendered = render(view(props));
    expect(screen.getByLabelText('Pace').textContent).toBe('On schedule');
    expect(screen.getByLabelText('Planned for this slide').textContent).toBe('00:30');
    rendered.rerender(view({ ...props, index: 2, timer: { ...snapshot, elapsed: 10000, slideElapsed: { c: 5000 } } }));
    expect(screen.getByLabelText('Planned for this slide').textContent).toBe('00:45');
    expect(screen.getByLabelText('Time on this slide').textContent).toBe('00:05');
    expect(screen.getByLabelText('Pace').textContent).toBe('Ahead by 00:20');
    rendered.rerender(view({ ...props, index: 2, timer: { ...snapshot, elapsed: 50000 } }));
    expect(screen.getByLabelText('Pace').textContent).toBe('On schedule');
    rendered.rerender(view({ ...props, index: 2, timer: { ...snapshot, elapsed: 80000 } }));
    expect(screen.getByLabelText('Pace').textContent).toBe('Behind by 00:05');
    rendered.rerender(view({ ...props, index: 0 }));
    expect(screen.getByLabelText('Pace').textContent).toContain('Outside');
});

test('budgets exceeding the session target stay explicit and warn when automatic slides have no time', () => {
    render(view({ slides: [{ ...slides[0], plannedSeconds: 150 }, slides[1], slides[2]], index: 2 }));
    expect(screen.getByText(/Planned slide times exceed the target by 01:00/)).toBeTruthy();
    expect(screen.getByLabelText('Planned for this slide').textContent).toBe('No time available');
    expect(screen.getByLabelText('Pace').textContent).toBe('Adjust slide times or target');
});

test('step controls advance private reveal progress without skipping the slide', () => {
    function Steps() {
        const [step, setStep] = useState(0);
        return view({ step, stepCount: 2, onNext: () => setStep(step + 1), onPrevious: () => setStep(step - 1), canGoNext: step < 2, canGoPrevious: step > 0 });
    }
    render(<Steps />);
    expect(screen.getByRole('button', { name: 'Previous slide' }).disabled).toBe(true);
    fireEvent.click(screen.getByRole('button', { name: 'Next step' }));
    expect(screen.getByText('Reveal 1 of 2')).toBeTruthy();
    expect(screen.getByRole('heading', { level: 1, name: 'Slide 1 of 4' })).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Previous step' }));
    expect(screen.getByText('Reveal 0 of 2')).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Next step' }));
    fireEvent.click(screen.getByRole('button', { name: 'Next step' }));
    expect(screen.getByRole('button', { name: 'Next slide' }).disabled).toBe(true);
});
