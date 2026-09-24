import {
    Terminal, Layers, Maximize, CircleCheck,
    ImageIcon, Video, Code, FileText, Link2,
} from 'lucide-react';
import './debian-ubuntu.css';

// Keep this file and debian-ubuntu.css together in src/themes/.
const debianUbuntu = {
    id: 'debian-ubuntu',
    label: 'Debian / Ubuntu',

    eyebrow: 'Debian / Ubuntu',
    brand: 'Linux Deck',
    pageTitle: 'Linux Deck | Debian / Ubuntu',
    ready: 'Ready to present',
    heroBadge: 'Featured Session',
    emptyTitle: 'Start a new session',
    emptyDescription: 'Add your first slide. Bring together commands, code, screenshots, and notes for your Linux presentation.',
    presentButton: 'Start Presentation',
    chipFullscreen: 'Full-screen session',
    chipReady: 'Presentation ready',
    rowSlides: 'Session Slides',
    rowPreview: 'Session Preview',
    rowEyebrow: 'workspace',
    editorEyebrow: 'Slide Editor',
    cameraLoading: 'Starting gesture camera…',

    icons: {
        badge: Terminal,
        slides: Layers,
        fullscreen: Maximize,
        ready: CircleCheck,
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

export default debianUbuntu;
