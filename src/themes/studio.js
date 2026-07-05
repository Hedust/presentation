import {
    Sparkles, Layers, Presentation, Monitor,
    ImageIcon, Video, Code, FileText, Link2, Terminal,
} from 'lucide-react';

const studio = {
    id: 'studio',
    label: 'Studio',

    eyebrow: 'Presentation Studio',
    brand: 'Studio Deck',
    pageTitle: 'Studio Deck — Professional Presentation Builder',
    ready: 'Ready to present',
    heroBadge: 'Featured Slide',
    emptyTitle: 'No slides yet',
    emptyDescription: 'Your deck is empty. Create your first slide to start building a presentation.',
    presentButton: 'Start Presenting',
    chipFullscreen: 'Full-screen mode',
    chipReady: 'Boardroom ready',
    rowSlides: 'Your Slides',
    rowPreview: 'Presentation Preview',
    rowEyebrow: 'collection',
    editorEyebrow: 'Slide Editor',
    cameraLoading: 'Starting the camera…',

    icons: {
        badge: Sparkles,
        slides: Layers,
        fullscreen: Presentation,
        ready: Monitor,
        slideTypes: {
            image: ImageIcon,
            video: Video,
            code: Code,
            text: FileText,
            link: Link2,
            command: Terminal,
        },
    },
};

export default studio;
