import { useCallback, useEffect, useState } from 'react';

// Tracks whether the document is in fullscreen and toggles the element in
// `ref` in and out of it (e.g. an embedded app, mirrored window or terminal).
export function useFullscreen(ref) {
    const [isFullscreen, setIsFullscreen] = useState(false);

    useEffect(() => {
        const handleFsChange = () => setIsFullscreen(!!document.fullscreenElement);
        document.addEventListener('fullscreenchange', handleFsChange);
        return () => document.removeEventListener('fullscreenchange', handleFsChange);
    }, []);

    const toggleFullscreen = useCallback(() => {
        if (document.fullscreenElement) {
            document.exitFullscreen().catch(() => {});
        } else {
            ref.current?.requestFullscreen().catch(() => {});
        }
    }, [ref]);

    return [isFullscreen, toggleFullscreen];
}
