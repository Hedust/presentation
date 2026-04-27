import { useRef } from 'react';
import { Reorder, motion } from 'framer-motion';
import { Video, Code, ImageIcon, Edit2, Trash2, FileText, ChevronLeft, ChevronRight, Link2 } from 'lucide-react';

const SlideRow = ({ title, slides = [], onReorder, onEdit, onDelete }) => {
    const isReorderable = !!onReorder;
    const trackRef = useRef(null);

    const scrollTrack = (direction) => {
        const track = trackRef.current;
        if (!track) {
            return;
        }

        track.scrollBy({
            left: direction * 360,
            behavior: 'smooth',
        });
    };

    return (
        <section className="forecast-row">
            {title && (
                <div className="forecast-row-header">
                    <div>
                        <p className="eyebrow">Pokédex Lane</p>
                        <h2>{title}</h2>
                    </div>
                    <div className="row-actions">
                        <span className="row-count glass">{slides.length} cards</span>
                        <div className="row-scroll-buttons">
                            <button
                                type="button"
                                className="glass forecast-icon-button"
                                onClick={() => scrollTrack(-1)}
                                aria-label={`Scroll ${title} left`}
                            >
                                <ChevronLeft size={16} />
                            </button>
                            <button
                                type="button"
                                className="glass forecast-icon-button"
                                onClick={() => scrollTrack(1)}
                                aria-label={`Scroll ${title} right`}
                            >
                                <ChevronRight size={16} />
                            </button>
                        </div>
                    </div>
                </div>
            )}

            <div className="forecast-row-body">
                <div
                    ref={trackRef}
                    className="forecast-row-track hide-scrollbar"
                >
                    {isReorderable ? (
                        <Reorder.Group axis="x" values={slides} onReorder={onReorder} className="forecast-row-list">
                            {slides.map(slide => (
                                <SlideCard key={slide.id} slide={slide} isReorderable={true} onEdit={onEdit} onDelete={onDelete} />
                            ))}
                        </Reorder.Group>
                    ) : (
                        <div className="forecast-row-list">
                            {slides.map(slide => (
                                <div key={slide.id}>
                                    <SlideCard slide={slide} isReorderable={false} />
                                </div>
                            ))}
                        </div>
                    )}
                </div>
            </div>

            <style>{`
                .card-container:hover .card-overlay { opacity: 1; }
                .card-container:hover .action-buttons { opacity: 1; transform: translateY(0); }
            `}</style>
        </section>
    );
};

const SlideCard = ({ slide, isReorderable, onEdit, onDelete }) => {
    const Component = isReorderable ? Reorder.Item : motion.div;
    const icon = slide.type === 'code'
        ? <Code size={34} strokeWidth={1.5} />
        : slide.type === 'video'
            ? <Video size={34} strokeWidth={1.5} />
            : slide.type === 'link'
                ? <Link2 size={34} strokeWidth={1.5} />
            : slide.type === 'text'
                ? <FileText size={34} strokeWidth={1.5} />
                : <ImageIcon size={34} strokeWidth={1.5} />;

    return (
        <Component
            value={slide}
            whileHover={{ y: -8, scale: 1.01, transition: { duration: 0.3 } }}
            className="forecast-card card-container"
            onClick={() => { if (onEdit) onEdit(slide); }}
        >
            <div className="forecast-card-body">
                {slide.type === 'code' ? (
                    <div className="forecast-card-placeholder forecast-card-code">
                        {icon}
                    </div>
                ) : slide.type === 'video' ? (
                    <div className="forecast-card-placeholder forecast-card-video">
                        {icon}
                    </div>
                ) : slide.type === 'text' ? (
                    <div className="forecast-card-placeholder forecast-card-text">
                        {icon}
                        <h3>{slide.title}</h3>
                        <p>Normal Type</p>
                    </div>
                ) : slide.type === 'link' ? (
                    <div className="forecast-card-placeholder forecast-card-link">
                        {icon}
                        <h3>{slide.title}</h3>
                        <p>{slide.linkText || 'Open link'}</p>
                    </div>
                ) : (
                    <img
                        src={slide.image}
                        alt={slide.title}
                        className="forecast-card-image"
                    />
                )}

                <div className="card-overlay">
                    <h3>{slide.title}</h3>
                    <div className="card-type">
                        <ImageIcon size={10} />
                        {slide.type || 'Image'} Type
                    </div>
                </div>

                {isReorderable && (
                    <div className="action-buttons">
                        <button
                            onClick={(e) => { e.stopPropagation(); onEdit(slide); }}
                            className="glass forecast-icon-button"
                        >
                            <Edit2 size={14} />
                        </button>
                        {onDelete && (
                            <button
                                onClick={(e) => { e.stopPropagation(); onDelete(slide.id); }}
                                className="glass forecast-icon-button forecast-icon-button-danger"
                            >
                                <Trash2 size={14} />
                            </button>
                        )}
                    </div>
                )}
            </div>
        </Component>
    );
};

export default SlideRow;
