import { useEffect, useRef, useState } from 'react';
import SlideContent from './SlideContent';
import { slideFormat } from '../utils/slideFormat';
import './print.css';

export default function PrintDeck({ slides, deckName, theme, onClose }) {
    const root = useRef(null);
    const mounted = useRef(false);
    const [preparing, setPreparing] = useState(false);
    const [warning, setWarning] = useState('');
    useEffect(() => {
        mounted.current = true;
        const previousTitle = document.title;
        document.title = deckName || 'Presentation';
        return () => { mounted.current = false; document.title = previousTitle; };
    }, [deckName]);

    const print = async () => {
        setPreparing(true);
        setWarning('');
        const images = [...root.current.querySelectorAll('img')];
        let timeout;
        await Promise.race([
            Promise.all([document.fonts?.ready, ...images.map(img => img.decode?.().catch(() => {}))]),
            new Promise(resolve => { timeout = setTimeout(resolve, 8000); }),
        ]);
        clearTimeout(timeout);
        if (!mounted.current) return;
        setPreparing(false);
        if (images.some(img => !img.complete || !img.naturalWidth)) {
            setWarning('Some images could not be loaded. Check their URLs or retry before saving the PDF.');
            return;
        }
        window.print();
    };

    return <main ref={root} className="print-deck" data-theme={theme}>
        <header className="print-toolbar">
            <button className="workspace-action" onClick={onClose}>Back to editor</button>
            <div><h1>{deckName || 'Untitled presentation'}</h1><p>Choose Save as PDF, landscape, no margins, and background graphics in the print dialog. Notes are excluded; videos and commands are static.</p></div>
            <button className="btn btn-primary" disabled={!slides.length || preparing} onClick={print}>{preparing ? 'Preparing images…' : 'Print / Save PDF'}</button>
            {warning && <><p role="alert">{warning}</p><button className="workspace-action" onClick={() => window.print()}>Print without missing images</button></>}
        </header>
        <div className="print-pages">{slides.map((slide, index) => {
            const format = slideFormat(slide);
            return <section key={slide.id} className="print-slide" aria-label={`PDF page ${index + 1}`}>
                <div className={`slide-preview-canvas${format.className}`} style={format.style}><SlideContent currentSlide={slide} instant preview staticMedia /></div>
            </section>;
        })}</div>
    </main>;
}
