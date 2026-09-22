import { Buffer } from 'node:buffer';

export const MAX_REPLAY_BYTES = 256 * 1024;

// Subscribers keep a cursor into one bounded history, never their own queue.
export function createTerminalStream(onEmpty = () => {}) {
    const history = [];
    const subscribers = new Map();
    let bytes = 0;
    let sequence = 0;
    let done = false;

    const remove = (res) => {
        const sub = subscribers.get(res);
        if (!sub) return;
        subscribers.delete(res);
        res.off('drain', sub.drain);
        res.off('close', sub.close);
        res.off('error', sub.close);
        if (!subscribers.size) onEmpty();
    };
    const flush = (res) => {
        const sub = subscribers.get(res);
        if (!sub) return;
        if (history.length && sub.next < history[0].id) {
            remove(res); res.destroy(); return;
        }
        if (sub.blocked) return;
        for (const item of history) {
            if (item.id < sub.next) continue;
            sub.next = item.id + 1;
            try { if (!res.write(item.frame)) { sub.blocked = true; break; } }
            catch { remove(res); res.destroy(); return; }
        }
        if (done && sub.next === sequence) { remove(res); res.end(); }
    };
    const broadcast = (payload) => {
        if (done) return;
        // Bound individual frames as well as the whole replay window.
        if (payload.type === 'out' && payload.data.length > 16000) {
            for (let i = 0; i < payload.data.length; i += 16000) broadcast({ ...payload, data: payload.data.slice(i, i + 16000) });
            return;
        }
        const frame = `data: ${JSON.stringify(payload)}\n\n`;
        const size = Buffer.byteLength(frame);
        history.push({ id: sequence++, frame, size }); bytes += size;
        while (bytes > MAX_REPLAY_BYTES || history.length > 500) bytes -= history.shift().size;
        if (payload.type === 'exit') done = true;
        for (const res of subscribers.keys()) flush(res);
    };
    return {
        broadcast,
        subscribe(res) {
            const sub = {
                next: history[0]?.id ?? sequence, blocked: false,
                drain: () => { sub.blocked = false; flush(res); },
                close: () => remove(res),
            };
            subscribers.set(res, sub);
            res.on('drain', sub.drain); res.on('close', sub.close); res.on('error', sub.close);
            flush(res);
        },
        close() { for (const res of subscribers.keys()) { remove(res); res.end(); } },
        get bytes() { return bytes; },
        get subscriberCount() { return subscribers.size; },
    };
}
