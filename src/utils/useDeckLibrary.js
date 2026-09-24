import { useCallback, useEffect, useState } from 'react';
import { ensureUniqueIds, normalizeSlide } from './slideSchema';
import { isValidTheme } from '../themes';

const KEY = 'presentation-library';

function loadLibrary(legacy) {
    try {
        const raw = localStorage.getItem(KEY);
        if (raw) {
            const data = JSON.parse(raw);
            if (data.version !== 1 || !Array.isArray(data.decks) || !data.decks.length) throw new Error('Invalid library');
            const ids = new Set();
            const decks = data.decks.map(deck => {
                if (!deck || typeof deck.id !== 'string' || !deck.id || ids.has(deck.id) || !Array.isArray(deck.slides)) throw new Error('Invalid deck');
                ids.add(deck.id);
                return {
                    id: deck.id, name: typeof deck.name === 'string' ? deck.name : 'Untitled presentation',
                    slides: ensureUniqueIds(deck.slides.map((s, i) => normalizeSlide(s, i + 1))),
                    theme: isValidTheme(deck.theme) ? deck.theme : 'dungeon',
                    transitionMode: ['classic', 'quick', 'instant'].includes(deck.transitionMode) ? deck.transitionMode : 'classic',
                    presenterMinutes: Number.isFinite(deck.presenterMinutes) ? Math.min(240, Math.max(1, deck.presenterMinutes)) : 5,
                    importBackup: Array.isArray(deck.importBackup) ? ensureUniqueIds(deck.importBackup.map((s, i) => normalizeSlide(s, i + 1))) : null,
                    updatedAt: typeof deck.updatedAt === 'string' ? deck.updatedAt : '',
                };
            });
            if (!ids.has(data.activeId)) throw new Error('Missing active deck');
            return { decks, activeId: data.activeId, loadError: '' };
        }
        const first = { ...legacy(), id: crypto.randomUUID() };
        return { decks: [first], activeId: first.id, loadError: '' };
    } catch {
        const first = { ...legacy(), id: crypto.randomUUID() };
        return { decks: [first], activeId: first.id, loadError: 'The saved presentation library could not be loaded. Its original storage has been left untouched. Export your current deck for safekeeping.' };
    }
}

export function useDeckLibrary(legacy) {
    const [state, setState] = useState(() => loadLibrary(legacy));
    const [saveError, setSaveError] = useState('');
    useEffect(() => {
        if (state.loadError || state.decks.some(d => d.blocked)) return;
        try {
            localStorage.setItem(KEY, JSON.stringify({ version: 1, activeId: state.activeId, decks: state.decks }));
            // Report the external storage operation's result, including recovery after a quota failure.
            // eslint-disable-next-line react-hooks/set-state-in-effect
            setSaveError('');
        } catch {
            setSaveError('The presentation library could not be saved in this browser. Keep this page open and export each changed deck before closing it.');
        }
    }, [state]);

    const update = useCallback((id, changes) => setState(current => {
        const deck = current.decks.find(d => d.id === id);
        if (!deck || Object.keys(changes).every(key => deck[key] === changes[key])) return current;
        return { ...current, decks: current.decks.map(d => d.id === id ? { ...d, ...changes, updatedAt: new Date().toISOString() } : d) };
    }), []);
    const select = useCallback(id => setState(current => current.decks.some(d => d.id === id) ? { ...current, activeId: id } : current), []);
    const create = useCallback((source = null) => {
        const id = crypto.randomUUID();
        const deck = source
            ? { ...source, id, name: `${source.name || 'Untitled presentation'} copy`, importBackup: null, blocked: false, error: '' }
            : { id, name: 'Untitled presentation', slides: [], theme: 'studio', transitionMode: 'quick', presenterMinutes: 5, importBackup: null };
        setState(current => ({ ...current, activeId: id, decks: [...current.decks, { ...deck, updatedAt: new Date().toISOString() }] }));
    }, []);
    const blockedDeck = state.decks.find(d => d.blocked);
    return { ...state, active: state.decks.find(d => d.id === state.activeId), legacyProtected: !!(state.loadError || blockedDeck), error: state.loadError || saveError || (blockedDeck ? 'The original deck could not be loaded. Library saving is paused to protect it. Open that deck and import a backup or edit it to resume saving.' : ''), update, select, create };
}
