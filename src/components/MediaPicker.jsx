import { useEffect, useRef, useState } from 'react';
import { FolderOpen, RefreshCw } from 'lucide-react';

export default function MediaPicker({ type, value, onChange }) {
    const [open,setOpen]=useState(false);
    const [files,setFiles]=useState([]);
    const [loading,setLoading]=useState(false);
    const [error,setError]=useState('');
    const request=useRef(null);
    useEffect(()=>()=>request.current?.abort(),[]);
    const refresh=async () => {
        request.current?.abort();
        const controller=new AbortController();
        request.current=controller;
        setOpen(true); setLoading(true); setError('');
        try {
            const response=await fetch('/media/__catalog.json',{signal:controller.signal,cache:'no-store'});
            if(!response.ok) throw new Error('Unavailable catalog');
            const data=await response.json();
            if(!Array.isArray(data)) throw new Error('Invalid catalog');
            if(!controller.signal.aborted) setFiles(data.filter(file=>file && typeof file.name==='string' && typeof file.url==='string' && file.url.startsWith('/media/') && ['image','video'].includes(file.type)));
        } catch {
            if(!controller.signal.aborted) setError('Local files could not be loaded. Start the local server and refresh the list.');
        } finally { if(!controller.signal.aborted) setLoading(false); }
    };
    const matching=files.filter(file=>file.type===type);
    return <div className="media-picker">
        <button className="workspace-action media-picker-open" onClick={refresh}><FolderOpen size={16} /> Choose local file</button>
        {open && <div className="media-picker-list">
            <label className="inspector-field"><span>Files in media</span><select aria-label="Files in media" value={matching.some(file=>file.url===value) ? value : ''} disabled={loading || !!error || !matching.length} onChange={event=>{ if(event.target.value) onChange(event.target.value); }}>
                <option value="">{loading ? 'Loading…' : 'Select a file…'}</option>
                {matching.map(file=><option key={file.url} value={file.url}>{file.name}</option>)}
            </select></label>
            {error ? <p className="media-picker-error" role="alert">{error}</p> : !loading && !matching.length && <p>No {type==='video' ? 'videos' : 'images'} found in media.</p>}
            <button className="workspace-action" onClick={refresh} disabled={loading}><RefreshCw size={13} /> Refresh files</button>
        </div>}
        <p className="media-picker-help">Put {type==='video' ? 'videos' : 'images'} in the project's media folder, then choose a file. Subfolders are supported.</p>
    </div>;
}
