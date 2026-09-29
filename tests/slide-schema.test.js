import { expect, test } from 'vitest';
import { normalizeSlides } from '../src/utils/slideSchema';

test('normalizeSlides keeps valid ids, replaces invalid ones and regenerates repeats', () => {
    const slides = normalizeSlides([
        { id: 'a', title: 'Keeps its id' },
        { title: 'No id' },
        { id: '', title: 'Empty id' },
        { id: { nested: true }, title: 'Object id' },
        { id: 'a', title: 'Repeated id' },
    ]);
    expect(slides.slice(0, 4).map(slide => slide.id)).toEqual(['a', 2, 3, 4]);
    expect(typeof slides[4].id).toBe('number');
    expect(new Set(slides.map(slide => slide.id)).size).toBe(5);
    expect(normalizeSlides([{}, {}], index => 100 + index).map(slide => slide.id)).toEqual([100, 101]);
});
