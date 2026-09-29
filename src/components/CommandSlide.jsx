import { useEffect, useRef, useState } from 'react';
import { m as Motion } from 'framer-motion';
import { X, ExternalLink, Play, LoaderCircle, CircleCheck, CircleAlert, Eye, Maximize, Minimize, AppWindow } from 'lucide-react';
import Markdown from './Markdown';
import { waitForApp } from '../utils/waitForApp';
import { useFullscreen } from '../utils/useFullscreen';
import { describeCommand, postJson } from '../utils/launcher';
import { fadeUp } from '../utils/slideMotion';

/* "Command" slide — launches a local command through the dev server's
   /api/run endpoint (see server/commandRunner.js).
   If the slide has an appUrl, the launched project is embedded into the
   slide in an iframe, so it stays visible when only this tab is shared.
   Native apps (e.g. JavaFX) have no URL to embed — for those, "Show Window"
   mirrors the app's OS window into the slide via getDisplayMedia, so the
   audience sees it inside the shared tab. */
const CommandSlide = ({ slide, instant = false, quick = false }) => {
    const [runState, setRunState] = useState('idle'); // idle | running | done | error
    const [message, setMessage] = useState('');
    const [showApp, setShowApp] = useState(false);
    const [appReady, setAppReady] = useState(false);
    const [polling, setPolling] = useState(false);
    const [captureStream, setCaptureStream] = useState(null);
    const frameShellRef = useRef(null);
    const captureVideoRef = useRef(null);
    const [isFullscreen, toggleFullscreen] = useFullscreen(frameShellRef);

    // Feed the mirrored window into the slide's video element.
    useEffect(() => {
        const video = captureVideoRef.current;
        if (video && captureStream) video.srcObject = captureStream;
    }, [captureStream]);

    // Stop the tracks when mirroring ends, the slide changes, or the user
    // stops sharing from the browser's own "stop sharing" bar.
    useEffect(() => {
        if (!captureStream) return undefined;
        const [track] = captureStream.getVideoTracks();
        const handleEnded = () => setCaptureStream(null);
        track?.addEventListener('ended', handleEnded);
        return () => {
            track?.removeEventListener('ended', handleEnded);
            captureStream.getTracks().forEach((t) => t.stop());
        };
    }, [captureStream]);

    const startCapture = async () => {
        try {
            const stream = await navigator.mediaDevices.getDisplayMedia({
                video: { displaySurface: 'window' },
                audio: false,
            });
            setCaptureStream(stream);
        } catch { /* picker dismissed — stay on the command view */ }
    };

    // Poll the app URL until it answers, then flip to the embedded view.
    useEffect(() => {
        if (!polling || appReady || !slide.appUrl?.trim()) return undefined;

        return waitForApp(slide.appUrl, {
            onReady: () => { setAppReady(true); setShowApp(true); setPolling(false); },
            onError: (error) => { setMessage(error); setRunState('error'); setPolling(false); },
        });
    }, [polling, appReady, slide.appUrl]);

    const runCommand = async () => {
        setRunState('running');
        setMessage('');
        try {
            const res = await postJson('/api/run', { command: slide.command, cwd: slide.cwd || undefined });
            const data = await res.json().catch(() => ({}));
            if (res.ok && data.ok) {
                setRunState('done');
                setMessage('Command launched on this machine.');
                // Start watching for the app so it can be embedded once it's up.
                if (slide.appUrl?.trim()) setPolling(true);
            } else {
                setRunState('error');
                setMessage(data.error || `Launcher returned ${res.status}`);
            }
        } catch {
            setRunState('error');
            setMessage('Launcher unreachable — the deck must run via `npm run dev` on this machine.');
        }
    };

    const hasAppUrl = !!slide.appUrl?.trim();
    const canCapture = !!navigator.mediaDevices?.getDisplayMedia;

    // Mirrored native window — the audience sees the app inside the shared tab
    // even though it really runs in its own OS window.
    if (captureStream) {
        return (
            <div className="present-app-layout">
                <div className="present-app-header">
                    <h2 className="present-app-title">{slide.title}</h2>
                    <div className="present-app-actions">
                        <button type="button" className="glass camera-pip-button" onClick={toggleFullscreen} title="Show the mirrored window full screen">
                            <Maximize size={13} /> Fullscreen
                        </button>
                        <button type="button" className="glass camera-pip-button" onClick={() => setCaptureStream(null)}>
                            <X size={13} /> Stop mirroring
                        </button>
                    </div>
                </div>
                <div ref={frameShellRef} className="glass present-app-frame-shell">
                    <video ref={captureVideoRef} autoPlay muted playsInline className="present-app-frame present-capture-video" />
                    {isFullscreen && (
                        <button type="button" className="glass camera-pip-button present-app-fs-exit" onClick={toggleFullscreen}>
                            <Minimize size={13} /> Exit fullscreen
                        </button>
                    )}
                </div>
            </div>
        );
    }

    // Embedded app view — the audience sees the running project inside the shared tab.
    if (showApp && hasAppUrl) {
        return (
            <div className="present-app-layout">
                <div className="present-app-header">
                    <h2 className="present-app-title">{slide.title}</h2>
                    <div className="present-app-actions">
                        <button type="button" className="glass camera-pip-button" onClick={toggleFullscreen} title="Show the app full screen">
                            <Maximize size={13} /> Fullscreen
                        </button>
                        <a href={slide.appUrl} target="_blank" rel="noreferrer" className="glass camera-pip-button" title="Open in a new tab">
                            <ExternalLink size={13} /> New tab
                        </a>
                        <button type="button" className="glass camera-pip-button" onClick={() => setShowApp(false)}>
                            <X size={13} /> Back to command
                        </button>
                    </div>
                </div>
                <div ref={frameShellRef} className="glass present-app-frame-shell">
                    <iframe src={slide.appUrl} title={slide.title} className="present-app-frame" />
                    {isFullscreen && (
                        <button type="button" className="glass camera-pip-button present-app-fs-exit" onClick={toggleFullscreen}>
                            <Minimize size={13} /> Exit fullscreen
                        </button>
                    )}
                </div>
            </div>
        );
    }

    return (
        <div className="present-text-layout">
            <Motion.div {...fadeUp(instant, quick)} className="present-command-layout">
                <h1 className="present-title">{slide.title}</h1>
                {slide.description?.trim() ? (
                    <Markdown className="present-description present-description-centered markdown-body" text={slide.description} />
                ) : null}

                <div className="present-command-buttons">
                    <button
                        type="button"
                        className="btn btn-primary present-link-button"
                        onClick={runCommand}
                        disabled={runState === 'running' || !slide.command?.trim()}
                        title={describeCommand(slide)}
                    >
                        {runState === 'running'
                            ? <LoaderCircle size={18} className="command-spinner" />
                            : <Play fill="currentColor" size={18} />}
                        {runState === 'running' ? 'Launching…' : 'Run Command'}
                    </button>
                    {hasAppUrl && (
                        <button
                            type="button"
                            className="btn btn-secondary present-link-button"
                            onClick={() => (appReady ? setShowApp(true) : setPolling(true))}
                        >
                            <Eye size={18} /> Show App
                        </button>
                    )}
                    {canCapture && (
                        <button
                            type="button"
                            className="btn btn-secondary present-link-button"
                            onClick={startCapture}
                            title="Mirror a native app window (e.g. JavaFX) into this slide — visible on a shared tab"
                        >
                            <AppWindow size={18} /> Show Window
                        </button>
                    )}
                </div>

                {polling && !appReady && (
                    <div className="present-command-status">
                        <LoaderCircle size={15} className="command-spinner" />
                        <span>Waiting for {slide.appUrl}…</span>
                    </div>
                )}

                {message && (
                    <div className={`present-command-status ${runState === 'error' ? 'present-command-status-error' : ''}`}>
                        {runState === 'error' ? <CircleAlert size={15} /> : <CircleCheck size={15} />}
                        <span>{message}</span>
                    </div>
                )}
            </Motion.div>
        </div>
    );
};

export default CommandSlide;
