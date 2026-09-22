import { act, renderHook, waitFor } from '@testing-library/react';
import { expect, test, vi } from 'vitest';
import { useHandGestures } from '../src/utils/useHandGestures';

const mock = vi.hoisted(() => ({ create: vi.fn() }));
vi.mock('@mediapipe/tasks-vision', () => ({ FilesetResolver:{ forVisionTasks:async()=>({}) }, GestureRecognizer:{ createFromOptions:mock.create } }));

function camera() {
    const stop = vi.fn();
    vi.stubGlobal('navigator', { mediaDevices:{getUserMedia:vi.fn().mockResolvedValue({getTracks:()=>[{stop}]})} });
    const videoRef = {current:{play:async()=>{},srcObject:null,readyState:2}};
    return {stop,videoRef};
}

test('recognizer completing after unmount is closed', async () => {
    let resolve;
    mock.create.mockReturnValue(new Promise(r=>{resolve=r;}));
    const {videoRef,stop}=camera();
    const close=vi.fn();
    const view=renderHook(()=>useHandGestures({enabled:true,videoRef,onNext:()=>{},onPrev:()=>{}}));
    await waitFor(()=>expect(mock.create).toHaveBeenCalled());
    view.unmount();
    await act(async()=>resolve({close}));
    expect(close).toHaveBeenCalledTimes(1);
    expect(stop).toHaveBeenCalledTimes(1);
});

test('failed model initialization stops the acquired camera', async () => {
    mock.create.mockRejectedValue(new Error('model unavailable'));
    vi.spyOn(console,'error').mockImplementation(()=>{});
    const {videoRef,stop}=camera();
    const {result}=renderHook(()=>useHandGestures({enabled:true,videoRef,onNext:()=>{},onPrev:()=>{}}));
    await waitFor(()=>expect(result.current.status).toBe('error'));
    expect(stop).toHaveBeenCalledTimes(1);
    expect(videoRef.current.srcObject).toBeNull();
});

test('an older initialization cannot detach a newly enabled camera', async () => {
    let resolveOld;
    mock.create.mockReset();
    mock.create.mockReturnValueOnce(new Promise(resolve => { resolveOld = resolve; }));
    mock.create.mockResolvedValueOnce({close:vi.fn()});
    const oldStop=vi.fn(),newStop=vi.fn();
    const oldStream={getTracks:()=>[{stop:oldStop}]};
    const newStream={getTracks:()=>[{stop:newStop}]};
    vi.stubGlobal('navigator',{mediaDevices:{getUserMedia:vi.fn().mockResolvedValueOnce(oldStream).mockResolvedValueOnce(newStream)}});
    const videoRef={current:{play:async()=>{},srcObject:null,readyState:0}};
    const view=renderHook(({enabled})=>useHandGestures({enabled,videoRef,onNext:()=>{},onPrev:()=>{}}),{initialProps:{enabled:true}});
    await waitFor(()=>expect(mock.create).toHaveBeenCalledTimes(1));
    view.rerender({enabled:false});view.rerender({enabled:true});
    await waitFor(()=>expect(view.result.current.status).toBe('active'));
    const oldClose=vi.fn();
    await act(async()=>resolveOld({close:oldClose}));
    expect(videoRef.current.srcObject).toBe(newStream);
    expect(oldClose).toHaveBeenCalledTimes(1);
    expect(oldStop).toHaveBeenCalledTimes(1);
    expect(newStop).not.toHaveBeenCalled();
});
