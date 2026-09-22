import { useEffect, useRef, useState } from 'react';

const ANSI_PATTERN = new RegExp(`${String.fromCharCode(27)}\\[[0-9;]*[A-Za-z]`, 'g');
const post = (path, body, keepalive = false) => fetch(`/api/term/${path}`, {
    method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body), keepalive,
});
const kill = (id) => id ? post('kill', { id }, true).catch(() => {}) : Promise.resolve();

export function useTerminalSession(slide) {
    const [running, setRunning] = useState(false);
    const [starting, setStarting] = useState(false);
    const [output, setOutput] = useState('');
    const [exitCode, setExitCode] = useState(null);
    const [error, setError] = useState('');
    const [inputValue, setInputValue] = useState('');
    const state = useRef({ generation: 0, locked: false, id: null, stream: null, buffer: '', timer: null });

    useEffect(() => {
        const session = state.current;
        return () => {
            session.generation++;
            session.locked = false;
            session.stream?.close();
            clearTimeout(session.timer);
            session.timer = null;
            session.buffer = '';
            kill(session.id);
            session.id = null;
        };
    }, []);

    const flush = () => {
        const session = state.current;
        clearTimeout(session.timer);
        session.timer = null;
        if (!session.buffer) return;
        const chunk = session.buffer;
        session.buffer = '';
        setOutput(previous => (previous + chunk).slice(-40000));
    };
    const append = (text) => {
        const session = state.current;
        session.buffer = (session.buffer + text.replace(ANSI_PATTERN, '')).slice(-40000);
        if (session.timer === null) session.timer = setTimeout(flush, 50);
    };

    const start = async () => {
        const session = state.current;
        if (session.locked) return;
        session.locked = true;
        const generation = ++session.generation;
        session.stream?.close();
        clearTimeout(session.timer);
        session.timer = null;
        session.buffer = '';
        setStarting(true);
        setOutput(''); setExitCode(null); setError('');
        try {
            const res = await post('start', { command: slide.command, cwd: slide.cwd || undefined });
            const data = await res.json();
            if (generation !== session.generation) {
                if (data.id) await kill(data.id);
                return;
            }
            if (!res.ok || !data.ok || !data.id) throw new Error(data.error || `Launcher returned ${res.status}`);
            session.id = data.id;
            const stream = new EventSource(`/api/term/stream?id=${encodeURIComponent(data.id)}`);
            session.stream = stream;
            const disconnected = () => {
                if (generation !== session.generation) return;
                session.generation++;
                stream.close();
                flush();
                kill(session.id);
                session.id = null;
                session.locked = false;
                setRunning(false);
                setError('Terminal connection lost. Stop was requested; check the program before restarting.');
            };
            stream.onmessage = (event) => {
                if (generation !== session.generation) return;
                try {
                    const message = JSON.parse(event.data);
                    if (message.type === 'out') append(message.data);
                    if (message.type === 'exit') {
                        flush();
                        setExitCode(message.code ?? 'unknown');
                        setRunning(false);
                        session.locked = false;
                        session.id = null;
                        session.generation++;
                        stream.close();
                    }
                } catch { disconnected(); }
            };
            stream.onerror = disconnected;
            setRunning(true);
        } catch (err) {
            if (generation !== session.generation) return;
            kill(session.id);
            session.id = null;
            session.locked = false;
            setError(err.message || 'Launcher unreachable. Run this deck with npm run dev or npm run preview.');
        } finally {
            if (generation === session.generation) setStarting(false);
        }
    };

    const stop = async () => {
        const session = state.current;
        const generation = session.generation;
        try {
            const res = await post('kill', { id: session.id });
            if (!res.ok) throw new Error('Stop failed');
        } catch {
            if (generation !== session.generation) return;
            session.stream?.close();
            flush();
            session.locked = false;
            setRunning(false);
            setError('Launcher unreachable. The program may still be running.');
        }
    };

    const sendInput = async (event) => {
        event.preventDefault();
        const session = state.current;
        if (!session.id || !running) return;
        const generation = session.generation;
        const line = inputValue;
        setInputValue('');
        append(`${line}\n`);
        try {
            const res = await post('input', { id: session.id, data: line });
            if (!res.ok) throw new Error('Input failed');
        } catch {
            if (generation === session.generation) setError('Input could not be sent to the program.');
        }
    };
    return { running, starting, output, exitCode, error, inputValue, setInputValue, start, stop, sendInput };
}
