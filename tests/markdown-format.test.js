import { expect, test } from 'vitest';
import { bold, bulletList, italic, link, numberedList, strikethrough } from '../src/utils/markdownFormat';

// «…» marks the selection, both in the field before the action and after it.
const run = (format, marked) => {
    const start = marked.indexOf('«');
    const end = marked.indexOf('»') - 1;
    const value = marked.replace('«', '').replace('»', '');
    const edit = format(value, start, end);
    const next = value.slice(0, edit.start) + edit.text + value.slice(edit.end);
    return `${next.slice(0, edit.selectionStart)}«${next.slice(edit.selectionStart, edit.selectionEnd)}»${next.slice(edit.selectionEnd)}`;
};

test.each([
    ['bold wraps the selection', bold, 'make it «bold»', 'make it **«bold»**'],
    ['bold again removes the surrounding markers', bold, 'make it **«bold»**', 'make it «bold»'],
    ['bold removes markers inside the selection', bold, 'make it «**bold**»', 'make it «bold»'],
    ['bold without a selection leaves the cursor between markers', bold, 'hello«» world', 'hello**«»** world'],
    ['surrounding spaces stay outside the markers', bold, 'a «word »here', 'a **«word»** here'],
    ['italic uses underscores', italic, 'an «idea»', 'an _«idea»_'],
    ['italic again removes its markers', italic, 'an _«idea»_', 'an «idea»'],
    ['italic inside bold keeps the bold markers', italic, '**«bold»**', '**_«bold»_**'],
    ['strikethrough wraps the selection', strikethrough, 'the «old» plan', 'the ~~«old»~~ plan'],
    ['bullets prefix every selected line', bulletList, '«one\ntwo»', '«- one\n- two»'],
    ['bullets again remove the prefixes', bulletList, '«- one\n- two»', '«one\ntwo»'],
    ['numbers count the selected lines', numberedList, '«one\ntwo»', '«1. one\n2. two»'],
    ['numbers again remove the prefixes', numberedList, '«1. one\n2. two»', '«one\ntwo»'],
    ['numbers replace bullets', numberedList, '«- one\n- two»', '«1. one\n2. two»'],
    ['blank lines are neither prefixed nor counted', numberedList, '«one\n\ntwo»', '«1. one\n\n2. two»'],
    ['a list applies to the line with the cursor', bulletList, 'intro\nit«»em', 'intro\n- it«»em'],
    ['a list can start on an empty line', bulletList, 'intro\n«»', 'intro\n- «»'],
    ['a selection ending at a line start leaves that line alone', bulletList, '«one\n»two', '«- one»\ntwo'],
    ['a link uses the selection as its text and selects the address', link, 'see «docs»', 'see [docs](«url»)'],
    ['a selected address becomes the link target', link, '«https://example.com»', '[«text»](https://example.com)'],
    ['a link without a selection selects its placeholder text', link, 'go «»', 'go [«text»](url)'],
])('%s', (_, format, before, after) => {
    expect(run(format, before)).toBe(after);
});
