import { useMemo, useState } from 'react';
import SlidePreview from './SlidePreview';
import { revealCount } from '../utils/reveal';

export default function StepPreview({ slide, edit }) {
    const [enabled, setEnabled] = useState(false);
    const [step, setStep] = useState(0);
    const count = useMemo(() => revealCount(slide), [slide]);
    const current = Math.min(step, count);
    return <>
        <SlidePreview slide={slide} revealStep={enabled && count ? current : Infinity} edit={enabled && count ? undefined : edit} />
        {count > 0 && <div className="step-preview-controls">
            <label><input type="checkbox" checked={enabled} onChange={e => { setEnabled(e.target.checked); setStep(0); }} /> Preview steps</label>
            {enabled && <>
                <button className="workspace-action" aria-label="Preview previous step" disabled={!current} onClick={() => setStep(current - 1)}>Previous</button>
                <span role="status">Step {current} of {count}</span>
                <button className="workspace-action" aria-label="Preview next step" disabled={current === count} onClick={() => setStep(current + 1)}>Next</button>
            </>}
        </div>}
    </>;
}
