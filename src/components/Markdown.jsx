import { memo, useMemo } from 'react';
import { renderMarkdown } from '../utils/markdown';
import { revealMarkdown } from '../utils/reveal';

const Markdown = memo(function Markdown({ text, className, visibleSteps = Infinity }) {
    const html = useMemo(() => renderMarkdown(text), [text]);
    const visibleHtml = useMemo(() => revealMarkdown(html, visibleSteps), [html, visibleSteps]);
    return <div className={className} dangerouslySetInnerHTML={{ __html: visibleHtml }} />;
});
export default Markdown;
