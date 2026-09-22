import { EventEmitter } from 'node:events';
import { expect, test, vi } from 'vitest';
import { createTerminalStream, MAX_REPLAY_BYTES } from '../server/terminalStream';

function response(writable = true) {
    const res = new EventEmitter();
    res.write = vi.fn(() => writable);
    res.end = vi.fn(); res.destroy = vi.fn();
    return res;
}
test('replay memory is bounded by bytes and includes final exit', () => {
    const stream=createTerminalStream();
    for(let i=0;i<100;i++)stream.broadcast({type:'out',data:'x'.repeat(16000)});
    expect(stream.bytes).toBeLessThanOrEqual(MAX_REPLAY_BYTES);
    stream.broadcast({type:'exit',code:0});
    const res=response();stream.subscribe(res);
    expect(res.write.mock.calls.at(-1)[0]).toContain('"type":"exit"');
    expect(res.end).toHaveBeenCalledTimes(1);
});
test('slow subscribers wait for drain without growing a second queue', () => {
    const stream=createTerminalStream();const res=response(false);
    stream.subscribe(res);
    stream.broadcast({type:'out',data:'one'});
    stream.broadcast({type:'out',data:'two'});
    expect(res.write).toHaveBeenCalledTimes(1);
    res.write.mockReturnValue(true);res.emit('drain');
    expect(res.write).toHaveBeenCalledTimes(2);
    expect(res.write.mock.calls[1][0]).toContain('two');
});
test('slow subscriber falling behind the bounded history is disconnected', () => {
    const stream=createTerminalStream();const res=response(false);
    stream.subscribe(res);
    for(let i=0;i<100;i++)stream.broadcast({type:'out',data:'x'.repeat(16000)});
    expect(res.destroy).toHaveBeenCalledTimes(1);
    expect(stream.subscriberCount).toBe(0);
});
