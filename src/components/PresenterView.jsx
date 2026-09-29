import SlidePreview from './SlidePreview';
import Markdown from './Markdown';
import { presenterPace, presenterPlan } from '../utils/presenterPlanning';
import { usePresenterPreferences } from '../utils/usePresenterPreferences';
import './presenter.css';

const time = (milliseconds) => {
    const seconds = Math.floor(Math.abs(milliseconds) / 1000);
    return `${milliseconds < 0 ? '+' : ''}${String(Math.floor(seconds / 60)).padStart(2, '0')}:${String(seconds % 60).padStart(2, '0')}`;
};

export default function PresenterView({ slides, index, onNavigate, timer, theme, startingIndex = 0, step = 0, stepCount = 0, onNext, onPrevious, canGoNext, canGoPrevious }) {
    const [preferences, updatePreference] = usePresenterPreferences();
    const remaining = timer.minutes * 60000 - timer.elapsed;
    const plan = presenterPlan(slides, startingIndex, timer.minutes);
    const currentWindow = plan.windows[index];
    const pace = presenterPace(currentWindow, timer.elapsed);
    const paceText = {
        outside: 'Outside this session\'s plan',
        unallocated: 'Adjust slide times or target',
        ahead: `Ahead by ${time(pace.milliseconds)}`,
        behind: `Behind by ${time(pace.milliseconds)}`,
        'on-time': 'On schedule',
    }[pace.kind];
    const slide = slides[index];

    return <main className="presenter-view" data-theme={theme} style={{
        '--notes-font-size': `${preferences.notesFontSize}px`,
        '--preview-columns': `${preferences.previewRatio}fr ${100 - preferences.previewRatio}fr`,
        '--detail-columns': `${preferences.detailRatio}fr ${100 - preferences.detailRatio}fr`,
    }}>
        <header className="presenter-header">
            <div><p className="eyebrow">Presenter view</p><h1>Slide {index + 1} of {slides.length}</h1>{stepCount > 0 && <p className="presenter-step">Reveal {step} of {stepCount}</p>}</div>
            <p className="presenter-privacy">Private window · Share only the audience tab</p>
        </header>
        <details className="presenter-settings">
            <summary>Presenter display</summary>
            <div className="presenter-setting-controls">
                <label>Notes font size <span>{preferences.notesFontSize}px</span><input aria-label="Notes font size" type="range" min="14" max="36" value={preferences.notesFontSize} onChange={(event) => updatePreference('notesFontSize', Number(event.target.value))} /></label>
                <label>Current slide panel width <span>{preferences.previewRatio}%</span><input aria-label="Current slide panel width" type="range" min="30" max="75" value={preferences.previewRatio} onChange={(event) => updatePreference('previewRatio', Number(event.target.value))} /></label>
                <label>Notes panel width <span>{preferences.detailRatio}%</span><input aria-label="Notes panel width" type="range" min="35" max="75" value={preferences.detailRatio} onChange={(event) => updatePreference('detailRatio', Number(event.target.value))} /></label>
            </div>
        </details>
        <div className="presenter-previews">
            <section aria-label="Current slide"><h2>Current slide</h2><SlidePreview slide={slide} revealStep={step} /></section>
            <section aria-label="Next slide"><h2>Next slide</h2>{slides[index + 1] ? <SlidePreview slide={slides[index + 1]} revealStep={0} /> : <div className="presenter-end">End of presentation</div>}</section>
        </div>
        <nav className="presenter-navigation" aria-label="Presenter navigation">
            <button type="button" className="btn btn-secondary" disabled={!(canGoPrevious ?? index > 0)} onClick={onPrevious || (() => onNavigate(index - 1))}>{step > 0 ? 'Previous step' : 'Previous slide'}</button>
            <label>Jump to slide<select value={index} onChange={(event) => onNavigate(Number(event.target.value))}>
                {slides.map((item, slideIndex) => <option key={item.id} value={slideIndex}>{slideIndex + 1}. {item.title || 'Untitled slide'}</option>)}
            </select></label>
            <button type="button" className="btn btn-primary" disabled={!(canGoNext ?? index < slides.length - 1)} onClick={onNext || (() => onNavigate(index + 1))}>{step < stepCount ? 'Next step' : 'Next slide'}</button>
        </nav>
        <div className="presenter-detail">
            <section className="presenter-script" aria-label="Speaker notes"><h2>Speaker notes</h2><Markdown className="presenter-markdown markdown-body" text={slide.notes?.trim() || 'No notes for this slide.'} /></section>
            <section className="presenter-timer" aria-label="Presentation timer">
                <div className="presenter-clocks"><div><h2>Elapsed</h2><output aria-label="Elapsed time">{time(timer.elapsed)}</output></div><div><h2>{remaining < 0 ? 'Over time' : 'Remaining'}</h2><output className={remaining < 0 ? 'presenter-overtime' : ''} aria-label="Remaining time">{time(remaining)}</output></div></div>
                <div className="presenter-slide-timing">
                    <div><h2>On this slide</h2><output aria-label="Time on this slide">{time(timer.slideElapsed?.[slide.id] || 0)}</output></div>
                    <div><h2>Planned {currentWindow?.automatic ? '· auto' : ''}</h2><output aria-label="Planned for this slide">{!currentWindow ? 'Outside plan' : currentWindow.budget ? time(Math.round(currentWindow.budget / 1000) * 1000) : 'No time available'}</output></div>
                </div>
                <p className={`presenter-pace presenter-pace-${pace.kind}`}><output aria-label="Pace">{paceText}</output></p>
                <p className="presenter-timing-help">Pace follows this slide's scheduled window. Slide time includes revisits; pauses are excluded.</p>
                {plan.excess > 0 && <p className="presenter-budget-warning">Planned slide times exceed the target by {time(plan.excess)}. Increase the target or shorten slide times.</p>}
                {currentWindow?.automatic && <p className="presenter-timing-help">Auto time shares the unassigned target across slides {startingIndex + 1}–{slides.length}.</p>}
                <label>Target minutes<input type="number" min="1" max="240" value={timer.minutes} onChange={(event) => { const value = Number(event.target.value); if (value >= 1 && value <= 240) timer.setMinutes(value); }} /></label>
                <div className="presenter-timer-actions"><button type="button" className="btn btn-secondary" onClick={timer.toggle}>{timer.running ? 'Pause timer' : 'Resume timer'}</button><button type="button" className="btn btn-secondary" onClick={timer.reset}>Reset timer</button></div>
            </section>
        </div>
    </main>;
}
