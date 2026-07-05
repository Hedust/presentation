import {
    Rocket, Orbit, Satellite, Star,
    ImageIcon, Video, Code, Type, Link2, Zap,
} from 'lucide-react';

const space = {
    id: 'space',
    label: 'Space',

    eyebrow: 'Starship Console',
    brand: 'Nebula Deck',
    pageTitle: 'Nebula Deck — Interstellar Presentation Console',
    ready: 'Ready for launch',
    heroBadge: 'Featured Mission',
    emptyTitle: 'The void is empty',
    emptyDescription: 'No slides in the cargo hold yet. Create your first slide to begin the voyage.',
    presentButton: 'Launch Presentation',
    chipFullscreen: 'Full-screen flight',
    chipReady: 'Mission ready',
    rowSlides: 'Flight Plan',
    rowPreview: 'Star Map',
    rowEyebrow: 'cargo hold',
    editorEyebrow: 'Mission Control',
    cameraLoading: 'Calibrating sensors…',

    icons: {
        badge: Rocket,
        slides: Orbit,
        fullscreen: Satellite,
        ready: Star,
        slideTypes: {
            image: ImageIcon,
            video: Video,
            code: Code,
            text: Type,
            link: Link2,
            command: Zap,
        },
    },
};

export default space;
