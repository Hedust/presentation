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
    href: initialData?.href || ''
});

const EditorModal = ({ onClose, onSave, initialData }) => {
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
                        <p className="eyebrow">Scribe's Table</p>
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
                            placeholder="Add supporting text for this slide..."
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
