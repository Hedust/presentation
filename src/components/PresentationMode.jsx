import { useState, useEffect, useEffectEvent, useRef, useCallback, useMemo } from 'react';
import { createPortal } from 'react-dom';
import { m as Motion, AnimatePresence, LazyMotion, domAnimation, useReducedMotion } from 'framer-motion';
import { X, StickyNote, Camera, PictureInPicture2 } from 'lucide-react';
import SlideContent from './SlideContent';
import CommandSlide from './CommandSlide';
import TerminalCommandSlide from './TerminalCommandSlide';
import { PresentMark, WipeEmblem } from './PresentationEmblems';
import { useHandGestures, GESTURE_NEXT, GESTURE_PREV } from '../utils/useHandGestures';
import { getTheme } from '../themes';
import PresenterView from './PresenterView';
import { usePresenterTimer } from '../utils/usePresenterTimer';
import { revealCount } from '../utils/reveal';
import { slideFormat } from '../utils/slideFormat';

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
    const [openedAt] = useState(currentIndex);
    const [revealStep, setRevealStep] = useState(0);
    const stepCounts = useMemo(() => slides.map(revealCount), [slides]);
    const stepCount = stepCounts[currentIndex] || 0;
    const step = Math.min(revealStep, stepCount);
    const [wipeActive, setWipeActive] = useState(false);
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
        if (!quick) setWipeActive(true);
        // Swap the slide and its reveal state together under the 760ms wipe.
        if (quick) changeSlide();
        else timeoutsRef.current.push(setTimeout(changeSlide, 350));
        // Remove wipe overlay after animation completes
        timeoutsRef.current.push(setTimeout(() => { setWipeActive(false); navLockedRef.current = false; timeoutsRef.current = []; }, quick ? 160 : 760));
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

    // Effect Events see the latest navigation state, so the keyboard listeners
    // are registered once instead of after every step and parent render.
    const handleKeyDown = useEffectEvent((e) => {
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
    });

    useEffect(() => {
        const listener = (event) => handleKeyDown(event);
        window.addEventListener('keydown', listener);
        return () => window.removeEventListener('keydown', listener);
    }, []);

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

    // Warm the cache with the next image slide (it opens on its first stage,
    // slide.image) so the picture doesn't pop in after the transition.
    const nextImage = slides[safeIndex + 1]?.type === 'image' ? slides[safeIndex + 1].image : '';
    useEffect(() => {
        if (nextImage) new Image().src = nextImage;
    }, [nextImage]);

    // Keyboard navigation also works when the private window has focus.
    const handlePresenterKeyDown = useEffectEvent((event) => {
        if (['INPUT', 'TEXTAREA', 'SELECT'].includes(event.target?.tagName) || event.target?.isContentEditable) return;
        if (event.key === ' ' && ['BUTTON', 'A'].includes(event.target?.tagName)) return;
        if (event.key === 'ArrowRight' || event.key === 'ArrowLeft' || event.key === ' ') {
            event.preventDefault();
            if (event.key === 'ArrowLeft') goToPrev();
            else goToNext();
        }
    });

    useEffect(() => {
        if (!presenterWindow) return;
        const { win } = presenterWindow;
        const navigate = (event) => handlePresenterKeyDown(event);
        win.addEventListener('keydown', navigate);
        return () => win.removeEventListener('keydown', navigate);
    }, [presenterWindow]);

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

    const format = slideFormat(currentSlide);

    return (
        <div className={`presentation-shell ${controlsVisible ? '' : 'presentation-controls-hidden'}`}>
            {presenterWindow && createPortal(<PresenterView slides={slides} index={safeIndex} startingIndex={clampIndex(initialIndex, slides.length)} onNavigate={triggerNav} timer={presenterTimer} theme={theme}
                step={step} stepCount={stepCount} onNext={goToNext} onPrevious={goToPrev} canGoNext={canGoNext} canGoPrevious={canGoPrevious} />, presenterWindow.root)}
            <div className="app presentation-background" />

            {/* Theme-specific transition between slides */}
            {wipeActive && (
                <div className="slide-wipe">
                    <WipeEmblem theme={theme} size={130} />
                </div>
            )}

            <div className="presentation-topbar">
                <div className="presentation-progress glass">
                    <PresentMark size={20} />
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

            {/* Shown with the controls until the presenter first moves on. */}
            {safeIndex === openedAt && step === 0 && <p className="presentation-keys glass">
                <span><kbd>←</kbd><kbd>→</kbd> or <kbd>Space</kbd> move</span>
                <span><kbd>N</kbd> notes</span>
                <span><kbd>C</kbd> gestures</span>
                <span><kbd>Esc</kbd> exit</span>
            </p>}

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

            {/* Every animated element lives below this point. LazyMotion keeps
                framer's animation features in this lazily loaded chunk; outside
                it (editor previews, print) slides render instantly. */}
            <LazyMotion features={domAnimation}>
                <AnimatePresence mode={instant || quick ? 'sync' : 'wait'}>
                    <Motion.div
                        key={safeIndex}
                        initial={instant ? false : { opacity: 0, x: 20 }}
                        animate={{ opacity: 1, x: 0 }}
                        exit={{ opacity: 0, x: -20 }}
                        transition={{ duration: instant ? 0 : quick ? 0.12 : 0.4, ease: [0.23, 1, 0.32, 1] }}
                        className={`presentation-content${currentSlide.reveal ? ' presentation-reveal-content' : ''}${format.className}`}
                        style={format.style}
                        onClick={event => {
                            if (!currentSlide.reveal || ['command', 'video'].includes(currentSlide.type)) return;
                            if (event.target.closest('a, button, input, textarea, select, video, [contenteditable="true"]') || window.getSelection()?.toString()) return;
                            goToNext();
                        }}
                    >
                        <SlideContent currentSlide={currentSlide} revealStep={step} instant={instant} quick={quick} commandContent={currentSlide.type === 'command' ? (currentSlide.terminal ? <TerminalCommandSlide key={currentSlide.id} slide={currentSlide} /> : <CommandSlide key={currentSlide.id} slide={currentSlide} instant={instant} quick={quick} />) : null} />
                    </Motion.div>
                </AnimatePresence>
            </LazyMotion>
        </div>
    );
};

export default PresentationMode;
