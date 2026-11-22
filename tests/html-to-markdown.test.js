import { expect, test } from 'vitest';
import { htmlToMarkdown } from '../src/utils/htmlToMarkdown';
import { renderMarkdown, safeInlineStyle } from '../src/utils/markdown';

const dom = html => Object.assign(document.createElement('div'), { innerHTML: html });
const roundTrip = markdown => htmlToMarkdown(dom(renderMarkdown(markdown)));

// Editing on the slide must not change text the user did not touch.
test.each([
    ['a paragraph with a line break', 'First line\nsecond line\n\nNew paragraph'],
    ['inline formatting', 'Plain **bold** _italic_ ~~gone~~ `for_each` and [a link](https://example.com)'],
    ['a table like the decks use', '| Tier | Way out | Reachable |\n| --- | --- | --- |\n| Public | Internet Gateway | Yes |\n| Server | NAT Gateway | No |'],
    ['an aligned table with code', '| Feature | Result |\n| :--- | ---: |\n| Non-root user | Runs as `node` |'],
    ['bullets', '- No public IPs on the servers\n- No SSH, admin access goes through AWS Systems Manager'],
    ['nested and numbered lists', '1. First\n2. Second\n   - inner a\n   - inner b\n3. Third'],
    ['bullets with code', '- `1a` + `8081`\n- `1b` + `8082`'],
    ['a heading, quote and rule', '## Heading\n\n> Quoted **text**\n\n---\n\nAfter'],
    ['a code block', '```js\nconst a = 1;\n```'],
    ['coloured and resized words', 'A <span style="color:#ef4444">red</span> and <span style="font-size:1.3em">large **bold**</span> word'],
])('%s survives a round trip unchanged', (name, markdown) => {
    expect(roundTrip(markdown)).toBe(markdown);
});

test('what the browser inserts while editing becomes Markdown', () => {
    expect(htmlToMarkdown(dom('<p>Make <b>this </b>bold, <i>that</i> italic and <strike>this</strike> gone</p>'))).toBe('Make **this** bold, _that_ italic and ~~this~~ gone');
    expect(htmlToMarkdown(dom('<p>A <font color="#22c55e">green</font> and <span style="color: rgb(59, 130, 246); font-size: 1.6em;">big blue</span> word</p>')))
        .toBe('A <span style="color:#22c55e">green</span> and <span style="color:#3b82f6;font-size:1.6em">big blue</span> word');
    expect(htmlToMarkdown(dom('<div>typed line</div><div>next line</div><ul><li>one</li><li>two</li></ul>'))).toBe('typed line\n\nnext line\n\n- one\n- two');
});

test('typed characters that look like Markdown stay literal', () => {
    const typed = '2 * 3 = 6, a_b stays, [not a link] and <b> is text';
    const markdown = htmlToMarkdown(dom(`<p>${typed.replace(/</g, '&lt;')}</p><p># not a heading</p><p>- not a bullet</p>`));
    const shown = dom(renderMarkdown(markdown));
    expect([...shown.children].map(node => `${node.tagName}:${node.textContent}`)).toEqual([`P:${typed}`, 'P:# not a heading', 'P:- not a bullet']);
});

test('only text colour and size survive as inline style', () => {
    expect(safeInlineStyle('color: #EF4444; font-size: 1.3em')).toBe('color:#ef4444;font-size:1.3em');
    expect(safeInlineStyle('color: red; font-size: 40px; position: fixed; background: url(x)')).toBe('');
    expect(safeInlineStyle('font-size: 9em')).toBe('');
    const html = renderMarkdown('<span style="color:#ef4444;position:fixed;background:url(javascript:1)" onclick="x()">hi</span> <p style="display:none">gone</p>');
    expect(html).toContain('<span style="color:#ef4444">hi</span>');
    expect(html).not.toMatch(/position|background|onclick|display/);
});
