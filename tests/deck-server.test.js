// @vitest-environment node
import http from 'node:http';
import { mkdtemp, mkdir, writeFile, readFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { afterAll, beforeAll, expect, test } from 'vitest';
import { deckFiles } from '../server/deckFiles.js';

let root, server, base, plugin, watch;
const announced = [];
const deck = title => JSON.stringify([{ id: 1, title }]);
const put = (name, body, headers) => fetch(`${base}/decks/${name}`, { method: 'PUT', body, headers });

beforeAll(async () => {
    root = await mkdtemp(path.join(tmpdir(), 'deck-files-'));
    await mkdir(path.join(root, 'decks', 'talks'), { recursive: true });
    await writeFile(path.join(root, 'decks', 'talks', 'Week 1.json'), deck('On disk'));
    await writeFile(path.join(root, 'decks', 'README.md'), 'not a deck');
    await writeFile(path.join(root, 'secret.json'), deck('Outside'));
    plugin = deckFiles();
    plugin.configResolved({ root, command: 'build', build: { outDir: 'dist' } });
    let handler;
    plugin.configureServer({
        middlewares: { use: fn => { handler = fn; } },
        ws: { send: message => announced.push(message) },
        watcher: { on(event, fn) { watch = fn; return this; } },
    });
    server = http.createServer((req, res) => handler(req, res, () => res.writeHead(404).end()));
    await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
    base = `http://127.0.0.1:${server.address().port}`;
});
afterAll(async () => {
    server?.closeAllConnections();
    if (server) await new Promise(resolve => server.close(resolve));
    if (root) await rm(root, { recursive: true, force: true });
});

test('the catalog lists deck files and a file is served with its version', async () => {
    expect(await (await fetch(`${base}/decks/__catalog.json`)).json()).toEqual({ writable: true, files: ['talks/Week 1.json'] });
    const response = await fetch(`${base}/decks/talks/Week%201.json`);
    expect(await response.text()).toBe(deck('On disk'));
    expect(response.headers.get('etag')).toMatch(/^"[0-9a-f]{40}"$/);
});

test('a save replaces only the version it was based on', async () => {
    const version = (await fetch(`${base}/decks/talks/Week%201.json`)).headers.get('etag');
    const saved = await put('talks/Week%201.json', deck('From the app'), { 'If-Match': version });
    expect(saved.status).toBe(200);
    // The same, now stale, version must not overwrite the newer file.
    expect((await put('talks/Week%201.json', deck('Stale'), { 'If-Match': version })).status).toBe(412);
    expect((await put('talks/Week%201.json', deck('No version'))).status).toBe(412);
    expect(await readFile(path.join(root, 'decks/talks/Week 1.json'), 'utf8')).toBe(deck('From the app'));
    expect((await put('talks/Week%201.json', deck('Again'), { 'If-Match': saved.headers.get('etag') })).status).toBe(200);
});

test('new files are created once, and only valid decks inside the folder are written', async () => {
    expect((await put('new/Fresh.json', deck('New'), { 'If-None-Match': '*' })).status).toBe(201);
    expect((await put('new/Fresh.json', deck('Clash'), { 'If-None-Match': '*' })).status).toBe(412);
    expect(await readFile(path.join(root, 'decks/new/Fresh.json'), 'utf8')).toBe(deck('New'));
    expect((await put('broken.json', '{"not":"a deck"}', { 'If-None-Match': '*' })).status).toBe(400);
    expect((await put('..%2fsecret.json', deck('Escaped'), { 'If-None-Match': '*' })).status).toBe(404);
    expect((await put('notes.txt', deck('Wrong type'), { 'If-None-Match': '*' })).status).toBe(404);
    expect((await fetch(`${base}/decks/..%2fsecret.json`)).status).toBe(404);
    expect(await readFile(path.join(root, 'secret.json'), 'utf8')).toBe(deck('Outside'));
});

test('file changes are announced and a build ships read-only copies', async () => {
    watch(path.join(root, 'decks', 'talks', 'Week 1.json'));
    watch(path.join(root, 'decks', 'README.md'));
    watch(path.join(root, 'secret.json'));
    expect(announced).toEqual([{ type: 'custom', event: 'decks:changed', data: { path: 'talks/Week 1.json' } }]);
    await plugin.closeBundle();
    const catalog = JSON.parse(await readFile(path.join(root, 'dist/decks/__catalog.json'), 'utf8'));
    expect(catalog).toEqual({ writable: false, files: ['new/Fresh.json', 'talks/Week 1.json'] });
    expect(await readFile(path.join(root, 'dist/decks/new/Fresh.json'), 'utf8')).toBe(deck('New'));
});
