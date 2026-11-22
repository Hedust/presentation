import { Buffer } from 'node:buffer';
import { createHash } from 'node:crypto';
import { readdir, readFile, writeFile, mkdir, realpath, copyFile } from 'node:fs/promises';
import path from 'node:path';
import { isLocalRequest } from './commandRunner.js';

// Presentation files in the project's decks folder.
// `npm run dev` serves them read/write and announces every change, so the
// editor and anything else that edits the JSON (a text editor, an AI
// assistant) always show the same deck. A build copies the files to
// dist/decks, where they are read-only.
const CATALOG = '__catalog.json';
const MAX_BYTES = 8 * 1024 * 1024;
export const DECKS_CHANGED = 'decks:changed';

const versionOf = content => `"${createHash('sha1').update(content).digest('hex')}"`;
const validName = name => /\.json$/i.test(name) && name !== CATALOG
    && name.split('/').every(part => part && !part.startsWith('.') && !/[\\:\0<>"|?*]/.test(part));
const inside = (root, file) => { const relative = path.relative(root, file); return !relative || (!relative.startsWith(`..${path.sep}`) && relative !== '..' && !path.isAbsolute(relative)); };
const missing = error => ['ENOENT', 'ENOTDIR'].includes(error.code);

function isDeck(text) {
    try {
        const slides = JSON.parse(text.replace(/^\uFEFF/, ''));
        return Array.isArray(slides) && slides.every(slide => slide && typeof slide === 'object' && !Array.isArray(slide));
    } catch { return false; }
}

async function catalog(root, prefix = '') {
    let entries;
    try { entries = await readdir(path.join(root, prefix), { withFileTypes: true }); }
    catch (error) { if (missing(error)) return []; throw error; }
    const files = [];
    for (const entry of entries) {
        if (entry.name.startsWith('.') || entry.isSymbolicLink()) continue;
        const name = prefix ? `${prefix}/${entry.name}` : entry.name;
        if (entry.isDirectory()) files.push(...await catalog(root, name));
        else if (entry.isFile() && validName(name)) files.push(name);
    }
    return files.sort((a, b) => a.localeCompare(b));
}

const readBody = req => new Promise((resolve, reject) => {
    const chunks = [];
    let size = 0;
    req.on('data', chunk => {
        size += chunk.length;
        if (size > MAX_BYTES) { resolve(null); req.destroy(); } else chunks.push(chunk);
    });
    req.on('end', () => resolve(Buffer.concat(chunks)));
    req.on('error', reject);
});

// A write must say which version of the file it is based on (If-Match), or
// that it expects to create a new file (If-None-Match: *). A stale editor can
// therefore never silently overwrite a newer file.
async function save(root, name, req, res) {
    if (!isLocalRequest(req)) { res.writeHead(403).end(); return; }
    const body = await readBody(req);
    if (!body) { res.writeHead(413).end(); return; }
    if (!isDeck(body.toString('utf8'))) { res.writeHead(400).end(); return; }
    const target = path.join(root, ...name.split('/'));
    let current = null;
    try { current = await readFile(target); } catch (error) { if (!missing(error)) throw error; }
    const creating = req.headers['if-none-match'] === '*';
    const allowed = creating ? current === null : current !== null && req.headers['if-match'] === versionOf(current);
    if (!allowed) { res.writeHead(412).end(); return; }
    if (creating) await mkdir(path.dirname(target), { recursive: true });
    const [base, folder] = await Promise.all([realpath(root), realpath(path.dirname(target))]);
    if (!inside(base, folder) || (current !== null && !inside(base, await realpath(target)))) { res.writeHead(404).end(); return; }
    await writeFile(target, body);
    res.setHeader('ETag', versionOf(body));
    res.writeHead(creating ? 201 : 200).end();
}

function serveDecks(root, writable) {
    const methods = writable ? ['GET', 'HEAD', 'PUT'] : ['GET', 'HEAD'];
    return async (req, res, next) => {
        const url = (req.url || '').split('?')[0];
        if (!url.startsWith('/decks/')) return next();
        res.setHeader('X-Content-Type-Options', 'nosniff');
        res.setHeader('Cache-Control', 'no-store');
        res.setHeader('Content-Type', 'application/json; charset=utf-8');
        const isCatalog = url === `/decks/${CATALOG}`;
        if (!methods.includes(req.method) || (isCatalog && req.method === 'PUT')) { res.setHeader('Allow', methods.join(', ')); res.writeHead(405).end(); return; }
        try {
            if (isCatalog) {
                res.end(req.method === 'HEAD' ? undefined : JSON.stringify({ writable, files: await catalog(root) }));
                return;
            }
            const name = decodeURIComponent(url.slice('/decks/'.length));
            if (!validName(name)) { res.writeHead(404).end(); return; }
            if (req.method === 'PUT') { await save(root, name, req, res); return; }
            const [base, file] = await Promise.all([realpath(root), realpath(path.join(root, ...name.split('/')))]);
            if (!inside(base, file)) { res.writeHead(404).end(); return; }
            const content = await readFile(file);
            res.setHeader('ETag', versionOf(content));
            res.end(req.method === 'HEAD' ? undefined : content);
        } catch (error) {
            if (!res.headersSent) res.writeHead(error instanceof URIError || missing(error) || error.code === 'EISDIR' ? 404 : 500);
            res.end();
        }
    };
}

export function deckFiles() {
    let source, output, building;
    return {
        name: 'project-deck-files',
        configResolved(config) { source = path.resolve(config.root, 'decks'); output = path.resolve(config.root, config.build.outDir, 'decks'); building = config.command === 'build'; },
        configureServer(server) {
            server.middlewares.use(serveDecks(source, true));
            const announce = file => {
                const relative = path.relative(source, file);
                if (!relative || relative.startsWith('..') || path.isAbsolute(relative)) return;
                const name = relative.split(path.sep).join('/');
                if (validName(name)) server.ws.send({ type: 'custom', event: DECKS_CHANGED, data: { path: name } });
            };
            server.watcher?.on('add', announce).on('change', announce).on('unlink', announce);
        },
        configurePreviewServer(server) { server.middlewares.use(serveDecks(output, false)); },
        async closeBundle() {
            if (!building) return;
            const files = await catalog(source);
            await mkdir(output, { recursive: true });
            for (const name of files) {
                const destination = path.join(output, name);
                await mkdir(path.dirname(destination), { recursive: true });
                await copyFile(path.join(source, name), destination);
            }
            await writeFile(path.join(output, CATALOG), JSON.stringify({ writable: false, files }));
        },
    };
}
