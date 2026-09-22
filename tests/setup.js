import { afterEach, vi } from 'vitest';
import { cleanup } from '@testing-library/react';

if (typeof window !== 'undefined') Object.defineProperty(window, 'matchMedia', {
    writable: true,
    value: vi.fn(() => ({ matches: false, addEventListener() {}, removeEventListener() {}, addListener() {}, removeListener() {} })),
});
afterEach(() => { cleanup(); if (typeof localStorage !== 'undefined') localStorage.clear(); vi.unstubAllGlobals(); });
