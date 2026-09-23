import { PrismLight as SyntaxHighlighter } from 'react-syntax-highlighter';
import jsGrammar from 'react-syntax-highlighter/dist/esm/languages/prism/javascript';
import { vscDarkPlus } from 'react-syntax-highlighter/dist/esm/styles/prism';

SyntaxHighlighter.registerLanguage('javascript', jsGrammar);

export default function CodeBlock({ code }) {
    return <SyntaxHighlighter language="javascript" style={vscDarkPlus} showLineNumbers customStyle={{ background: 'transparent', margin: 0, fontSize: '1.1rem' }}>{code || '// No code provided'}</SyntaxHighlighter>;
}
