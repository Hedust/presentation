import { render } from '@testing-library/react';
import { expect, test, vi } from 'vitest';
import { marked } from 'marked';
import Markdown from '../src/components/Markdown';
import PresentationMode from '../src/components/PresentationMode';

test('unchanged markdown is not parsed again and unsafe HTML stays sanitized', () => {
    const parse=vi.spyOn(marked,'parse');
    const text='**Safe** <img src="x" onerror="alert(1)"><script>alert(2)</script>';
    const {container,rerender}=render(<Markdown text={text} className="first" />);
    rerender(<Markdown text={text} className="second" />);
    expect(parse).toHaveBeenCalledTimes(1);
    expect(container.querySelector('strong').textContent).toBe('Safe');
    expect(container.querySelector('script')).toBeNull();
    expect(container.querySelector('img').hasAttribute('onerror')).toBe(false);
});

test.each([
    ['image',{image:'/example.png'},'img.present-image'],
    ['video',{image:'/example.mp4'},'video.present-video'],
    ['code',{code:'const answer = 42;'},'.present-code-panel'],
    ['text',{description:'**Text body**'},'.markdown-body strong'],
    ['link',{href:'https://example.com',linkText:'Open example'},'a.present-link-button'],
    ['command',{command:'echo sample',terminal:false},'.present-command-buttons'],
    ['command',{command:'echo sample',terminal:true},'.present-term-input'],
])('preserves %s slide content', (type,fields,selector) => {
    const {container}=render(<PresentationMode transitionMode="instant" slides={[{id:1,title:'Example',type,...fields}]} onExit={()=>{}} />);
    expect(container.querySelector(selector)).not.toBeNull();
});
