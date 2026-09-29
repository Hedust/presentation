import { useEffect, useLayoutEffect, useRef, useState } from 'react';

// Settle at navigation and pause boundaries, not just on the display tick.
function settle(clock) {
    const now = Date.now();
    const delta = clock.running ? Math.max(0, now - clock.last) : 0;
    clock.elapsed += delta;
    if (clock.slideId != null) clock.slides.set(clock.slideId, (clock.slides.get(clock.slideId) || 0) + delta);
    clock.last = now;
    return { elapsed: clock.elapsed, slideElapsed: Object.fromEntries(clock.slides), running: clock.running };
}

export function usePresenterTimer(initialMinutes = 5, slideId) {
    const [minutes, setMinutes] = useState(() => Number.isFinite(Number(initialMinutes)) && Number(initialMinutes) > 0 ? Number(initialMinutes) : 5);
    const [snapshot, setSnapshot] = useState({ elapsed: 0, slideElapsed: {}, running: true });
    const [resetVersion, setResetVersion] = useState(0);
    const clock = useRef(null);

    useLayoutEffect(() => {
        clock.current ??= { last: Date.now(), elapsed: 0, slides: new Map(), running: true, slideId };
        if (clock.current.slideId === slideId) return;
        setSnapshot(settle(clock.current));
        clock.current.slideId = slideId;
    }, [slideId]);

    useEffect(() => {
        const interval = setInterval(() => {
            if (clock.current.running) setSnapshot(settle(clock.current));
        }, 1000);
        return () => clearInterval(interval);
    }, [resetVersion]);

    const toggle = () => {
        settle(clock.current);
        clock.current.running = !clock.current.running;
        setSnapshot(settle(clock.current));
        setResetVersion(value => value + 1);
    };
    const reset = () => {
        clock.current = { ...clock.current, last: Date.now(), elapsed: 0, slides: new Map() };
        setSnapshot(settle(clock.current));
        setResetVersion(value => value + 1);
    };
    return { ...snapshot, toggle, reset, minutes, setMinutes };
}
