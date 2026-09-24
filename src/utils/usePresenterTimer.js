import { useEffect, useRef, useState } from 'react';

export function usePresenterTimer(initialMinutes = 5) {
    const [minutes, setMinutes] = useState(() => Number(initialMinutes) > 0 ? Number(initialMinutes) : 5);
    const [elapsed, setElapsed] = useState(0);
    const [running, setRunning] = useState(true);
    const clock = useRef(null);
    useEffect(() => {
        clock.current ??= { started: Date.now(), accumulated: 0 };
        if (!running) return;
        const timer = setInterval(() => {
            setElapsed(clock.current.accumulated + Date.now() - clock.current.started);
        }, 1000);
        return () => clearInterval(timer);
    }, [running]);
    const toggle = () => {
        if (running) {
            clock.current.accumulated += Date.now() - clock.current.started;
            setElapsed(clock.current.accumulated);
        } else {
            clock.current.started = Date.now();
        }
        setRunning(!running);
    };
    const reset = () => {
        clock.current = { started: Date.now(), accumulated: 0 };
        setElapsed(0);
    };
    return { elapsed, running, toggle, reset, minutes, setMinutes };
}
