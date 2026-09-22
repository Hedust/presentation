import { expect, test, vi } from 'vitest';
import { waitForApp } from '../src/utils/waitForApp';

test('app probe is sequential and aborts an in-flight request on cleanup', async () => {
    vi.useFakeTimers();
    let signal;
    const request=vi.fn((_url, options)=>{signal=options.signal; return new Promise((resolve,reject)=>signal.addEventListener('abort',()=>reject(new Error('aborted'))));});
    const ready=vi.fn(),failed=vi.fn();
    const cancel=waitForApp('http://localhost:3000',{request,onReady:ready,onError:failed});
    await vi.advanceTimersByTimeAsync(2500);
    expect(request).toHaveBeenCalledTimes(1);
    cancel();
    await vi.advanceTimersByTimeAsync(10000);
    expect(signal.aborted).toBe(true);
    expect(ready).not.toHaveBeenCalled();
    expect(failed).not.toHaveBeenCalled();
    expect(vi.getTimerCount()).toBe(0);
    vi.useRealTimers();
});

test('app probe ends with an actionable error instead of polling forever', async () => {
    vi.useFakeTimers();
    const failed=vi.fn();
    waitForApp('http://localhost:3000',{request:vi.fn().mockRejectedValue(new Error('offline')),onReady:vi.fn(),onError:failed,deadlineMs:5000});
    await vi.advanceTimersByTimeAsync(10000);
    expect(failed).toHaveBeenCalledTimes(1);
    expect(vi.getTimerCount()).toBe(0);
    vi.useRealTimers();
});
