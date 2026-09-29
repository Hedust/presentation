import { useState } from 'react';

const key = 'presentation.presenter.preferences.v1';
const ranges = { notesFontSize: [14, 36, 20], previewRatio: [30, 75, 55], detailRatio: [35, 75, 60] };
const defaults = Object.fromEntries(Object.entries(ranges).map(([name, values]) => [name, values[2]]));

function readPreferences() {
    try {
        const saved = JSON.parse(localStorage.getItem(key));
        return Object.fromEntries(Object.entries(ranges).map(([name, [min, max, fallback]]) => {
            const value = saved?.[name];
            return [name, typeof value === 'number' && Number.isFinite(value) && value >= min && value <= max ? value : fallback];
        }));
    } catch { return defaults; }
}

export function usePresenterPreferences() {
    const [preferences, setPreferences] = useState(readPreferences);
    const updatePreference = (name, value) => {
        const [min, max] = ranges[name];
        if (!Number.isFinite(value)) return;
        const next = { ...preferences, [name]: Math.max(min, Math.min(max, value)) };
        setPreferences(next);
        try { localStorage.setItem(key, JSON.stringify(next)); } catch { /* Private view remains usable when storage is unavailable. */ }
    };
    return [preferences, updatePreference];
}
