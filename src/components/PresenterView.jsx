import SlidePreview from './SlidePreview';
import './presenter.css';

const time = (milliseconds) => {
    const seconds = Math.floor(Math.abs(milliseconds) / 1000);
    return `${milliseconds < 0 ? '+' : ''}${String(Math.floor(seconds / 60)).padStart(2, '0')}:${String(seconds % 60).padStart(2, '0')}`;
};

export default function PresenterView({ slides, index, onNavigate, timer, theme }) {
    const remaining = timer.minutes * 60000 - timer.elapsed;
    return <main className="presenter-view" data-theme={theme}>
        <header className="presenter-header">
            <div><p className="eyebrow">Presenter view</p><h1>Slide {index + 1} of {slides.length}</h1></div>
            <p className="presenter-privacy">Private window · Share only the audience tab</p>
        </header>
        <div className="presenter-previews">
            <section aria-label="Current slide"><h2>Current slide</h2><SlidePreview slide={slides[index]} /></section>
            <section aria-label="Next slide"><h2>Next slide</h2>{slides[index + 1] ? <SlidePreview slide={slides[index + 1]} /> : <div className="presenter-end">End of presentation</div>}</section>
        </div>
        <nav className="presenter-navigation" aria-label="Presenter navigation">
            <button type="button" className="btn btn-secondary" disabled={index === 0} onClick={() => onNavigate(index - 1)}>Previous slide</button>
            <label>Jump to slide<select value={index} onChange={(event) => onNavigate(Number(event.target.value))}>
                {slides.map((slide, slideIndex) => <option key={slide.id} value={slideIndex}>{slideIndex + 1}. {slide.title || 'Untitled slide'}</option>)}
            </select></label>
            <button type="button" className="btn btn-primary" disabled={index === slides.length - 1} onClick={() => onNavigate(index + 1)}>Next slide</button>
        </nav>
        <div className="presenter-detail">
            <section className="presenter-script" aria-label="Speaker notes"><h2>Speaker notes</h2><p>{slides[index].notes?.trim() || 'No notes for this slide.'}</p></section>
            <section className="presenter-timer" aria-label="Presentation timer">
                <div className="presenter-clocks"><div><h2>Elapsed</h2><output aria-label="Elapsed time">{time(timer.elapsed)}</output></div><div><h2>{remaining < 0 ? 'Over time' : 'Remaining'}</h2><output className={remaining < 0 ? 'presenter-overtime' : ''} aria-label="Remaining time">{time(remaining)}</output></div></div>
                <label>Target minutes<input type="number" min="1" max="240" value={timer.minutes} onChange={(event) => { const value = Number(event.target.value); if (value >= 1 && value <= 240) timer.setMinutes(value); }} /></label>
                <div className="presenter-timer-actions"><button type="button" className="btn btn-secondary" onClick={timer.toggle}>{timer.running ? 'Pause timer' : 'Resume timer'}</button><button type="button" className="btn btn-secondary" onClick={timer.reset}>Reset timer</button></div>
            </section>
        </div>
    </main>;
}
