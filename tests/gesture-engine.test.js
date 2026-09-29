import { expect, test, vi } from 'vitest';
import { createGestureEngine } from '../src/utils/gestureEngine';
import { WASM_URL } from '../src/utils/gestureModel';
import pkg from '../package.json';

test('the CDN WASM matches the exact @mediapipe/tasks-vision version installed', () => {
    const version = pkg.dependencies['@mediapipe/tasks-vision'];
    // A range such as ^0.10.35 would let npm install a JS API newer than the WASM.
    expect(version).toMatch(/^\d+\.\d+\.\d+$/);
    expect(WASM_URL).toContain(`/@mediapipe/tasks-vision@${version}/`);
});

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
