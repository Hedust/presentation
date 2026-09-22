import { loadGestureModel } from './gestureModel';

let recognizer;
self.onmessage = async ({ data }) => {
    try {
        if (data.type === 'init') {
            recognizer = await loadGestureModel(true);
            self.postMessage({ type: 'ready' });
        } else if (data.type === 'frame') {
            const result = recognizer.recognizeForVideo(data.frame, data.timestamp);
            self.postMessage({ type: 'result', gestures: result.gestures });
        }
    } catch (error) {
        self.postMessage({ type: 'error', message: error.message });
    } finally {
        data.frame?.close();
    }
};
