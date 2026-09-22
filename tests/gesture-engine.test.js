import { expect, test, vi } from 'vitest';
import { createGestureEngine } from '../src/utils/gestureEngine';

test('worker shutdown releases a frame created after cancellation', async () => {
    let resolveFrame, worker;
    const terminate=vi.fn();
    vi.stubGlobal('OffscreenCanvas', class {});
    vi.stubGlobal('Worker', class {
        constructor(){ worker=this; this.terminate=terminate; }
        postMessage(message){ if(message.type==='init') queueMicrotask(()=>this.onmessage({data:{type:'ready'}})); }
    });
    vi.stubGlobal('createImageBitmap',()=>new Promise(r=>{resolveFrame=r;}));
    const abort=new AbortController();
    const engine=await createGestureEngine(abort.signal);
    expect(worker).toBeTruthy();
    const pending=engine.recognize({},100).catch(error=>error);
    abort.abort();
    const close=vi.fn();resolveFrame({close});
    await pending;
    expect(terminate).toHaveBeenCalledTimes(1);
    expect(close).toHaveBeenCalledTimes(1);
});
