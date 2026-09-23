import { useCallback, useReducer } from 'react';

const HISTORY_LIMIT = 60;

function reducer(state, action) {
    if (action.type === 'undo') {
        if (!state.past.length) return state;
        return { past: state.past.slice(0, -1), present: state.past.at(-1), future: [state.present, ...state.future], group: null };
    }
    if (action.type === 'redo') {
        if (!state.future.length) return state;
        return { past: [...state.past, state.present].slice(-HISTORY_LIMIT), present: state.future[0], future: state.future.slice(1), group: null };
    }
    if (action.type === 'end-group') return { ...state, group: null };
    const next = typeof action.value === 'function' ? action.value(state.present) : action.value;
    if (next === state.present) return state;
    const grouped = action.group && action.group === state.group && action.time - state.time < 1000;
    return {
        past: grouped ? state.past : [...state.past, state.present].slice(-HISTORY_LIMIT),
        present: next, future: [], group: action.group, time: action.time,
    };
}

export function useDeckHistory(initialSlides) {
    const [state, dispatch] = useReducer(reducer, { past: [], present: initialSlides, future: [], group: null });
    const update = useCallback((value, group = null) => dispatch({ type: 'update', value, group, time: Date.now() }), []);
    const undo = useCallback(() => dispatch({ type: 'undo' }), []);
    const redo = useCallback(() => dispatch({ type: 'redo' }), []);
    const endGroup = useCallback(() => dispatch({ type: 'end-group' }), []);
    return { slides: state.present, update, undo, redo, endGroup, canUndo: !!state.past.length, canRedo: !!state.future.length };
}
