import { memo, useMemo, useRef } from 'react';
import {
    DndContext,
    closestCenter,
    PointerSensor,
    KeyboardSensor,
    useSensor,
    useSensors,
} from '@dnd-kit/core';
import {
    SortableContext,
    horizontalListSortingStrategy,
    useSortable,
    arrayMove,
    sortableKeyboardCoordinates,
} from '@dnd-kit/sortable';
import {
    restrictToHorizontalAxis,
    restrictToFirstScrollableAncestor,
} from '@dnd-kit/modifiers';
import { CSS } from '@dnd-kit/utilities';
import { Video, Code, ImageIcon, Edit2, Trash2, ScrollText, ChevronLeft, ChevronRight, Link2, Terminal } from 'lucide-react';

const DEFAULT_TYPE_ICONS = {
    image: ImageIcon,
    video: Video,
    code: Code,
    text: ScrollText,
    link: Link2,
    command: Terminal,
};

const SlideRow = ({ title, eyebrow = 'collection', typeIcons, slides = [], onReorder, onEdit, onDelete }) => {
    const icons = useMemo(() => ({ ...DEFAULT_TYPE_ICONS, ...typeIcons }), [typeIcons]);
    const isReorderable = !!onReorder;
    const trackRef = useRef(null);

    const sensors = useSensors(
        // A small distance threshold means a plain click never starts a drag.
        useSensor(PointerSensor, { activationConstraint: { distance: 6 } }),
        useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }),
    );

    const scrollTrack = (direction) => {
        const track = trackRef.current;
        if (!track) return;
        track.scrollBy({ left: direction * 360, behavior: 'smooth' });
    };

    const handleDragEnd = ({ active, over }) => {
        if (!over || active.id === over.id) return;
        const oldIndex = slides.findIndex((s) => s.id === active.id);
        const newIndex = slides.findIndex((s) => s.id === over.id);
        if (oldIndex === -1 || newIndex === -1) return;
        onReorder(arrayMove(slides, oldIndex, newIndex));
    };

    const header = title && (
        <div className="forecast-row-header">
            <div>
                <p className="eyebrow">{eyebrow}</p>
                <h2>{title}</h2>
            </div>
            <div className="row-actions">
                <span className="row-count glass">{slides.length} slides</span>
                <div className="row-scroll-buttons">
                    <button type="button" className="glass forecast-icon-button" onClick={() => scrollTrack(-1)} aria-label={`Scroll ${title} left`}>
                        <ChevronLeft size={16} />
                    </button>
                    <button type="button" className="glass forecast-icon-button" onClick={() => scrollTrack(1)} aria-label={`Scroll ${title} right`}>
                        <ChevronRight size={16} />
                    </button>
                </div>
            </div>
        </div>
    );

    return (
        <section className="forecast-row">
            {header}

            <div className="forecast-row-body">
                {isReorderable ? (
                    <DndContext
                        sensors={sensors}
                        collisionDetection={closestCenter}
                        // Lock movement to the horizontal axis and keep it inside the scroll track.
                        modifiers={[restrictToHorizontalAxis, restrictToFirstScrollableAncestor]}
                        onDragEnd={handleDragEnd}
                    >
                        <SortableContext items={slides.map((s) => s.id)} strategy={horizontalListSortingStrategy}>
                            <div ref={trackRef} className="forecast-row-track forecast-row-list hide-scrollbar">
                                {slides.map((slide) => (
                                    <SortableSlideCard key={slide.id} slide={slide} icons={icons} onEdit={onEdit} onDelete={onDelete} />
                                ))}
                            </div>
                        </SortableContext>
                    </DndContext>
                ) : (
                    <div ref={trackRef} className="forecast-row-track forecast-row-list hide-scrollbar">
                        {slides.map((slide) => (
                            <div key={slide.id} className="forecast-card card-container">
                                <SlideCardBody slide={slide} icons={icons} />
                            </div>
                        ))}
                    </div>
                )}
            </div>
        </section>
    );
};

const SortableSlideCard = ({ slide, icons, onEdit, onDelete }) => {
    const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({ id: slide.id });
    const downPos = useRef({ x: 0, y: 0 });

    const style = {
        transform: CSS.Transform.toString(transform),
        transition,
        zIndex: isDragging ? 30 : undefined,
        boxShadow: isDragging ? '0 6px 18px rgba(20, 20, 30, 0.16)' : undefined,
        cursor: isDragging ? 'grabbing' : 'grab',
    };

    // Distinguish a real drag from a click so dropping a card never opens the editor.
    const handlePointerDown = (event) => {
        downPos.current = { x: event.clientX, y: event.clientY };
        listeners?.onPointerDown?.(event);
    };

    const handleClick = (event) => {
        const moved = Math.hypot(event.clientX - downPos.current.x, event.clientY - downPos.current.y);
        if (moved < 6 && onEdit) onEdit(slide);
    };

    return (
        <div
            ref={setNodeRef}
            style={style}
            className="forecast-card card-container"
            {...attributes}
            {...listeners}
            onPointerDown={handlePointerDown}
            onClick={handleClick}
        >
            <SlideCardBody slide={slide} icons={icons} onEdit={onEdit} onDelete={onDelete} reorderable />
        </div>
    );
};

const SlideCardBody = memo(function SlideCardBody({ slide, icons = DEFAULT_TYPE_ICONS, onEdit, onDelete, reorderable }) {
    const TypeIcon = icons[slide.type] ?? icons.image;
    const icon = <TypeIcon size={34} strokeWidth={1.5} />;

    return (
        <div className="forecast-card-body">
            {slide.type === 'code' ? (
                <div className="forecast-card-placeholder forecast-card-code">{icon}</div>
            ) : slide.type === 'video' ? (
                <div className="forecast-card-placeholder forecast-card-video">{icon}</div>
            ) : slide.type === 'text' ? (
                <div className="forecast-card-placeholder forecast-card-text">
                    {icon}
                    <h3>{slide.title}</h3>
                    <p>Text slide</p>
                </div>
            ) : slide.type === 'link' ? (
                <div className="forecast-card-placeholder forecast-card-link">
                    {icon}
                    <h3>{slide.title}</h3>
                    <p>{slide.linkText || 'Open link'}</p>
                </div>
            ) : slide.type === 'command' ? (
                <div className="forecast-card-placeholder forecast-card-command">
                    {icon}
                    <h3>{slide.title}</h3>
                    <p>Command slide</p>
                </div>
            ) : (
                <img src={slide.image} alt={slide.title} className="forecast-card-image" loading="lazy" decoding="async" />
            )}

            <div className="card-overlay">
                <h3>{slide.title}</h3>
                <div className="card-type">
                    <TypeIcon size={10} />
                    {slide.type || 'image'} slide
                </div>
            </div>

            {reorderable && (
                <div className="action-buttons">
                    <button
                        type="button"
                        onPointerDown={(e) => e.stopPropagation()}
                        onClick={(e) => { e.stopPropagation(); onEdit(slide); }}
                        className="glass forecast-icon-button"
                        aria-label="Edit slide"
                    >
                        <Edit2 size={14} />
                    </button>
                    {onDelete && (
                        <button
                            type="button"
                            onPointerDown={(e) => e.stopPropagation()}
                            onClick={(e) => { e.stopPropagation(); onDelete(slide.id); }}
                            className="glass forecast-icon-button forecast-icon-button-danger"
                            aria-label="Delete slide"
                        >
                            <Trash2 size={14} />
                        </button>
                    )}
                </div>
            )}
        </div>
    );
});

export default memo(SlideRow);
