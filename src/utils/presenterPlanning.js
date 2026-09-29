export function presenterPlan(slides, startingIndex, targetMinutes) {
    const start = Math.max(0, Math.min(slides.length - 1, startingIndex));
    const explicit = slides.map((slide) => Number.isFinite(slide.plannedSeconds) && slide.plannedSeconds > 0 ? slide.plannedSeconds * 1000 : 0);
    const session = explicit.slice(start);
    const target = targetMinutes * 60000;
    const totalExplicit = session.reduce((sum, duration) => sum + duration, 0);
    const automaticCount = session.filter((duration) => duration === 0).length;
    const automaticBudget = automaticCount ? Math.max(0, target - totalExplicit) / automaticCount : 0;
    let cursor = 0;
    const windows = explicit.map((duration, index) => {
        if (index < start) return null;
        const budget = duration || automaticBudget;
        const window = { start: cursor, end: cursor + budget, budget, automatic: !duration };
        cursor += budget;
        return window;
    });
    return { windows, excess: Math.max(0, totalExplicit - target), total: cursor };
}

export function presenterPace(window, elapsed) {
    if (!window) return { kind: 'outside', milliseconds: 0 };
    if (!window.budget) return { kind: 'unallocated', milliseconds: 0 };
    if (elapsed < window.start) return { kind: 'ahead', milliseconds: window.start - elapsed };
    if (elapsed > window.end) return { kind: 'behind', milliseconds: elapsed - window.end };
    return { kind: 'on-time', milliseconds: 0 };
}
