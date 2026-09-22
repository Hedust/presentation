import { act, renderHook, waitFor } from '@testing-library/react';
import { afterEach, expect, test, vi } from 'vitest';
import { useTerminalSession } from '../src/utils/useTerminalSession';

afterEach(() => vi.useRealTimers());
test('a burst of terminal output is batched, bounded and flushed on exit', async () => {
    let stream;
    vi.stubGlobal('EventSource', class { constructor(){stream=this;} close(){} });
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue({ok:true,json:async()=>({ok:true,id:'1'})}));
    const {result}=renderHook(()=>useTerminalSession({command:'test'}));
    await act(async()=>result.current.start());
    await waitFor(()=>expect(result.current.running).toBe(true));
    vi.useFakeTimers();
    act(()=>{for(let i=0;i<100;i++) stream.onmessage({data:JSON.stringify({type:'out',data:'a'.repeat(1000)})});});
    expect(result.current.output).toBe('');
    act(()=>vi.advanceTimersByTime(50));
    expect(result.current.output).toHaveLength(40000);
    act(()=>{
        stream.onmessage({data:JSON.stringify({type:'out',data:'TAIL'})});
        stream.onmessage({data:JSON.stringify({type:'exit',code:0})});
    });
    expect(result.current.output.endsWith('TAIL')).toBe(true);
    expect(result.current.running).toBe(false);
    expect(vi.getTimerCount()).toBe(0);
});
