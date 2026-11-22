import { PrismLight as SyntaxHighlighter } from 'react-syntax-highlighter';
import jsGrammar from 'react-syntax-highlighter/dist/esm/languages/prism/javascript';
import { vscDarkPlus } from 'react-syntax-highlighter/dist/esm/styles/prism';

SyntaxHighlighter.registerLanguage('javascript', jsGrammar);

// `highlight` is a Set of line numbers to mark. The code's size follows
// --slide-code-scale (see slide-layouts.css); the highlighter's theme sets 13px.
export default function CodeBlock({ code, visibleLines = Infinity, highlight }) {
    return <SyntaxHighlighter language="javascript" style={vscDarkPlus} showLineNumbers wrapLines
        lineProps={line => ({ 'data-code-line': line, className: highlight?.has(line) ? 'code-line-highlight' : undefined, 'aria-hidden': line > visibleLines ? 'true' : undefined, style: { visibility: line > visibleLines ? 'hidden' : 'visible' } })}
        customStyle={{ background: 'transparent', margin: 0, fontSize: '1.1rem' }}>{code || '// No code provided'}</SyntaxHighlighter>;
}
