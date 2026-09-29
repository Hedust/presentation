import { act, fireEvent, render, screen, within } from '@testing-library/react';
import { afterEach, expect, test, vi } from 'vitest';
import PresentationMode from '../src/components/PresentationMode';

const slides = [
    { id: 1, type: 'text', title: 'First', notes: 'PRIVATE FIRST' },
    { id: 2, type: 'text', title: 'Second', notes: 'PRIVATE SECOND' },
    { id: 3, type: 'text', title: 'Third' },
];
const makePopup = () => {
    const popup = new EventTarget();
    popup.document = document.implementation.createHTMLDocument('');
    Object.defineProperty(popup.document, 'defaultView', { value: window });
    popup.closed = false;
    popup.close = vi.fn(() => { popup.closed = true; });
    return popup;
};
afterEach(() => { vi.useRealTimers(); vi.restoreAllMocks(); });

const openPresenter = (props = {}) => {
    const popup = makePopup();
    vi.spyOn(window, 'open').mockReturnValue(popup);
    const view = render(<PresentationMode slides={slides} transitionMode="instant" onExit={() => {}} {...props} />);
    fireEvent.click(screen.getByRole('button', { name: 'Toggle presenter notes' }));
    return { popup, privateView: within(popup.document.body), ...view };
};

test('private presenter timer counts wall time and supports pause, resume, reset and target changes', () => {
    vi.useFakeTimers();
    const { privateView } = openPresenter({ presenterMinutes: 2 });
    expect(privateView.getByLabelText('Remaining time').textContent).toBe('02:00');
    act(() => vi.advanceTimersByTime(65000));
    expect(privateView.getByLabelText('Elapsed time').textContent).toBe('01:05');
    fireEvent.click(privateView.getByRole('button', { name: 'Pause timer' }));
    act(() => vi.advanceTimersByTime(30000));
    expect(privateView.getByLabelText('Elapsed time').textContent).toBe('01:05');
    fireEvent.click(privateView.getByRole('button', { name: 'Resume timer' }));
    act(() => vi.advanceTimersByTime(5000));
    expect(privateView.getByLabelText('Remaining time').textContent).toBe('00:50');
    fireEvent.change(privateView.getByLabelText('Target minutes'), { target: { value: '3' } });
    expect(privateView.getByLabelText('Remaining time').textContent).toBe('01:50');
    fireEvent.click(privateView.getByRole('button', { name: 'Reset timer' }));
    expect(privateView.getByLabelText('Elapsed time').textContent).toBe('00:00');
});

test('private current and next previews, notes, jump and navigation stay synchronized with audience', () => {
    const { popup, privateView, unmount } = openPresenter();
    expect(privateView.getByText('PRIVATE FIRST')).toBeTruthy();
    expect(screen.queryByText('PRIVATE FIRST')).toBeNull();
    expect(privateView.getByRole('region', { name: 'Current slide' }).textContent).toContain('First');
    expect(privateView.getByRole('region', { name: 'Next slide' }).textContent).toContain('Second');
    fireEvent.click(privateView.getByRole('button', { name: 'Next slide' }));
    expect(screen.getByRole('heading', { name: 'Second' })).toBeTruthy();
    expect(privateView.getByText('PRIVATE SECOND')).toBeTruthy();
    fireEvent.change(privateView.getByLabelText('Jump to slide'), { target: { value: '2' } });
    expect(screen.getByRole('heading', { name: 'Third' })).toBeTruthy();
    expect(privateView.getByRole('button', { name: 'Next slide' }).disabled).toBe(true);
    fireEvent.keyDown(window, { key: 'ArrowLeft' });
    expect(privateView.getByText('PRIVATE SECOND')).toBeTruthy();
    unmount();
    expect(popup.close).toHaveBeenCalledTimes(1);
});

test('popup lifetime removes listeners and keeps notes hidden when reopening is blocked', () => {
    const { popup, unmount } = openPresenter();
    const remove = vi.spyOn(popup, 'removeEventListener');
    act(() => popup.dispatchEvent(new Event('pagehide')));
    expect(popup.document.body.textContent).not.toContain('PRIVATE FIRST');
    window.open.mockReturnValue(null);
    fireEvent.click(screen.getByRole('button', { name: 'Toggle presenter notes' }));
    expect(screen.getByRole('alert').textContent).toContain('remain hidden');
    expect(screen.queryByText('PRIVATE FIRST')).toBeNull();
    expect(remove).toHaveBeenCalledWith('pagehide', expect.any(Function));
    unmount();
});

test('audience chrome hides after inactivity and returns on pointer and keyboard focus', () => {
    vi.useFakeTimers();
    const { container } = render(<PresentationMode slides={slides} transitionMode="instant" onExit={() => {}} />);
    const shell = container.querySelector('.presentation-shell');
    act(() => vi.advanceTimersByTime(3100));
    expect(shell.classList.contains('presentation-controls-hidden')).toBe(true);
    fireEvent.pointerMove(window);
    expect(shell.classList.contains('presentation-controls-hidden')).toBe(false);
    const exit = screen.getByRole('button', { name: 'Exit presentation' });
    act(() => exit.focus());
    act(() => vi.advanceTimersByTime(3100));
    expect(shell.classList.contains('presentation-controls-hidden')).toBe(false);
});


test('a delayed private window is closed after exit without opening a replacement popup', async () => {
    let resolve;
    vi.stubGlobal('documentPictureInPicture', { requestWindow: () => new Promise((done) => { resolve = done; }) });
    const fallback = vi.spyOn(window, 'open');
    const view = render(<PresentationMode slides={slides} onExit={() => {}} />);
    fireEvent.click(screen.getByRole('button', { name: 'Toggle presenter notes' }));
    view.unmount();
    const popup = makePopup();
    await act(async () => resolve(popup));
    expect(popup.close).toHaveBeenCalledTimes(1);
    expect(fallback).not.toHaveBeenCalled();
    expect(popup.document.body.textContent).toBe('');
});

test('session time continues while the private window is closed', () => {
    vi.useFakeTimers();
    const { privateView } = openPresenter();
    act(() => vi.advanceTimersByTime(10000));
    fireEvent.click(screen.getByRole('button', { name: 'Toggle presenter notes' }));
    act(() => vi.advanceTimersByTime(20000));
    fireEvent.click(screen.getByRole('button', { name: 'Toggle presenter notes' }));
    expect(privateView.getByLabelText('Elapsed time').textContent).toBe('00:30');
});

test('private step controls and keyboard stay synchronized without revealing notes or timings to the audience', () => {
    const { popup, privateView } = openPresenter({ slides: [
        { id: 1, type: 'text', title: 'Steps', description: '- One\n- Two', reveal: true, notes: '**PRIVATE NOTES**', plannedSeconds: 30 },
        { id: 2, type: 'text', title: 'End' },
    ] });
    expect(screen.queryAllByRole('listitem')).toHaveLength(0);
    expect(privateView.getByLabelText('Planned for this slide').textContent).toBe('00:30');
    fireEvent.click(privateView.getByRole('button', { name: 'Next step' }));
    expect(screen.getAllByRole('listitem')).toHaveLength(1);
    expect(within(privateView.getByRole('region', { name: 'Current slide' })).getAllByRole('listitem')).toHaveLength(1);
    act(() => popup.dispatchEvent(new KeyboardEvent('keydown', { key: ' ' })));
    expect(screen.getAllByRole('listitem')).toHaveLength(2);
    fireEvent.click(privateView.getByRole('button', { name: 'Previous step' }));
    expect(screen.getAllByRole('listitem')).toHaveLength(1);
    fireEvent.change(privateView.getByLabelText('Jump to slide'), { target: { value: '0' } });
    expect(screen.queryAllByRole('listitem')).toHaveLength(0);
    expect(screen.queryByText('PRIVATE NOTES')).toBeNull();
    expect(screen.queryByLabelText('Pace')).toBeNull();
});
