// One request at a time; both the deadline and unmount abort pending I/O.
export function waitForApp(url, { onReady, onError, request = fetch, deadlineMs = 60000 }) {
    let stopped = false;
    let timer;
    let controller;
    let requestTimer;
    let delay = 500;
    const cancel = () => {
        stopped = true;
        clearTimeout(timer);
        clearTimeout(requestTimer);
        clearTimeout(deadline);
        controller?.abort();
    };
    const deadline = setTimeout(() => {
        cancel();
        onError('The app did not respond in time. Check its URL and try Show App again.');
    }, deadlineMs);
    const check = async () => {
        controller = new AbortController();
        requestTimer = setTimeout(() => controller.abort(), 4000);
        try {
            const response = await request(url, { mode: 'no-cors', cache: 'no-store', signal: controller.signal });
            if (stopped) return;
            if (response.type !== 'opaque' && !response.ok) throw new Error('App not ready');
            cancel();
            onReady();
        } catch {
            if (stopped) return;
            clearTimeout(requestTimer);
            timer = setTimeout(check, delay);
            delay = Math.min(delay * 1.5, 5000);
        }
    };
    check();
    return cancel;
}
