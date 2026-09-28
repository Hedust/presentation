import { useCallback, useEffect, useState } from 'react';
import { ensureUniqueIds, normalizeSlide } from './slideSchema';
import { isValidTheme } from '../themes';

const KEY = 'presentation-library';

const blankDeck = id => ({ id, name: 'Untitled presentation', slides: [], theme: 'studio', transitionMode: 'quick', presenterMinutes: 5, importBackup: null, sourceFile: null, updatedAt: new Date().toISOString() });

function loadLibrary(legacy) {
    try {
        const raw = localStorage.getItem(KEY);
        if (raw) {
            const data = JSON.parse(raw);
            if (data.version !== 1 || !Array.isArray(data.decks) || !data.decks.length) throw new Error('Invalid library');
            const ids = new Set();
            const readDeck = deck => {
                if (!deck || typeof deck.id !== 'string' || !deck.id || ids.has(deck.id) || !Array.isArray(deck.slides)) throw new Error('Invalid deck');
                ids.add(deck.id);
                return {
                    id: deck.id, name: typeof deck.name === 'string' ? deck.name : 'Untitled presentation',
                    sourceFile: typeof deck.sourceFile === 'string' && deck.sourceFile ? deck.sourceFile : null,
                    slides: ensureUniqueIds(deck.slides.map((s, i) => normalizeSlide(s, i + 1))),
                    theme: isValidTheme(deck.theme) ? deck.theme : 'dungeon',
                    transitionMode: ['classic', 'quick', 'instant'].includes(deck.transitionMode) ? deck.transitionMode : 'classic',
                    presenterMinutes: Number.isFinite(deck.presenterMinutes) ? Math.min(240, Math.max(1, deck.presenterMinutes)) : 5,
                    importBackup: Array.isArray(deck.importBackup) ? ensureUniqueIds(deck.importBackup.map((s, i) => normalizeSlide(s, i + 1))) : null,
                    updatedAt: typeof deck.updatedAt === 'string' ? deck.updatedAt : '',
                };
            };
            const decks = data.decks.map(readDeck);
            if (!ids.has(data.activeId)) throw new Error('Missing active deck');
            if (data.deletedDecks !== undefined && !Array.isArray(data.deletedDecks)) throw new Error('Invalid deleted decks');
            const deletedDecks = (data.deletedDecks ?? []).map(entry => {
                if (!entry || !Number.isSafeInteger(entry.index) || entry.index < 0) throw new Error('Invalid deleted deck');
                return { deck: readDeck(entry.deck), index: entry.index };
            });
            return { decks, deletedDecks, activeId: data.activeId, loadError: '' };
        }
        const first = { ...legacy(), id: crypto.randomUUID() };
        return { decks: [first], deletedDecks: [], activeId: first.id, loadError: '' };
    } catch {
        const first = { ...legacy(), id: crypto.randomUUID() };
        return { decks: [first], deletedDecks: [], activeId: first.id, loadError: 'The saved presentation library could not be loaded. Its original storage has been left untouched. Export your current deck for safekeeping.' };
    }
}

export function useDeckLibrary(legacy) {
    const [state, setState] = useState(() => loadLibrary(legacy));
    const [saveError, setSaveError] = useState('');
    useEffect(() => {
        if (state.loadError || state.decks.some(d => d.blocked)) return;
        try {
            localStorage.setItem(KEY, JSON.stringify({ version: 1, activeId: state.activeId, decks: state.decks, deletedDecks: state.deletedDecks }));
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
    const create = useCallback((source = null, name) => {
        const id = crypto.randomUUID();
        const deck = source
            ? { ...source, id, name: name ?? `${source.name || 'Untitled presentation'} copy`, sourceFile: null, importBackup: null, blocked: false, error: '' }
            : blankDeck(id);
        setState(current => ({ ...current, activeId: id, decks: [...current.decks, { ...deck, updatedAt: new Date().toISOString() }] }));
    }, []);
    const remove = useCallback(id => {
        const replacement = blankDeck(crypto.randomUUID());
        setState(current => {
            if (current.loadError || current.decks.some(deck => deck.blocked)) return current;
            const index = current.decks.findIndex(deck => deck.id === id);
            if (index < 0) return current;
            const decks = current.decks.filter(deck => deck.id !== id);
            if (!decks.length) decks.push(replacement);
            return { ...current, decks,
                activeId: current.activeId === id ? decks[Math.min(index, decks.length - 1)].id : current.activeId,
                deletedDecks: [...current.deletedDecks, { deck: current.decks[index], index }],
            };
        });
    }, []);
    const undoDelete = useCallback(() => setState(current => {
        const entry = current.deletedDecks.at(-1);
        if (!entry || current.loadError || current.decks.some(deck => deck.blocked)) return current;
        // A file may have been reopened since deletion. Restore the old edits as
        // an independent copy without taking over the newly opened file's link.
        const deck = entry.deck.sourceFile && current.decks.some(item => item.sourceFile === entry.deck.sourceFile)
            ? { ...entry.deck, sourceFile: null } : entry.deck;
        const decks = [...current.decks];
        decks.splice(Math.min(entry.index, decks.length), 0, deck);
        return { ...current, decks, activeId: deck.id, deletedDecks: current.deletedDecks.slice(0, -1) };
    }), []);
    const openFile = useCallback(file => {
        const id = crypto.randomUUID();
        const normalized = slides => slides.map((slide, index) => normalizeSlide(slide, index + 1));
        const fileContent = JSON.stringify(normalized(file.slides));
        setState(current => {
            const active = current.decks.find(deck => deck.id === current.activeId);
            // Older imports have no source path. Adopt only an exact name/content match;
            // prefer the active copy and never merge same-name decks with different notes.
            const matchesLegacy = deck => deck && !deck.sourceFile && !deck.blocked && deck.name === file.name && JSON.stringify(normalized(deck.slides)) === fileContent;
            const existing = current.decks.find(deck => deck.sourceFile === file.path)
                || (matchesLegacy(active) ? active : current.decks.find(matchesLegacy));
            if (existing) {
                return { ...current, activeId: existing.id, decks: existing.sourceFile ? current.decks : current.decks.map(deck => deck.id === existing.id ? { ...deck, sourceFile: file.path } : deck) };
            }
            const deck = { ...active, id, name: file.name, slides: ensureUniqueIds(normalized(file.slides)), sourceFile: file.path, importBackup: null, blocked: false, error: '', updatedAt: new Date().toISOString() };
            return { ...current, activeId: id, decks: [...current.decks, deck] };
        });
    }, []);
    const blockedDeck = state.decks.find(d => d.blocked);
    return { ...state, active: state.decks.find(d => d.id === state.activeId), legacyProtected: !!(state.loadError || blockedDeck), error: state.loadError || saveError || (blockedDeck ? 'The original deck could not be loaded. Library saving is paused to protect it. Open that deck and import a backup or edit it to resume saving.' : ''), update, select, create, openFile, remove, undoDelete };
}
