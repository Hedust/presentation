import MediaPicker from './MediaPicker';

export default function RevealSettings({ slide, onChange, onEndEdit }) {
    if (!['text', 'link', 'code', 'image'].includes(slide.type)) return null;
    const images = slide.imageSteps || [];
    const changeImages = next => { onEndEdit?.(); onChange('imageSteps', next); onEndEdit?.(); };
    const move = (index, direction) => {
        const next = [...images];
        [next[index], next[index + direction]] = [next[index + direction], next[index]];
        changeImages(next);
    };
    return <fieldset className="reveal-settings">
        <legend>Presentation steps</legend>
        <label className="inspector-check"><input type="checkbox" checked={slide.reveal === true} onChange={e => { onEndEdit?.(); onChange('reveal', e.target.checked); onEndEdit?.(); }} />Reveal content step by step</label>
        {slide.reveal && <>
            {['text', 'link'].includes(slide.type) && <p className="inspector-hint">Each paragraph, top-level bullet or table is one step. Comparison columns reveal from left to right. The title stays visible.</p>}
            {slide.type === 'code' && <>
                <label className="inspector-field"><span>Reveal code through lines</span><input value={slide.codeStepEnds || ''} placeholder="3, 6, 10" onChange={e => onChange('codeStepEnds', e.target.value)} onBlur={onEndEdit} /></label>
                <p className="inspector-hint">For example, 3, 6 reveals lines 1–3, then 4–6. Remaining lines appear in the last step. Leave blank to group by blank lines; invalid numbers are ignored.</p>
            </>}
            {slide.type === 'image' && <>
                <p className="inspector-hint">The main image is the starting diagram. Add each later version in order. The complete preview and PDF show the last image.</p>
                {images.map((src, index) => <fieldset className="image-step" key={index}>
                    <legend>Image step {index + 1}</legend>
                    <label className="inspector-field"><span>Step {index + 1} image URL</span><input value={src} onChange={e => onChange('imageSteps', images.map((value, i) => i === index ? e.target.value : value))} onBlur={onEndEdit} placeholder="/media/diagram-step.svg" /></label>
                    <MediaPicker type="image" value={src} onChange={value => changeImages(images.map((item, i) => i === index ? value : item))} />
                    <div className="image-step-actions">
                        <button className="workspace-action" aria-label={`Move image step ${index + 1} up`} disabled={index === 0} onClick={() => move(index, -1)}>Up</button>
                        <button className="workspace-action" aria-label={`Move image step ${index + 1} down`} disabled={index === images.length - 1} onClick={() => move(index, 1)}>Down</button>
                        <button className="workspace-action" aria-label={`Remove image step ${index + 1}`} onClick={() => changeImages(images.filter((_, i) => i !== index))}>Remove</button>
                    </div>
                </fieldset>)}
                <button className="workspace-action" onClick={() => changeImages([...images, ''])}>Add image step</button>
            </>}
        </>}
    </fieldset>;
}
