import { useState, useEffect } from 'react';
import { Plus, Play, Download, Upload, Layers } from 'lucide-react';

const Navbar = ({ onAddSlide, onPresent, onExport, onImport, slideCount }) => {
    const [isScrolled, setIsScrolled] = useState(false);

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
                        <p className="eyebrow">Presentation Studio</p>
                        <h1 className="brand-title">Studio Deck</h1>
                    </div>
                </div>

                <div className="topbar-center glass">
                    <span className="forecast-dot" />
                    <span>{slideCount} slides</span>
                    <Layers size={15} />
                    <span>Ready to present</span>
                </div>

                <div className="topbar-actions">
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
