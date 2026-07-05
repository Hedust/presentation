import { useState } from 'react';
import { X, Check, Scroll } from 'lucide-react';
import { motion as Motion } from 'framer-motion';

const getInitialFormData = (initialData) => ({
    title: initialData?.title || '',
    description: initialData?.description || '',
    image: initialData?.image || '',
    type: initialData?.type || 'image',
    code: initialData?.code || '',
    linkText: initialData?.linkText || '',
    href: initialData?.href || '',
    notes: initialData?.notes || '',
    command: initialData?.command || '',
    cwd: initialData?.cwd || '',
    appUrl: initialData?.appUrl || '',
    terminal: initialData?.terminal === true
});

const EditorModal = ({ onClose, onSave, initialData, eyebrow = 'Slide Editor' }) => {
    const [formData, setFormData] = useState(() => getInitialFormData(initialData));

    const handleSubmit = (e) => {
        e.preventDefault();
        if (formData.title) {
            onSave(formData);
            onClose();
        }
    };

    return (
        <Motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="modal-backdrop"
        >
            <Motion.div
                initial={{ scale: 0.9, opacity: 0, y: 20 }}
                animate={{ scale: 1, opacity: 1, y: 0 }}
                className="glass-opaque editor-modal"
            >
                <button onClick={onClose} className="btn btn-secondary modal-close">
                    <X size={20} />
                </button>

                <div className="modal-header">
                    <div className="modal-mark">
                        <Scroll size={22} />
                    </div>
                    <div>
                        <p className="eyebrow">{eyebrow}</p>
                        <h2 className="modal-title">{initialData ? 'Edit Slide' : 'New Slide'}</h2>
                    </div>
                </div>

                <form onSubmit={handleSubmit} className="editor-form">
                    <div className="editor-grid">
                        <div>
                            <label className="form-label">Slide Type</label>
                            <select
                                value={formData.type}
                                onChange={e => setFormData({ ...formData, type: e.target.value })}
                                className="weather-input"
                            >
                                <option value="image">Image</option>
                                <option value="video">Video</option>
                                <option value="code">Code</option>
                                <option value="text">Text</option>
                                <option value="link">Link</option>
                                <option value="command">Command (local)</option>
                            </select>
                        </div>
                        <div>
                            <label className="form-label">Title</label>
                            <input
                                type="text"
                                required
                                value={formData.title}
                                onChange={e => setFormData({ ...formData, title: e.target.value })}
                                className="weather-input"
                                placeholder="Slide title..."
                            />
                        </div>
                    </div>

                    <div>
                        <label className="form-label">Description</label>
                        <textarea
                            value={formData.description}
                            onChange={e => setFormData({ ...formData, description: e.target.value })}
                            className="weather-input weather-textarea"
                            placeholder="Add supporting text... Markdown works: **bold**, *italic*, - lists, [links](https://...)"
                        />
                    </div>

                    <div>
                        <label className="form-label">Presenter Notes (only you see these)</label>
                        <textarea
                            value={formData.notes}
                            onChange={e => setFormData({ ...formData, notes: e.target.value })}
                            className="weather-input weather-textarea"
                            placeholder="Private notes — press N during the presentation to show or hide them..."
                        />
                    </div>

                    {(formData.type === 'image' || formData.type === 'video') && (
                        <div>
                            <label className="form-label">
                                {formData.type === 'image' ? 'Image URL' : 'Video URL (mp4)'}
                            </label>
                            <input
                                type="text"
                                value={formData.image}
                                onChange={e => setFormData({ ...formData, image: e.target.value })}
                                className="weather-input"
                                placeholder="URL..."
                            />
                        </div>
                    )}

                    {formData.type === 'code' && (
                        <div>
                            <label className="form-label">Code (JS / JSON)</label>
                            <textarea
                                value={formData.code}
                                onChange={e => setFormData({ ...formData, code: e.target.value })}
                                className="weather-input weather-textarea weather-codearea"
                                placeholder="Code here..."
                            />
                        </div>
                    )}

                    {formData.type === 'command' && (
                        <>
                            <div>
                                <label className="form-label">Command</label>
                                <input
                                    type="text"
                                    value={formData.command}
                                    onChange={e => setFormData({ ...formData, command: e.target.value })}
                                    className="weather-input weather-codearea-input"
                                    placeholder='e.g. start cmd /k "npm run dev"'
                                />
                            </div>
                            <div>
                                <label className="form-label">Working Directory (optional)</label>
                                <input
                                    type="text"
                                    value={formData.cwd}
                                    onChange={e => setFormData({ ...formData, cwd: e.target.value })}
                                    className="weather-input weather-codearea-input"
                                    placeholder="e.g. C:\Users\me\Projects\my-app"
                                />
                            </div>
                            <label className="form-check">
                                <input
                                    type="checkbox"
                                    checked={formData.terminal}
                                    onChange={e => setFormData({ ...formData, terminal: e.target.checked })}
                                />
                                <span>
                                    Embedded terminal — stream the program's output into the slide
                                    (for console apps, e.g. Java). You can also type input to it.
                                </span>
                            </label>
                            {!formData.terminal && (
                                <div>
                                    <label className="form-label">App URL (optional)</label>
                                    <input
                                        type="text"
                                        value={formData.appUrl}
                                        onChange={e => setFormData({ ...formData, appUrl: e.target.value })}
                                        className="weather-input weather-codearea-input"
                                        placeholder="e.g. http://localhost:3000"
                                    />
                                </div>
                            )}
                            <p className="form-hint">
                                Runs on this machine while the deck is served with <code>npm run dev</code>.
                                {formData.terminal
                                    ? ' Use a direct command (e.g. java -jar app.jar or gradlew run) — not "start cmd /k", the output shows up inside the slide.'
                                    : ' If you set an App URL, the running project is embedded right into the slide — so it stays visible even when you only share this browser tab.'}
                            </p>
                        </>
                    )}

                    {formData.type === 'link' && (
                        <div className="editor-grid">
                            <div>
                                <label className="form-label">Button Label</label>
                                <input
                                    type="text"
                                    value={formData.linkText}
                                    onChange={e => setFormData({ ...formData, linkText: e.target.value })}
                                    className="weather-input"
                                    placeholder="Open link"
                                />
                            </div>
                            <div>
                                <label className="form-label">Destination URL</label>
                                <input
                                    type="url"
                                    value={formData.href}
                                    onChange={e => setFormData({ ...formData, href: e.target.value })}
                                    className="weather-input"
                                    placeholder="https://example.com"
                                />
                            </div>
                        </div>
                    )}

                    <button
                        type="submit"
                        className="btn btn-primary"
                        style={{ width: '100%', padding: '1.2rem', fontSize: '1rem', marginTop: '0.5rem' }}
                    >
                        {initialData ? 'Save Changes' : 'Add Slide'} <Check size={20} />
                    </button>
                </form>
            </Motion.div>
        </Motion.div>
    );
};

export default EditorModal;
