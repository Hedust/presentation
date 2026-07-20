import { useEffect, useRef, useState } from 'react';

// Pinned to the installed @mediapipe/tasks-vision version so the WASM matches the JS API.
const WASM_URL = 'https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.35/wasm';
const MODEL_URL = 'https://storage.googleapis.com/mediapipe-models/gesture_recognizer/gesture_recognizer/float16/1/gesture_recognizer.task';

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
        let stream = null;
        let videoEl = null;
        let recognizer = null;
        let rafId = 0;
        let lastDetect = 0;
        let candidate = null;
        let candidateFrames = 0;
        let armed = true;
        let lastTrigger = 0;

        const loop = () => {
            if (cancelled) return;
            const video = videoRef.current;
            const now = performance.now();

            if (recognizer && video && video.readyState >= 2 && now - lastDetect >= DETECT_INTERVAL_MS) {
                lastDetect = now;
                try {
                    const result = recognizer.recognizeForVideo(video, now);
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
                    console.error('Gesture recognition failed:', err);
                }
            }

            rafId = requestAnimationFrame(loop);
        };

        const start = async () => {
            setStatus('loading');
            try {
                stream = await navigator.mediaDevices.getUserMedia({
                    video: { width: 640, height: 480, facingMode: 'user' },
                    audio: false,
                });
                if (cancelled) {
                    stream.getTracks().forEach((track) => track.stop());
                    return;
                }

                videoEl = videoRef.current;
                if (!videoEl) throw new Error('Camera preview element missing');
                videoEl.srcObject = stream;
                await videoEl.play();

                // Loaded on demand — MediaPipe is heavy, and most sessions never enable gestures.
                const { FilesetResolver, GestureRecognizer } = await import('@mediapipe/tasks-vision');
                if (cancelled) return;
                const vision = await FilesetResolver.forVisionTasks(WASM_URL);
                recognizer = await GestureRecognizer.createFromOptions(vision, {
                    baseOptions: { modelAssetPath: MODEL_URL, delegate: 'GPU' },
                    runningMode: 'VIDEO',
                    numHands: 1,
                });
                if (cancelled) return;

                setStatus('active');
                rafId = requestAnimationFrame(loop);
            } catch (err) {
                console.error('Failed to start hand tracking:', err);
                if (!cancelled) setStatus('error');
            }
        };

        start();

        return () => {
            cancelled = true;
            cancelAnimationFrame(rafId);
            recognizer?.close();
            stream?.getTracks().forEach((track) => track.stop());
            if (videoEl) videoEl.srcObject = null;
        };
    }, [enabled, videoRef]);

    return { status, activeGesture };
};
