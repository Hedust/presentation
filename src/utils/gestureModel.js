// Keep the remotely loaded WASM compatible with the installed JS API:
// package.json pins @mediapipe/tasks-vision to this exact version (a test
// checks both stay in step), so upgrade them together.
export const WASM_URL = 'https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.35/wasm';
export const MODEL_URL = 'https://storage.googleapis.com/mediapipe-models/gesture_recognizer/gesture_recognizer/float16/1/gesture_recognizer.task';

export async function loadGestureModel(moduleLoader = false) {
    const { FilesetResolver, GestureRecognizer } = await import('@mediapipe/tasks-vision');
    const vision = await FilesetResolver.forVisionTasks(WASM_URL, moduleLoader);
    const options = { baseOptions: { modelAssetPath: MODEL_URL, delegate: 'GPU' }, runningMode: 'VIDEO', numHands: 1 };
    try { return await GestureRecognizer.createFromOptions(vision, options); }
    catch {
        // Older GPUs still get gesture control through the CPU delegate.
        return GestureRecognizer.createFromOptions(vision, { ...options, baseOptions: { ...options.baseOptions, delegate: 'CPU' } });
    }
}
