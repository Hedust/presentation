import { expect, test } from 'vitest';
import { normalizeSlide, normalizeSlides } from '../src/utils/slideSchema';

test('text formatting survives normalization and unknown values fall back to the layout defaults', () => {
    expect(normalizeSlide({ titleSize: 'xlarge', textSize: 'small', textAlign: 'justify' })).toMatchObject({ titleSize: 'xlarge', textSize: 'small', textAlign: 'justify' });
    expect(normalizeSlide({})).toMatchObject({ titleSize: 'normal', textSize: 'normal', textAlign: 'auto' });
    expect(normalizeSlide({ titleSize: 'huge', textSize: 2, textAlign: 'middle' })).toMatchObject({ titleSize: 'normal', textSize: 'normal', textAlign: 'auto' });
    expect(normalizeSlide({ titleSize: 'constructor', textSize: 'toString', textAlign: 'constructor' })).toMatchObject({ titleSize: 'normal', textSize: 'normal', textAlign: 'auto' });
});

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
