import { memo, useMemo } from 'react';
import { renderMarkdown } from '../utils/markdown';

const Markdown = memo(function Markdown({ text, className }) {
    const html = useMemo(() => renderMarkdown(text), [text]);
    return <div className={className} dangerouslySetInnerHTML={{ __html: html }} />;
});
export default Markdown;
