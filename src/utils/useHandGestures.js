import { useEffect, useRef, useState } from 'react';

import { createGestureEngine } from './gestureEngine';

export const GESTURE_NEXT = 'Open_Palm';
export const GESTURE_PREV = 'Closed_Fist';

const MIN_SCORE = 0.6;
// A gesture must hold for this many processed frames before it counts —
// filters out single-frame misdetections.
const STABLE_FRAMES = 3;
// Minimum time between two triggers, and the hand must also relax
// (drop the gesture) before it can trigger again.
const COOLDOWN_MS = 1500;
// Process at ~15 fps; full 60 fps recognition just burns CPU.
const DETECT_INTERVAL_MS = 66;

/**
 * Watches the webcam for hand gestures while `enabled` is true.
 * Open palm fires onNext, closed fist fires onPrev.
 * Returns { status: 'idle'|'loading'|'active'|'error', activeGesture }.
 */
export const useHandGestures = ({ enabled, videoRef, onNext, onPrev }) => {
    const [status, setStatus] = useState('idle');
    const [activeGesture, setActiveGesture] = useState(null);

    // Keep the latest handlers in a ref so slide changes don't restart the camera.
    const handlersRef = useRef({ onNext, onPrev });
    handlersRef.current = { onNext, onPrev };

    useEffect(() => {
        if (!enabled) {
            setStatus('idle');
            setActiveGesture(null);
            return undefined;
        }

        let cancelled = false;
        const abort = new AbortController();
        let stream = null;
        let videoEl = null;
        let recognizer = null;
        let rafId = 0;
        let lastDetect = 0;
        let candidate = null;
        let candidateFrames = 0;
        let armed = true;
        let lastTrigger = 0;
        let lastVideoTime = -1;

        const release = () => {
            cancelAnimationFrame(rafId);
            abort.abort();
            recognizer?.close();
            recognizer = null;
            // A late completion from an old effect must not detach a newer camera.
            if (stream && videoEl?.srcObject === stream) videoEl.srcObject = null;
            stream?.getTracks().forEach((track) => track.stop());
            stream = null;
        };

        const loop = async () => {
            if (cancelled) return;
            const video = videoRef.current;
            const now = performance.now();

            if (recognizer && video && video.readyState >= 2 && video.currentTime !== lastVideoTime && now - lastDetect >= DETECT_INTERVAL_MS) {
                lastDetect = now;
                lastVideoTime = video.currentTime;
                try {
                    const result = await recognizer.recognize(video, now);
                    if (cancelled) return;
                    const top = result.gestures?.[0]?.[0];
                    const name = top && top.score >= MIN_SCORE ? top.categoryName : null;

                    if (name === candidate) {
                        candidateFrames += 1;
                    } else {
                        candidate = name;
                        candidateFrames = 1;
                    }

                    const actionable = candidate === GESTURE_NEXT || candidate === GESTURE_PREV;
                    const stable = actionable && candidateFrames >= STABLE_FRAMES;

                    // Re-arm once the hand relaxes out of both control gestures.
                    if (!actionable) armed = true;

                    setActiveGesture(stable ? candidate : null);

                    if (stable && armed && now - lastTrigger >= COOLDOWN_MS) {
                        armed = false;
                        lastTrigger = now;
                        if (candidate === GESTURE_NEXT) handlersRef.current.onNext();
                        else handlersRef.current.onPrev();
                    }
                } catch (err) {
                    if (cancelled) return;
                    release();
                    setStatus('error');
                    setActiveGesture(null);
                    console.error('Gesture recognition failed:', err);
                    return;
                }
            }

            if (!cancelled) rafId = requestAnimationFrame(loop);
        };

        const start = async () => {
            setStatus('loading');
            try {
                stream = await navigator.mediaDevices.getUserMedia({
                    video: { width: 640, height: 480, facingMode: 'user' },
                    audio: false,
                });
                if (cancelled) {
                    release();
                    return;
                }

                videoEl = videoRef.current;
                if (!videoEl) throw new Error('Camera preview element missing');
                videoEl.srcObject = stream;
                await videoEl.play();
                if (cancelled) return;

                recognizer = await createGestureEngine(abort.signal);
                if (cancelled) { release(); return; }

                setStatus('active');
                if (!cancelled) rafId = requestAnimationFrame(loop);
            } catch (err) {
                release();
                if (!cancelled) {
                    console.error('Failed to start hand tracking:', err);
                    setStatus('error');
                }
            }
        };

        start();

        return () => {
            cancelled = true;
            release();
        };
    }, [enabled, videoRef]);

    return { status, activeGesture };
};
