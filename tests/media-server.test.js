// @vitest-environment node
import http from 'node:http';
import { mkdtemp, mkdir, writeFile, readFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { afterAll, beforeAll, expect, test } from 'vitest';
import { localMedia } from '../server/localMedia.js';

let root, server, base, plugin;
beforeAll(async () => {
    root = await mkdtemp(path.join(tmpdir(), 'deck-media-'));
    await mkdir(path.join(root,'media','képek'),{recursive:true});
    await writeFile(path.join(root,'media','képek','A #1.png'),'image bytes');
    await writeFile(path.join(root,'media','clip.mp4'),'0123456789');
    await writeFile(path.join(root,'media','private.txt'),'not media');
    await writeFile(path.join(root,'outside.png'),'outside');
    plugin = localMedia();
    plugin.configResolved({root,command:'build',build:{outDir:'dist'}});
    let handler;
    plugin.configureServer({middlewares:{use: fn => {handler=fn;}}});
    server = http.createServer((req,res) => handler(req,res,()=>res.writeHead(404).end()));
    await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
    base=`http://127.0.0.1:${server.address().port}`;
});
afterAll(async () => {
    server?.closeAllConnections();
    if(server) await new Promise(resolve=>server.close(resolve));
    if(root) await rm(root,{recursive:true,force:true});
});
test('catalog lists supported nested media with stable encoded URLs', async () => {
    const response = await fetch(`${base}/media/__catalog.json`);
    const files=await response.json();
    expect(files.map(f=>f.name).sort()).toEqual(['clip.mp4','képek/A #1.png']);
    const picture=files.find(f=>f.type==='image');
    expect(picture.url).toBe('/media/k%C3%A9pek/A%20%231.png');
    expect(await (await fetch(base+picture.url)).text()).toBe('image bytes');
});
test('video seeking supports ranges, HEAD and unsatisfiable ranges', async () => {
    const response=await fetch(`${base}/media/clip.mp4`,{headers:{Range:'bytes=2-5'}});
    expect(response.status).toBe(206);
    expect(response.headers.get('content-range')).toBe('bytes 2-5/10');
    expect(await response.text()).toBe('2345');
    const head=await fetch(`${base}/media/clip.mp4`,{method:'HEAD'});
    expect(head.headers.get('content-length')).toBe('10');
    expect(await head.text()).toBe('');
    expect((await fetch(`${base}/media/clip.mp4`,{headers:{Range:'bytes=50-'}})).status).toBe(416);
});
test('non-media files and encoded traversal cannot be served', async () => {
    expect((await fetch(`${base}/media/private.txt`)).status).toBe(404);
    expect((await fetch(`${base}/media/..%2foutside.png`)).status).toBe(404);
});
test('build includes media and a catalog for static hosting', async () => {
    await plugin.closeBundle();
    const files=JSON.parse(await readFile(path.join(root,'dist/media/__catalog.json'),'utf8'));
    expect(files).toHaveLength(2);
    expect(await readFile(path.join(root,'dist/media/clip.mp4'),'utf8')).toBe('0123456789');
});
