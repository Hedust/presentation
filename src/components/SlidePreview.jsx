import { useEffect, useRef, useState } from 'react';
import SlideContent from './SlideContent';
import { slideFormat } from '../utils/slideFormat';

export default function SlidePreview({ slide, compact = false, label = 'Slide preview', revealStep = Infinity, edit }) {
    const frame = useRef(null);
    const canvas = useRef(null);
    const [scale, setScale] = useState(compact ? 0.1 : 0.5);
    const [visible, setVisible] = useState(() => !compact || typeof IntersectionObserver === 'undefined');
    const [overflow, setOverflow] = useState(false);
    useEffect(() => {
        if (!compact || typeof IntersectionObserver === 'undefined') return;
        const observer = new IntersectionObserver(([entry]) => setVisible(entry.isIntersecting), { rootMargin: '160px' });
        observer.observe(frame.current);
        return () => observer.disconnect();
    }, [compact]);
    useEffect(() => {
        const element = frame.current;
        const content = canvas.current;
        if (!element) return;
        let active = true;
        const measure = () => {
            if (!active) return;
            const width = element.getBoundingClientRect().width;
            if (width > 0) setScale(width / 1280);
            if (compact || !content) return;
            const bounds = content.getBoundingClientRect();
            const nodes = [...content.querySelectorAll('h1, h2, p, li, pre, .markdown-body, .present-code-panel')];
            setOverflow(nodes.some(node => {
                const rect = node.getBoundingClientRect();
                const overflowY = getComputedStyle(node).overflowY;
                return (node.clientWidth > 0 && node.scrollWidth > node.clientWidth + 2)
                    || (['auto', 'scroll', 'hidden', 'clip'].includes(overflowY) && node.clientHeight > 0 && node.scrollHeight > node.clientHeight + 2)
                    || (bounds.width > 0 && (rect.left < bounds.left - 1 || rect.right > bounds.right + 1 || rect.top < bounds.top - 1 || rect.bottom > bounds.bottom + 1));
            }));
        };
        const resize = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(measure) : null;
        resize?.observe(element);
        if (content) resize?.observe(content);
        const mutations = !compact && typeof MutationObserver !== 'undefined' ? new MutationObserver(measure) : null;
        if (content) mutations?.observe(content, { subtree: true, childList: true, characterData: true });
        element.addEventListener('load', measure, true);
        window.addEventListener('resize', measure);
        document.fonts?.ready.then(measure);
        const scheduled = requestAnimationFrame(measure);
        return () => {
            active = false;
            cancelAnimationFrame(scheduled);
            resize?.disconnect(); mutations?.disconnect();
            element.removeEventListener('load', measure, true);
            window.removeEventListener('resize', measure);
        };
    }, [slide, compact, visible]);
    const Frame = compact ? 'div' : 'section';
    const format = slideFormat(slide);
    return <Frame className={`slide-preview ${compact ? 'slide-preview-compact' : ''}`} ref={frame} aria-label={compact ? undefined : label} aria-hidden={compact || undefined} inert={compact ? true : undefined}>
        {visible && <div className={`slide-preview-canvas${format.className}`} ref={canvas} style={{ transform: `scale(${scale})`, ...format.style }}>
            <SlideContent key={slide.id} currentSlide={slide} instant preview staticMedia={compact} revealStep={revealStep} edit={compact ? undefined : edit} />
        </div>}
        {!compact && overflow && <div className="slide-overflow-warning" role="status">Content overflows the slide. Shorten the text or choose another layout.</div>}
    </Frame>;
}
