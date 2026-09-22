// @vitest-environment node
import http from 'node:http';
import { afterAll, beforeAll, expect, test } from 'vitest';
import { commandRunner } from '../server/commandRunner';

let server, base;
const handlers = new Map();
const ids = new Set();
beforeAll(async () => {
    server = http.createServer((req, res) => {
        const prefix = [...handlers.keys()].find(key => req.url.startsWith(key));
        if (!prefix) { res.writeHead(404).end(); return; }
        req.url = req.url.slice(prefix.length);
        handlers.get(prefix)(req, res);
    });
    commandRunner().configureServer({ middlewares: { use: (path, handler) => handlers.set(path, handler) }, httpServer: server });
    await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
    base = `http://127.0.0.1:${server.address().port}/api/term`;
});
async function post(path, body) {
    const response = await fetch(`${base}/${path}`, {method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body),signal:AbortSignal.timeout(10000)});
    expect(response.ok).toBe(true);
    const data = await response.json();
    if (data.id) ids.add(data.id);
    return data;
}
afterAll(async () => {
    for (const id of ids) await post('kill', {id});
    server.closeAllConnections();
    await new Promise(resolve => server.close(resolve));
});

test('actual process output is replayed and SSE closes after process exit', async () => {
    const {id}=await post('start',{command:'node -e "console.log(\'runner-output\')"'});
    const response=await fetch(`${base}/stream?id=${id}`,{signal:AbortSignal.timeout(10000)});
    const text=await response.text();
    expect(text).toContain('runner-output');
    expect(text).toContain('"type":"exit","code":0');
},15000);

test('actual terminal process receives input and exits', async () => {
    const {id}=await post('start',{command:'node -e "process.stdin.once(\'data\', s => { console.log(\'echo:\'+s.toString().trim()); process.exit(0); })"'});
    await post('input',{id,data:'hello-terminal'});
    const response=await fetch(`${base}/stream?id=${id}`,{signal:AbortSignal.timeout(10000)});
    expect(await response.text()).toContain('echo:hello-terminal');
},15000);

test('stop terminates an actual running process and ends its SSE stream', async () => {
    const {id}=await post('start',{command:'node -e "console.log(\'started\');setInterval(()=>{},1000)"'});
    const response=await fetch(`${base}/stream?id=${id}`,{signal:AbortSignal.timeout(10000)});
    await post('kill',{id});
    expect(await response.text()).toContain('"type":"exit"');
},15000);
