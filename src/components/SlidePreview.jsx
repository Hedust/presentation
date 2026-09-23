import { useEffect, useRef, useState } from 'react';
import SlideContent from './SlideContent';

export default function SlidePreview({ slide }) {
    const frame = useRef(null);
    const [scale, setScale] = useState(0.5);
    useEffect(() => {
        if (!frame.current || typeof ResizeObserver === 'undefined') return;
        const observer = new ResizeObserver(([entry]) => setScale(entry.contentRect.width / 1280));
        observer.observe(frame.current);
        return () => observer.disconnect();
    }, []);
    return <section className="slide-preview" ref={frame} aria-label="Slide preview">
        <div className="slide-preview-canvas" style={{ transform: `scale(${scale})` }}>
            <SlideContent key={slide.id} currentSlide={slide} instant preview />
        </div>
    </section>;
}
