import { render } from '@testing-library/react';
import { expect, test } from 'vitest';
import SlideContent from '../src/components/SlideContent';
import { htmlToMarkdown } from '../src/utils/htmlToMarkdown';
import { renderMarkdown } from '../src/utils/markdown';
import { lineSet, slideBackground, slideFormat } from '../src/utils/slideFormat';
import { normalizeSlide } from '../src/utils/slideSchema';
import { addColumn, addRow, removeColumn, removeRow, tableCellAt } from '../src/utils/tableEdit';

test('a slide background is a hex colour or an image address, nothing else', () => {
    expect(slideBackground('#1E293B')).toBe('#1e293b');
    expect(slideBackground('/media/my photo.jpg')).toBe('center / cover no-repeat url("/media/my%20photo.jpg")');
    expect(slideBackground('https://example.com/a.png')).toContain('url("https://example.com/a.png")');
    for (const unsafe of ['red', 'url(javascript:alert(1))', '/media/a.png) no-repeat, url(https://evil.example/x', 'javascript:alert(1)', '#12', '']) {
        expect(slideBackground(unsafe)).toBe('');
    }
});

test('highlighted lines accept single numbers and ranges and skip the rest', () => {
    expect([...lineSet('2, 5-7')]).toEqual([2, 5, 6, 7]);
    expect([...lineSet(' 3 ,x, 0, 9-8, 4 - 5')]).toEqual([3, 4, 5]);
    expect(lineSet('').size).toBe(0);
});

test('element options are optional, validated and reach the slide frame', () => {
    const plain = normalizeSlide({ id: 1, type: 'image', title: 'Old deck' });
    expect(plain).toMatchObject({ imageSize: 'normal', imageFit: 'auto', imageCaption: '', codeSize: 'normal', codeHighlight: '', background: '' });
    expect(slideFormat(plain)).toEqual({ className: '', style: {} });
    const styled = normalizeSlide({ id: 2, type: 'image', imageSize: 'large', imageFit: 'contain', codeSize: 'small', background: '#111827', imageCaption: 'Figure 1' });
    expect(slideFormat(styled)).toEqual({ className: ' slide-image-contain', style: { '--slide-image-scale': 1.25, '--slide-code-scale': 0.8, background: '#111827' } });
    expect(normalizeSlide({ imageSize: 'huge', imageFit: 'stretch', background: 'red; position: fixed' })).toMatchObject({ imageSize: 'normal', imageFit: 'auto', background: '' });
});

test('an image caption is shown only when there is one', () => {
    const slide = { id: 1, type: 'image', title: 'Picture', image: '/media/a.png' };
    expect(render(<SlideContent currentSlide={slide} staticMedia />).container.querySelector('.present-image-caption')).toBeNull();
    const withCaption = render(<SlideContent currentSlide={{ ...slide, imageCaption: 'Figure 1' }} staticMedia />).container;
    expect(withCaption.querySelector('.present-image-caption').textContent).toBe('Figure 1');
});

test('rows and columns added or removed on the slide are written as a Markdown table', () => {
    const root = Object.assign(document.createElement('div'), { innerHTML: renderMarkdown('| A | B |\n| --- | --- |\n| 1 | 2 |\n| 3 | 4 |') });
    const cellWith = text => [...root.querySelectorAll('th, td')].find(cell => cell.textContent === text);
    expect(tableCellAt(cellWith('2').firstChild)).toBe(cellWith('2'));
    addRow(cellWith('2')).textContent = 'new';
    addColumn(cellWith('B')).textContent = 'C';
    expect(htmlToMarkdown(root)).toBe('| A | B | C |\n| --- | --- | --- |\n| 1 | 2 |  |\n|  | new |  |\n| 3 | 4 |  |');
    removeColumn(cellWith('A'));
    removeRow(cellWith('4'));
    expect(htmlToMarkdown(root)).toBe('| B | C |\n| --- | --- |\n| 2 |  |\n| new |  |');
    // The header row and the last body row stay.
    expect(removeRow(cellWith('B'))).toBeNull();
    removeRow(cellWith('new'));
    expect(removeRow(cellWith('2'))).toBeNull();
    expect(htmlToMarkdown(root)).toBe('| B | C |\n| --- | --- |\n| 2 |  |');
});
