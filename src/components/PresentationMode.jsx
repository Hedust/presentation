import { useState, useEffect, useRef, useCallback, useMemo } from 'react';
import { createPortal } from 'react-dom';
import { motion as Motion, AnimatePresence, useReducedMotion } from 'framer-motion';
import { X, ExternalLink, StickyNote, Camera, PictureInPicture2, Play, LoaderCircle, CircleCheck, CircleAlert, Eye, Maximize, Minimize, Square, AppWindow } from 'lucide-react';
import Markdown from './Markdown';
import SlideContent from './SlideContent';
import { waitForApp } from '../utils/waitForApp';
import { useHandGestures, GESTURE_NEXT, GESTURE_PREV } from '../utils/useHandGestures';
import { getTheme } from '../themes';
import { useTerminalSession } from '../utils/useTerminalSession';
import PresenterView from './PresenterView';
import { usePresenterTimer } from '../utils/usePresenterTimer';
import { revealCount } from '../utils/reveal';

const PresentMarkSVG = ({ size = 150 }) => (
    <svg width={size} height={size} viewBox="0 0 100 100" xmlns="http://www.w3.org/2000/svg">
        {/* outer ring */}
        <circle cx="50" cy="50" r="42" fill="none" strokeWidth="4" style={{ stroke: 'var(--line-strong)' }} />
        {/* accent arc */}
        <circle
            cx="50" cy="50" r="42" fill="none"
            strokeWidth="4" strokeLinecap="round"
            strokeDasharray="160 264" transform="rotate(-90 50 50)"
            style={{ stroke: 'var(--accent)' }}
        />
        {/* play glyph */}
        <path d="M42 36 L66 50 L42 64 Z" style={{ fill: 'var(--accent)' }} />
    </svg>
);

/* Per-theme emblems shown during the slide transition. */

/* Dungeon: torch flame — dark silhouette with a bright core. */
const FlameSVG = ({ size = 140 }) => (
    <svg width={size} height={size} viewBox="0 0 100 100" xmlns="http://www.w3.org/2000/svg">
        <path d="M50 6 C 60 22, 76 34, 76 56 C 76 74, 64 88, 50 92 C 36 88, 24 74, 24 56 C 24 44, 30 36, 34 30 C 34 40, 38 44, 42 46 C 40 34, 44 18, 50 6 Z" fill="#5c2e08" />
        <path d="M50 34 C 56 44, 64 50, 64 62 C 64 72, 58 79, 50 82 C 42 79, 36 72, 36 62 C 36 54, 41 48, 44 44 C 44 50, 46 53, 49 54 C 47 47, 48 40, 50 34 Z" fill="#ffdf9e" />
    </svg>
);

/* Studio: the clean monogram tile, echoing the brand mark. */
const StudioMarkSVG = ({ size = 120 }) => (
    <svg width={size} height={size} viewBox="0 0 100 100" xmlns="http://www.w3.org/2000/svg">
        <rect x="22" y="22" width="56" height="56" rx="12" fill="none" stroke="#06392e" strokeWidth="6" />
        <circle cx="50" cy="50" r="8" fill="#06392e" />
    </svg>
);

/* Space: a four-point warp star with a glowing core. */
const WarpStarSVG = ({ size = 130 }) => (
    <svg width={size} height={size} viewBox="0 0 100 100" xmlns="http://www.w3.org/2000/svg">
        <path d="M50 4 L59 41 L96 50 L59 59 L50 96 L41 59 L4 50 L41 41 Z" fill="#06304d" />
        <circle cx="50" cy="50" r="10" fill="#e6f7ff" />
    </svg>
);

const WIPE_EMBLEMS = {
    dungeon: FlameSVG,
    studio: StudioMarkSVG,
    space: WarpStarSVG,
};
// PrismLight with only the languages the deck uses — the full Prism build
// would pull every grammar (hundreds of kB) into the bundle.
/* Embedded terminal slide — runs a console program (e.g. a Java project)
   through /api/term/*, streams its output into the slide via SSE, and
   forwards typed input to the program's stdin. */
const TerminalCommandSlide = ({ slide }) => {
    const { running, starting, output, exitCode, error, inputValue, setInputValue, start, stop, sendInput } = useTerminalSession(slide);
    const [isFullscreen, setIsFullscreen] = useState(false);
    const outputRef = useRef(null);
    const shellRef = useRef(null);

    useEffect(() => {
        const handleFsChange = () => setIsFullscreen(!!document.fullscreenElement);
        document.addEventListener('fullscreenchange', handleFsChange);
        return () => document.removeEventListener('fullscreenchange', handleFsChange);
    }, []);

    // Keep the newest output in view.
    useEffect(() => {
        const el = outputRef.current;
        if (el) el.scrollTop = el.scrollHeight;
    }, [output]);

    const toggleFullscreen = () => {
        if (document.fullscreenElement) {
            document.exitFullscreen().catch(() => {});
        } else {
            shellRef.current?.requestFullscreen().catch(() => {});
        }
    };

    return (
        <div className="present-app-layout">
            <div className="present-app-header">
                <h2 className="present-app-title">{slide.title}</h2>
                <div className="present-app-actions">
                    {running ? (
                        <button type="button" className="glass camera-pip-button" onClick={stop}>
                            <Square size={13} /> Stop
                        </button>
                    ) : (
                        <button type="button" className="glass camera-pip-button" onClick={start} disabled={starting || !slide.command?.trim()}>
                            <Play size={13} /> {starting ? 'Starting…' : 'Run'}
                        </button>
                    )}
                    <button type="button" className="glass camera-pip-button" onClick={toggleFullscreen} title="Show the terminal full screen">
                        <Maximize size={13} /> Fullscreen
                    </button>
                </div>
            </div>

            <div ref={shellRef} className="glass present-term-shell">
                <pre ref={outputRef} className="present-term-output">
                    {output || (running ? '' : 'Press Run to start the program.')}
                </pre>
                <form className="present-term-input-row" onSubmit={sendInput}>
                    <span className="present-term-prompt">›</span>
                    <input
                        type="text"
                        className="present-term-input"
                        value={inputValue}
                        onChange={(e) => setInputValue(e.target.value)}
                        placeholder={running ? 'Type input for the program and press Enter…' : 'Program is not running'}
                        disabled={!running}
                    />
                </form>
                {isFullscreen && (
                    <button type="button" className="glass camera-pip-button present-app-fs-exit" onClick={toggleFullscreen}>
                        <Minimize size={13} /> Exit fullscreen
                    </button>
                )}
            </div>

            {(error || exitCode !== null) && (
                <div className={`present-command-status ${error || exitCode ? 'present-command-status-error' : ''}`}>
                    {error || exitCode ? <CircleAlert size={15} /> : <CircleCheck size={15} />}
                    <span>{error || `Process exited with code ${exitCode}`}</span>
                </div>
            )}
        </div>
    );
};

/* "Command" slide — launches a local command through the dev server's
   /api/run endpoint (see the command-runner plugin in vite.config.js).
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
    const [isFullscreen, setIsFullscreen] = useState(false);
    const [captureStream, setCaptureStream] = useState(null);
    const frameShellRef = useRef(null);
    const captureVideoRef = useRef(null);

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

    useEffect(() => {
        const handleFsChange = () => setIsFullscreen(!!document.fullscreenElement);
        document.addEventListener('fullscreenchange', handleFsChange);
        return () => document.removeEventListener('fullscreenchange', handleFsChange);
    }, []);

    const toggleFullscreen = () => {
        if (document.fullscreenElement) {
            document.exitFullscreen().catch(() => {});
        } else {
            frameShellRef.current?.requestFullscreen().catch(() => {});
        }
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
            const res = await fetch('/api/run', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ command: slide.command, cwd: slide.cwd || undefined }),
            });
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
            <Motion.div initial={instant ? false : { opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: instant ? 0 : quick ? 0.12 : 0.8 }} className="present-command-layout">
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

/* Private tools use a separate window. Share only the audience tab;
   sharing the entire screen can include the private window. */
const initNotesWindow = (win, theme) => {
    const doc = win.document;
    doc.head.replaceChildren();
    doc.title = 'Presenter view';
    const base = doc.createElement('base');
    base.href = document.baseURI;
    doc.head.appendChild(base);
    document.querySelectorAll('style, link[rel="stylesheet"]').forEach((node) => {
        doc.head.appendChild(node.cloneNode(true));
    });
    doc.documentElement.dataset.theme = theme;
    doc.body.className = 'presenter-window';
    doc.body.replaceChildren();
    const root = doc.createElement('div');
    doc.body.appendChild(root);
    return root;
};

const clampIndex = (index, length) => {
    if (length <= 0) {
        return 0;
    }

    return Math.min(Math.max(index, 0), length - 1);
};


const PresentationMode = ({ slides, onExit, initialIndex = 0, theme = 'dungeon', gesturesEnabled = false, onToggleGestures, showCameraPreview = true, transitionMode = 'classic', presenterMinutes = 5 }) => {
    const [currentIndex, setCurrentIndex] = useState(() => clampIndex(initialIndex, slides.length));
    const [revealStep, setRevealStep] = useState(0);
    const stepCounts = useMemo(() => slides.map(revealCount), [slides]);
    const stepCount = stepCounts[currentIndex] || 0;
    const step = Math.min(revealStep, stepCount);
    const [pokeballActive, setPokeballActive] = useState(false);
    const [showNotes, setShowNotes] = useState(false);
    const [notesError, setNotesError] = useState('');
    const [presenterWindow, setPresenterWindow] = useState(null);
    const notesWindowOpen = !!presenterWindow;
    const [controlsVisible, setControlsVisible] = useState(true);
    const presenterTimer = usePresenterTimer(presenterMinutes, slides[currentIndex]?.id);
    const [pipActive, setPipActive] = useState(false);
    const videoRef = useRef(null);
    const timeoutsRef = useRef([]);
    const notesWinRef = useRef(null);
    const notesCleanupRef = useRef(null);
    const notesRequestRef = useRef(0);
    const notesOpeningRef = useRef(false);
    const navLockedRef = useRef(false);
    const reduceMotion = useReducedMotion();
    const instant = reduceMotion || transitionMode === 'instant';
    const quick = transitionMode === 'quick';

    // Clear pending wipe timers and the notes window on unmount.
    useEffect(() => () => {
        notesRequestRef.current++;
        timeoutsRef.current.forEach(clearTimeout);
        notesCleanupRef.current?.();
        const win = notesWinRef.current;
        if (win && !win.closed) {
            try { win.close(); } catch { /* already gone */ }
        }
    }, []);

    const closeNotesWindow = useCallback(() => {
        const win = notesWinRef.current;
        notesWinRef.current = null;
        notesCleanupRef.current?.();
        notesCleanupRef.current = null;
        setPresenterWindow(null);
        if (win && !win.closed) {
            try { win.close(); } catch { /* already gone */ }
        }
    }, []);

    const toggleNotes = useCallback(async () => {
        if (notesOpeningRef.current) return;
        setNotesError('');
        if (notesWinRef.current && !notesWinRef.current.closed) {
            closeNotesWindow();
            return;
        }
        if (showNotes) {
            setShowNotes(false);
            return;
        }
        notesOpeningRef.current = true;
        const request = ++notesRequestRef.current;
        let win = null;
        if (window.documentPictureInPicture?.requestWindow) {
            try {
                win = await window.documentPictureInPicture.requestWindow({ width: 1000, height: 760 });
            } catch { /* denied or no user activation — fall back to a popup */ }
        }
        if (request !== notesRequestRef.current) {
            try { win?.close(); } catch { /* already closed */ }
            notesOpeningRef.current = false;
            return;
        }
        if (!win) {
            try {
                win = window.open('', 'presenter-notes', 'popup=yes,width=1000,height=760');
            } catch { win = null; }
        }
        notesOpeningRef.current = false;
        if (request !== notesRequestRef.current) {
            try { win?.close(); } catch { /* already closed */ }
            return;
        }
        if (win) {
            try {
                const root = initNotesWindow(win, theme);
                notesWinRef.current = win;
                setPresenterWindow({ win, root });
                const onClose = () => {
                    if (notesWinRef.current === win) {
                        notesWinRef.current = null;
                        notesCleanupRef.current?.();
                        notesCleanupRef.current = null;
                        setPresenterWindow(null);
                    }
                };
                win.addEventListener('pagehide', onClose);
                notesCleanupRef.current = () => win.removeEventListener('pagehide', onClose);
            } catch {
                notesWinRef.current = null;
                setPresenterWindow(null);
                try { win.close(); } catch { /* window became inaccessible */ }
                setNotesError('Notes window unavailable. Your notes remain hidden. Allow popups and retry.');
            }
        } else {
            setNotesError('Notes window blocked or unavailable. Your notes remain hidden. Allow popups and retry.');
        }
    }, [showNotes, closeNotesWindow, theme]);

    useEffect(() => {
        let hideTimer;
        const showControls = () => {
            setControlsVisible(true);
            clearTimeout(hideTimer);
            hideTimer = setTimeout(() => {
                if (!document.activeElement?.closest('.presentation-topbar, .presentation-nav')) setControlsVisible(false);
            }, 3000);
        };
        hideTimer = setTimeout(() => setControlsVisible(false), 3000);
        const events = ['pointermove', 'pointerdown', 'keydown', 'focusin', 'focusout'];
        events.forEach((event) => window.addEventListener(event, showControls));
        return () => {
            clearTimeout(hideTimer);
            events.forEach((event) => window.removeEventListener(event, showControls));
        };
    }, []);

    const triggerNav = useCallback((newIndex, entryStep = 0) => {
        if (navLockedRef.current) return;
        const clamped = clampIndex(newIndex, slides.length);
        if (clamped === currentIndex) { setRevealStep(entryStep); return; }
        const changeSlide = () => { setCurrentIndex(clamped); setRevealStep(entryStep); };
        if (instant) { changeSlide(); return; }
        navLockedRef.current = true;
        timeoutsRef.current.forEach(clearTimeout);
        timeoutsRef.current = [];
        if (!quick) setPokeballActive(true);
        // Swap the slide and its reveal state together under the 760ms wipe.
        if (quick) changeSlide();
        else timeoutsRef.current.push(setTimeout(changeSlide, 350));
        // Remove wipe overlay after animation completes
        timeoutsRef.current.push(setTimeout(() => { setPokeballActive(false); navLockedRef.current = false; timeoutsRef.current = []; }, quick ? 160 : 760));
    }, [currentIndex, slides.length, instant, quick]);

    const goToNext = useCallback(() => {
        if (navLockedRef.current) return;
        if (step < stepCount) setRevealStep(value => Math.min(value + 1, stepCount));
        else if (currentIndex < slides.length - 1) triggerNav(currentIndex + 1);
    }, [step, stepCount, currentIndex, slides.length, triggerNav]);
    const goToPrev = useCallback(() => {
        if (navLockedRef.current) return;
        if (step > 0) setRevealStep(value => Math.max(0, value - 1));
        else if (currentIndex > 0) triggerNav(currentIndex - 1, stepCounts[currentIndex - 1]);
    }, [step, currentIndex, stepCounts, triggerNav]);
    const canGoNext = step < stepCount || currentIndex < slides.length - 1;
    const canGoPrevious = step > 0 || currentIndex > 0;

    useEffect(() => {
        const handleKeyDown = (e) => {
            // Don't hijack keys while typing into an embedded input (e.g. the terminal).
            const tag = e.target?.tagName;
            if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || e.target?.isContentEditable) return;
            if (e.key === ' ' && (tag === 'BUTTON' || tag === 'A')) return;
            if (e.key === 'ArrowRight' || e.key === ' ') {
                e.preventDefault();
                goToNext();
            } else if (e.key === 'ArrowLeft') {
                e.preventDefault();
                goToPrev();
            } else if (e.key === 'Escape') {
                // While the embedded app is fullscreen, Esc only leaves fullscreen —
                // it must not also close the whole presentation.
                if (document.fullscreenElement) return;
                onExit();
            } else if (e.key === 'n' || e.key === 'N') {
                toggleNotes();
            } else if (e.key === 'c' || e.key === 'C') {
                onToggleGestures?.();
            }
        };

        window.addEventListener('keydown', handleKeyDown);
        return () => window.removeEventListener('keydown', handleKeyDown);
    }, [goToNext, goToPrev, onExit, onToggleGestures, toggleNotes]);

    const { status: cameraStatus, activeGesture } = useHandGestures({
        enabled: gesturesEnabled,
        videoRef,
        onNext: goToNext,
        onPrev: goToPrev,
    });

    // Track Picture-in-Picture state; exit PiP when the camera turns off.
    useEffect(() => {
        const video = videoRef.current;
        if (!gesturesEnabled || !video) return undefined;

        const handleEnter = () => setPipActive(true);
        const handleLeave = () => setPipActive(false);
        video.addEventListener('enterpictureinpicture', handleEnter);
        video.addEventListener('leavepictureinpicture', handleLeave);

        return () => {
            video.removeEventListener('enterpictureinpicture', handleEnter);
            video.removeEventListener('leavepictureinpicture', handleLeave);
            if (document.pictureInPictureElement === video) {
                document.exitPictureInPicture().catch(() => {});
            }
            setPipActive(false);
        };
    }, [gesturesEnabled]);

    const togglePip = async () => {
        const video = videoRef.current;
        if (!video) return;
        try {
            if (document.pictureInPictureElement === video) {
                await document.exitPictureInPicture();
            } else {
                await video.requestPictureInPicture();
            }
        } catch (err) {
            console.error('Picture-in-Picture failed:', err);
        }
    };

    const safeIndex = clampIndex(currentIndex, slides.length);
    const currentSlide = slides[safeIndex];

    // Keyboard navigation also works when the private window has focus.
    useEffect(() => {
        if (!presenterWindow) return;
        const { win } = presenterWindow;
        const navigate = (event) => {
            if (['INPUT', 'TEXTAREA', 'SELECT'].includes(event.target?.tagName) || event.target?.isContentEditable) return;
            if (event.key === ' ' && ['BUTTON', 'A'].includes(event.target?.tagName)) return;
            if (event.key === 'ArrowRight' || event.key === 'ArrowLeft' || event.key === ' ') {
                event.preventDefault();
                if (event.key === 'ArrowLeft') goToPrev();
                else goToNext();
            }
        };
        win.addEventListener('keydown', navigate);
        return () => win.removeEventListener('keydown', navigate);
    }, [presenterWindow, goToPrev, goToNext]);

    if (!currentSlide) {
        return (
            <div className="presentation-shell">
                <div className="app presentation-background" />
                <div className="presentation-topbar">
                    <button onClick={onExit} className="glass presentation-close">
                        <X size={24} />
                    </button>
                </div>
            </div>
        );
    }


    return (
        <div className={`presentation-shell ${controlsVisible ? '' : 'presentation-controls-hidden'}`}>
            {presenterWindow && createPortal(<PresenterView slides={slides} index={safeIndex} startingIndex={clampIndex(initialIndex, slides.length)} onNavigate={triggerNav} timer={presenterTimer} theme={theme}
                step={step} stepCount={stepCount} onNext={goToNext} onPrevious={goToPrev} canGoNext={canGoNext} canGoPrevious={canGoPrevious} />, presenterWindow.root)}
            <div className="app presentation-background" />

            {/* Theme-specific transition between slides */}
            {pokeballActive && (() => {
                const WipeEmblem = WIPE_EMBLEMS[theme] ?? FlameSVG;
                return (
                    <div className="pokeball-wipe">
                        <WipeEmblem size={130} />
                    </div>
                );
            })()}

            <div className="presentation-topbar">
                <div className="presentation-progress glass">
                    <PresentMarkSVG size={20} />
                    <span>{safeIndex + 1} / {slides.length}</span>
                </div>
                <div className="presentation-topbar-actions">
                    <button
                        onClick={() => onToggleGestures?.()}
                        className={`glass presentation-close presentation-notes-toggle ${gesturesEnabled ? 'presentation-notes-toggle-active' : ''}`}
                        title="Gesture control (C) — ✋ next, ✊ previous"
                        aria-label="Toggle camera gesture control"
                    >
                        <Camera size={20} />
                    </button>
                    <button
                        onClick={toggleNotes}
                        className={`glass presentation-close presentation-notes-toggle ${showNotes || notesWindowOpen ? 'presentation-notes-toggle-active' : ''}`}
                        title="Presenter notes (N) — floating window, hidden from a shared tab"
                        aria-label="Toggle presenter notes"
                    >
                        <StickyNote size={20} />
                    </button>
                    <button onClick={onExit} className="glass presentation-close" aria-label="Exit presentation">
                        <X size={24} />
                    </button>
                </div>
            </div>

            <button type="button" aria-label={step > 0 ? 'Previous step' : 'Previous slide'} disabled={!canGoPrevious} onClick={goToPrev} className="presentation-nav presentation-nav-prev" />
            <button type="button" aria-label={step < stepCount ? 'Next step' : 'Next slide'} disabled={!canGoNext} onClick={goToNext} className="presentation-nav presentation-nav-next" />

            {notesError && <div className="presenter-notes glass" role="alert">
                <p>{notesError}</p>
                <button className="btn btn-secondary" onClick={toggleNotes}>Retry notes window</button>
                <button className="btn btn-secondary" onClick={() => { setNotesError(''); setShowNotes(true); }}>Show notes on this slide (visible to audience)</button>
            </div>}

            {showNotes && !notesWindowOpen && (
                <div className="presenter-notes glass">
                    <p className="eyebrow">Presenter notes</p>
                    <p className="presenter-notes-text">
                        {currentSlide.notes?.trim() || 'No notes for this slide.'}
                    </p>
                </div>
            )}

            {gesturesEnabled && (
                <div className="camera-dock">
                    {/* The video element must stay mounted even when hidden —
                        MediaPipe reads frames from it for gesture recognition. */}
                    <video
                        ref={videoRef}
                        className={`camera-preview ${showCameraPreview && !pipActive ? '' : 'camera-preview-hidden'}`}
                        muted
                        playsInline
                    />
                    <div className="camera-dock-row">
                        <div className={`camera-status glass ${activeGesture ? 'camera-status-active' : ''}`}>
                            {cameraStatus === 'loading' && getTheme(theme).cameraLoading}
                            {cameraStatus === 'active' && (
                                activeGesture === GESTURE_NEXT ? '✋ Next slide!'
                                    : activeGesture === GESTURE_PREV ? '✊ Previous slide!'
                                        : pipActive ? 'Preview floating — hidden from share'
                                            : '✋ next · ✊ previous'
                            )}
                            {cameraStatus === 'error' && 'Camera unavailable — check permissions'}
                        </div>
                        {cameraStatus === 'active' && showCameraPreview && document.pictureInPictureEnabled && (
                            <button
                                type="button"
                                className={`glass camera-pip-button ${pipActive ? 'camera-status-active' : ''}`}
                                onClick={togglePip}
                                title={pipActive
                                    ? 'Bring the camera preview back into the page'
                                    : 'Pop the preview into a floating window — you see it, a shared tab/window does not'}
                            >
                                <PictureInPicture2 size={13} /> {pipActive ? 'Bring back' : 'Hide from share'}
                            </button>
                        )}
                    </div>
                </div>
            )}

            <AnimatePresence mode={instant || quick ? 'sync' : 'wait'}>
                <Motion.div
                    key={safeIndex}
                    initial={instant ? false : { opacity: 0, x: 20 }}
                    animate={{ opacity: 1, x: 0 }}
                    exit={{ opacity: 0, x: -20 }}
                    transition={{ duration: instant ? 0 : quick ? 0.12 : 0.4, ease: [0.23, 1, 0.32, 1] }}
                    className={`presentation-content${currentSlide.reveal ? ' presentation-reveal-content' : ''}`}
                    onClick={event => {
                        if (!currentSlide.reveal || ['command', 'video'].includes(currentSlide.type)) return;
                        if (event.target.closest('a, button, input, textarea, select, video, [contenteditable="true"]') || window.getSelection()?.toString()) return;
                        goToNext();
                    }}
                >
                    <SlideContent currentSlide={currentSlide} revealStep={step} instant={instant} quick={quick} commandContent={currentSlide.type === 'command' ? (currentSlide.terminal ? <TerminalCommandSlide key={currentSlide.id} slide={currentSlide} /> : <CommandSlide key={currentSlide.id} slide={currentSlide} instant={instant} quick={quick} />) : null} />
                </Motion.div>
            </AnimatePresence>
        </div>
    );
};

export default PresentationMode;
