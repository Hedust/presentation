import { useState, useEffect } from 'react';
import { Plus, Play, Download, Upload, Palette, Camera, Eye, EyeOff } from 'lucide-react';
import { THEME_LIST } from '../themes';

const Navbar = ({
    onAddSlide, onPresent, onExport, onImport, slideCount,
    theme, onThemeChange, copy,
    gesturesEnabled, onGesturesToggle, showCameraPreview, onPreviewToggle,
    transitionMode, onTransitionChange,
}) => {
    const [isScrolled, setIsScrolled] = useState(false);
    const SlidesIcon = copy.icons.slides;

    useEffect(() => {
        const handleScroll = () => {
            setIsScrolled(window.scrollY > 0);
        };
        window.addEventListener('scroll', handleScroll);
        return () => window.removeEventListener('scroll', handleScroll);
    }, []);

    return (
        <nav className="topbar">
            <div className={`topbar-inner glass ${isScrolled ? 'topbar-inner-scrolled' : ''}`}>
                <div className="brand-cluster">
                    {/* Monogram brand mark */}
                    <div className="brand-mark" />
                    <div>
                        <p className="eyebrow">{copy.eyebrow}</p>
                        <h1 className="brand-title">{copy.brand}</h1>
                    </div>
                </div>

                <div className="topbar-center glass">
                    <span className="forecast-dot" />
                    <span>{slideCount} slides</span>
                    <SlidesIcon size={15} />
                    <span>{copy.ready}</span>
                </div>

                <div className="topbar-actions">
                    <label className="btn btn-secondary theme-select-wrap">
                        Transition
                        <select className="theme-select" aria-label="Slide transition" value={transitionMode} onChange={e => onTransitionChange(e.target.value)}>
                            <option value="classic">Classic</option>
                            <option value="quick">Quick</option>
                            <option value="instant">Instant</option>
                        </select>
                    </label>
                    <button
                        className={`btn btn-secondary ${gesturesEnabled ? 'btn-toggled' : ''}`}
                        onClick={onGesturesToggle}
                        title="Gesture control during presentation — ✋ next, ✊ previous (toggle with C while presenting)"
                    >
                        <Camera size={16} /> Gestures {gesturesEnabled ? 'On' : 'Off'}
                    </button>
                    <button
                        className={`btn btn-secondary ${showCameraPreview ? 'btn-toggled' : ''}`}
                        onClick={onPreviewToggle}
                        disabled={!gesturesEnabled}
                        title={showCameraPreview ? 'Camera preview shown during presentation' : 'Camera preview hidden (gestures still work)'}
                        aria-label="Toggle camera preview visibility"
                    >
                        {showCameraPreview ? <Eye size={16} /> : <EyeOff size={16} />}
                    </button>
                    <label className="btn btn-secondary theme-select-wrap" title="Switch theme">
                        <Palette size={16} />
                        <select
                            className="theme-select"
                            value={theme}
                            onChange={(e) => onThemeChange(e.target.value)}
                            aria-label="Theme"
                        >
                            {THEME_LIST.map((t) => (
                                <option key={t.id} value={t.id}>{t.label}</option>
                            ))}
                        </select>
                    </label>
                    <label className="btn btn-secondary nav-input-button">
                        <Upload size={16} /> Import
                        <input type="file" accept=".json" onChange={onImport} style={{ display: 'none' }} />
                    </label>
                    <button className="btn btn-secondary" onClick={onExport}>
                        <Download size={16} /> Export
                    </button>
                    <button className="btn btn-secondary" onClick={onAddSlide}>
                        <Plus size={16} /> New Slide
                    </button>
                    <button className="btn btn-primary" onClick={onPresent}>
                        <Play size={16} fill="currentColor" /> Present
                    </button>
                </div>
            </div>
        </nav>
    );
};

export default Navbar;
