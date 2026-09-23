import { memo } from 'react';
import { DndContext, closestCenter, PointerSensor, KeyboardSensor, useSensor, useSensors } from '@dnd-kit/core';
import { SortableContext, useSortable, arrayMove, sortableKeyboardCoordinates, rectSortingStrategy } from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import { GripVertical, ImageIcon, Video, Code, FileText, Link2, Terminal } from 'lucide-react';

const typeIcons = { image: ImageIcon, video: Video, code: Code, text: FileText, link: Link2, command: Terminal };
const Thumbnail = memo(function Thumbnail({ slide }) {
    const Icon = typeIcons[slide.type] || FileText;
    return <div className={`slide-thumbnail thumbnail-${slide.type}`} aria-hidden="true">
        {slide.type === 'image' && slide.image ? <img src={slide.image} alt="" loading="lazy" decoding="async" /> : <>
            <Icon size={18} /><strong>{slide.title || 'Untitled slide'}</strong>
            <span className={['code', 'command'].includes(slide.type) ? 'thumbnail-code' : ''}>{slide.code || slide.command || slide.description || slide.linkText || slide.type}</span>
        </>}
    </div>;
});

function NavigatorItem({ slide, index, selected, onSelect }) {
    const { attributes, listeners, setNodeRef, setActivatorNodeRef, transform, transition, isDragging } = useSortable({ id: slide.id });
    return <li ref={setNodeRef} style={{ transform: CSS.Transform.toString(transform), transition, zIndex: isDragging ? 2 : undefined }} className={`navigator-item ${selected ? 'is-selected' : ''} ${isDragging ? 'is-dragging' : ''}`}>
        <div className="navigator-item-meta"><span>{String(index + 1).padStart(2, '0')}</span>
            <button ref={setActivatorNodeRef} {...attributes} {...listeners} className="slide-drag-handle" aria-label={`Reorder slide ${index + 1}`} title="Drag to reorder. Keyboard: Space, arrows, Space."><GripVertical size={16} /></button>
        </div>
        <button className="slide-select" onClick={() => onSelect(slide.id)} aria-label={`Select slide ${index + 1}: ${slide.title || 'Untitled slide'}`} aria-pressed={selected}>
            <Thumbnail slide={slide} /><span className="navigator-slide-title">{slide.title || 'Untitled slide'}</span><span className="navigator-slide-type">{slide.type}</span>
        </button>
    </li>;
}

export default function SlideNavigator({ slides, selectedId, onSelect, onReorder, grid = false }) {
    const sensors = useSensors(useSensor(PointerSensor, { activationConstraint: { distance: 6 } }), useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }));
    const onDragEnd = ({ active, over }) => {
        if (!over || active.id === over.id) return;
        const from = slides.findIndex(s => s.id === active.id), to = slides.findIndex(s => s.id === over.id);
        if (from >= 0 && to >= 0) onReorder(arrayMove(slides, from, to));
    };
    return <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={onDragEnd}>
        <SortableContext items={slides.map(s => s.id)} strategy={rectSortingStrategy}>
            <ol className={`slide-navigator ${grid ? 'navigator-grid' : ''}`} aria-label="Slides">
                {slides.map((slide, index) => <NavigatorItem key={slide.id} slide={slide} index={index} selected={slide.id === selectedId} onSelect={onSelect} />)}
            </ol>
        </SortableContext>
    </DndContext>;
}
