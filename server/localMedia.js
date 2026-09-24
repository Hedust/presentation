import { createReadStream } from 'node:fs';
import { readdir, realpath, stat, mkdir, copyFile, writeFile } from 'node:fs/promises';
import path from 'node:path';

const formats = {
    '.png': ['image','image/png'], '.jpg': ['image','image/jpeg'], '.jpeg': ['image','image/jpeg'],
    '.webp': ['image','image/webp'], '.gif': ['image','image/gif'], '.avif': ['image','image/avif'],
    '.svg': ['image','image/svg+xml'], '.bmp': ['image','image/bmp'],
    '.mp4': ['video','video/mp4'], '.webm': ['video','video/webm'], '.ogv': ['video','video/ogg'], '.mov': ['video','video/quicktime'],
};
const format = name => formats[path.extname(name).toLowerCase()];
const inside = (root, file) => { const relative=path.relative(root,file); return relative && !relative.startsWith(`..${path.sep}`) && relative !== '..' && !path.isAbsolute(relative); };

async function catalog(root, prefix = '') {
    let entries;
    try { entries=await readdir(path.join(root,prefix),{withFileTypes:true}); }
    catch (error) { if(error.code==='ENOENT') return []; throw error; }
    const files=[];
    for(const entry of entries) {
        if(entry.name.startsWith('.') || entry.isSymbolicLink()) continue;
        const name=prefix ? `${prefix}/${entry.name}` : entry.name;
        if(entry.isDirectory()) files.push(...await catalog(root,name));
        else if(entry.isFile() && format(name)) files.push({name,type:format(name)[0],url:`/media/${name.split('/').map(encodeURIComponent).join('/')}`});
    }
    return files.sort((a,b)=>a.name.localeCompare(b.name));
}

function serveMedia(root) {
    return async (req,res,next) => {
        const url=(req.url || '').split('?')[0];
        if(!url.startsWith('/media/')) return next();
        res.setHeader('X-Content-Type-Options','nosniff');
        res.setHeader('Cache-Control','no-cache');
        if(!['GET','HEAD'].includes(req.method)) { res.setHeader('Allow','GET, HEAD'); res.writeHead(405).end(); return; }
        try {
            if(url==='/media/__catalog.json') {
                res.setHeader('Content-Type','application/json; charset=utf-8');
                res.end(req.method==='HEAD' ? undefined : JSON.stringify(await catalog(root)));
                return;
            }
            const name=decodeURIComponent(url.slice('/media/'.length));
            if(name.split('/').some(part=>!part || part.startsWith('.') || /[\\:\0]/.test(part)) || !format(name)) { res.writeHead(404).end(); return; }
            const [base,file]=await Promise.all([realpath(root),realpath(path.join(root,name))]);
            if(!inside(base,file)) { res.writeHead(404).end(); return; }
            const info=await stat(file);
            if(!info.isFile()) { res.writeHead(404).end(); return; }
            res.setHeader('Content-Type',format(name)[1]);
            res.setHeader('Accept-Ranges','bytes');
            let start=0, end=info.size-1;
            if(req.headers.range && req.method==='GET') {
                const range=/^bytes=(\d*)-(\d*)$/.exec(req.headers.range);
                if(range && (range[1] || range[2])) {
                    start=range[1] ? Number(range[1]) : Math.max(0,info.size-Number(range[2]));
                    end=range[1] && range[2] ? Math.min(Number(range[2]),info.size-1) : info.size-1;
                } else start=info.size;
                if(!Number.isSafeInteger(start) || !Number.isSafeInteger(end) || start>end || start>=info.size) {
                    res.setHeader('Content-Range',`bytes */${info.size}`); res.writeHead(416).end(); return;
                }
                res.statusCode=206;
                res.setHeader('Content-Range',`bytes ${start}-${end}/${info.size}`);
            }
            res.setHeader('Content-Length',Math.max(0,end-start+1));
            if(req.method==='HEAD' || !info.size) { res.end(); return; }
            const stream=createReadStream(file,{start,end});
            res.on('close',()=>stream.destroy());
            stream.on('error',()=>{ if(!res.headersSent) res.writeHead(500).end(); else res.destroy(); });
            stream.pipe(res);
        } catch(error) {
            res.writeHead(error instanceof URIError || ['ENOENT','ENOTDIR'].includes(error.code) ? 404 : 500).end();
        }
    };
}

export function localMedia() {
    let source, output, building;
    return {
        name:'local-slide-media',
        configResolved(config) { source=path.resolve(config.root,'media'); output=path.resolve(config.root,config.build.outDir,'media'); building=config.command==='build'; },
        configureServer(server) { server.middlewares.use(serveMedia(source)); },
        configurePreviewServer(server) { server.middlewares.use(serveMedia(output)); },
        async closeBundle() {
            if(!building) return;
            const files=await catalog(source);
            await mkdir(output,{recursive:true});
            for(const file of files) {
                const destination=path.join(output,file.name);
                await mkdir(path.dirname(destination),{recursive:true});
                await copyFile(path.join(source,file.name),destination);
            }
            await writeFile(path.join(output,'__catalog.json'),JSON.stringify(files));
        },
    };
}
