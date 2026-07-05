import {
    Flame, Swords, Skull, Scroll,
    ImageIcon, Video, Code, ScrollText, Link2, Hammer,
} from 'lucide-react';

const dungeon = {
    id: 'dungeon',
    label: 'Dungeon',

    eyebrow: 'Dungeon Crawler',
    brand: 'Dungeon Deck',
    pageTitle: 'Dungeon Deck — Torch-lit Presentation Crawler',
    ready: 'Ready to delve',
    heroBadge: 'Featured Quest',
    emptyTitle: 'The dungeon lies empty',
    emptyDescription: 'No slides in your inventory yet. Forge your first slide to begin the crawl.',
    presentButton: 'Enter the Dungeon',
    chipFullscreen: 'Full-screen crawl',
    chipReady: 'Boss-fight ready',
    rowSlides: 'Quest Log',
    rowPreview: 'Dungeon Map',
    rowEyebrow: 'inventory',
    editorEyebrow: "Scribe's Table",
    cameraLoading: 'Summoning the all-seeing eye…',

    icons: {
        badge: Flame,
        slides: Scroll,
        fullscreen: Swords,
        ready: Skull,
        slideTypes: {
            image: ImageIcon,
            video: Video,
            code: Code,
            text: ScrollText,
            link: Link2,
            command: Hammer,
        },
    },
};

export default dungeon;
