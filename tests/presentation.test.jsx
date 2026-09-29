import { act, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { expect, test, vi } from 'vitest';
import PresentationMode from '../src/components/PresentationMode';

const terminal = { id: 1, title: 'Terminal', type: 'command', terminal: true, command: 'test-command' };
const reply = (id) => ({ ok: true, json: async () => ({ ok: true, id }) });

test('blocked notes popup does not expose private notes in the audience page', async () => {
    vi.spyOn(window, 'open').mockReturnValue(null);
    render(<PresentationMode slides={[{ id: 1, type: 'text', title: 'Public', notes: 'PRIVATE SENTENCE' }]} onExit={() => {}} />);
    fireEvent.click(screen.getByRole('button', { name: 'Toggle presenter notes' }));
    await waitFor(() => expect(window.open).toHaveBeenCalled());
    expect(screen.queryByText('PRIVATE SENTENCE')).toBeNull();
    expect(screen.getByRole('alert').textContent).toMatch(/blocked|unavailable/i);
});

test('pending terminal start is locked and a late session is killed after leaving', async () => {
    let resolve;
    const fetchMock = vi.fn(() => new Promise(r => { resolve = r; }));
    vi.stubGlobal('fetch', fetchMock);
    vi.stubGlobal('EventSource', class { close() {} });
    const view = render(<PresentationMode slides={[terminal]} onExit={() => {}} />);
    const run = screen.getByRole('button', { name: 'Run', exact: true });
    fireEvent.click(run); fireEvent.click(run);
    expect(fetchMock).toHaveBeenCalledTimes(1);
    view.unmount();
    fetchMock.mockResolvedValue(reply('late'));
    await act(async () => resolve(reply('late')));
    expect(fetchMock).toHaveBeenCalledWith('/api/term/kill', expect.objectContaining({ body: JSON.stringify({ id: 'late' }) }));
});

test('stream failure exits running state and reports loss of connection', async () => {
    let stream;
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(reply('1')));
    vi.stubGlobal('EventSource', class { constructor() { stream = this; } close() {} });
    render(<PresentationMode slides={[terminal]} onExit={() => {}} />);
    fireEvent.click(screen.getByRole('button', { name: 'Run', exact: true }));
    await waitFor(() => expect(screen.getByRole('button', { name: 'Stop', exact: true })).toBeTruthy());
    act(() => stream.onerror?.());
    await waitFor(() => expect(screen.queryByRole('button', { name: 'Stop', exact: true })).toBeNull());
    expect(screen.getByText(/connection|disconnected/i)).toBeTruthy();
});

test('classic transitions animate slide content into view', async () => {
    // The slide animations use framer's lightweight `m` components, which stay
    // at their initial (invisible) state unless LazyMotion provides features.
    const { container } = render(<PresentationMode slides={[{ id: 1, type: 'text', title: 'Animated', description: 'Body' }]} onExit={() => {}} />);
    const content = container.querySelector('.presentation-content');
    expect(content.style.opacity).toBe('0');
    await waitFor(() => {
        expect(content.style.opacity).toBe('1');
        expect(container.querySelector('.present-text-layout > div').style.opacity).toBe('1');
    }, { timeout: 3000 });
});

test('run buttons show the exact command they will launch', () => {
    const view = render(<PresentationMode slides={[terminal]} onExit={() => {}} />);
    expect(screen.getByRole('button', { name: 'Run', exact: true }).title).toBe('Runs on this machine: test-command');
    view.unmount();
    render(<PresentationMode slides={[{ ...terminal, terminal: false, cwd: 'C:\\demo' }]} onExit={() => {}} />);
    expect(screen.getByRole('button', { name: 'Run Command' }).title).toBe('Runs on this machine: test-command (in C:\\demo)');
});

test('the next image slide is preloaded before it is shown', () => {
    const requested = [];
    vi.stubGlobal('Image', class { set src(url) { requested.push(url); } });
    render(<PresentationMode transitionMode="instant" slides={[
        { id: 1, type: 'text', title: 'Intro' },
        { id: 2, type: 'image', title: 'Photo', image: '/media/photo.jpg' },
        { id: 3, type: 'video', title: 'Clip', image: '/media/clip.mp4' },
    ]} onExit={() => {}} />);
    expect(requested).toEqual(['/media/photo.jpg']);
    fireEvent.keyDown(window, { key: 'ArrowRight' });
    // Videos are not preloaded.
    expect(requested).toEqual(['/media/photo.jpg']);
});

test('instant transition changes the slide without animation timers', () => {
    const {container}=render(<PresentationMode transitionMode="instant" slides={[
        {id:1,type:'text',title:'First',description:'First content'},
        {id:2,type:'text',title:'Second',description:'Second content'},
    ]} onExit={()=>{}} />);
    fireEvent.keyDown(window,{key:'ArrowRight'});
    expect(screen.getByRole('heading',{name:'Second'})).toBeTruthy();
    expect(container.querySelector('.slide-wipe')).toBeNull();
    expect(container.querySelector('.present-text-layout > div').style.opacity).toBe('1');
});
