import { loadGestureModel } from './gestureModel';

const aborted = () => new DOMException('Gesture tracking stopped', 'AbortError');

async function workerEngine(signal) {
    const worker = new Worker(new URL('./gesture.worker.js', import.meta.url), { type: 'module' });
    let closed = false;
    let pending = null;
    let timer;
    const finish = (error, value) => {
        clearTimeout(timer);
        const current = pending;
        pending = null;
        if (error) current?.reject(error);
        else current?.resolve(value);
    };
    const close = () => {
        if (closed) return;
        closed = true;
        signal.removeEventListener('abort', close);
        worker.terminate();
        finish(aborted());
    };
    const request = (message, transfer = [], timeout = 5000) => new Promise((resolve, reject) => {
        if (closed) return reject(aborted());
        if (pending) return reject(new Error('Gesture frame already in progress'));
        pending = { resolve, reject };
        timer = setTimeout(() => finish(new Error('Gesture worker timed out')), timeout);
        try { worker.postMessage(message, transfer); }
        catch (error) { message.frame?.close(); finish(error); }
    });
    worker.onmessage = ({ data }) => data.type === 'error' ? finish(new Error(data.message)) : finish(null, data);
    worker.onerror = () => finish(new Error('Gesture worker unavailable'));
    worker.onmessageerror = () => finish(new Error('Gesture worker response could not be read'));
    signal.addEventListener('abort', close, { once: true });
    if (signal.aborted) close();
    try { await request({ type: 'init' }, [], 20000); }
    catch (error) { close(); throw error; }
    return {
        async recognize(video, timestamp) {
            const frame = await createImageBitmap(video);
            if (closed) { frame.close(); throw aborted(); }
            return request({ type: 'frame', frame, timestamp }, [frame]);
        },
        close,
    };
}

export async function createGestureEngine(signal) {
    if (signal.aborted) throw aborted();
    if (typeof Worker !== 'undefined' && typeof OffscreenCanvas !== 'undefined' && typeof createImageBitmap === 'function') {
        try { return await workerEngine(signal); }
        catch (error) { if (signal.aborted) throw error; }
    }
    // Preserve camera control on browsers that cannot initialize a worker.
    const recognizer = await loadGestureModel();
    let closed = false;
    const close = () => {
        if (closed) return;
        closed = true;
        signal.removeEventListener('abort', close);
        recognizer.close();
    };
    signal.addEventListener('abort', close, { once: true });
    if (signal.aborted) { close(); throw aborted(); }
    return { recognize: (video, timestamp) => recognizer.recognizeForVideo(video, timestamp), close };
}
