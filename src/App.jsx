import { useState, useEffect, useMemo, lazy, Suspense } from 'react'
import Navbar from './components/Navbar'
import Hero from './components/Hero'
import SlideRow from './components/SlideRow'
import EditorModal from './components/EditorModal'
import { getTheme, isValidTheme } from './themes'

// Loaded only when presenting — keeps the syntax highlighter and the
// gesture-recognition stack out of the editor view's initial bundle.
const PresentationMode = lazy(() => import('./components/PresentationMode'))

const defaultSlide = {
  id: 1,
  title: "Forge a deck worthy of the crypt",
  description: "A torch-lit dungeon deck builder. Gather your slides like loot, arrange your party, and descend into full-screen presentation mode.",
  image: "https://images.unsplash.com/photo-1585951237318-9ea5e175b891?q=80&w=2069&auto=format&fit=crop",
  type: 'image'
}

const normalizeSlide = (slide, fallbackId = Date.now()) => ({
  id: slide?.id ?? fallbackId,
  title: typeof slide?.title === 'string' && slide.title.trim() ? slide.title : 'Untitled slide',
  description: typeof slide?.description === 'string' ? slide.description : '',
  image: typeof slide?.image === 'string' ? slide.image : '',
  type: ['image', 'video', 'code', 'text', 'link', 'command'].includes(slide?.type) ? slide.type : 'image',
  code: typeof slide?.code === 'string' ? slide.code : '',
  linkText: typeof slide?.linkText === 'string' && slide.linkText.trim() ? slide.linkText : 'Open link',
  href: typeof slide?.href === 'string' ? slide.href : '',
  notes: typeof slide?.notes === 'string' ? slide.notes : '',
  command: typeof slide?.command === 'string' ? slide.command : '',
  cwd: typeof slide?.cwd === 'string' ? slide.cwd : '',
  appUrl: typeof slide?.appUrl === 'string' ? slide.appUrl : '',
  terminal: slide?.terminal === true,
})

const getStoredTheme = () => {
  try {
    const saved = localStorage.getItem('deck-theme');
    return isValidTheme(saved) ? saved : 'dungeon';
  } catch {
    return 'dungeon';
  }
}

const getStoredGestureSettings = () => {
  try {
    const saved = JSON.parse(localStorage.getItem('deck-gestures') || '{}');
    return {
      enabled: saved.enabled === true,
      showPreview: saved.showPreview !== false,
    };
  } catch {
    return { enabled: false, showPreview: true };
  }
}

// Duplicate ids break React keys and drag-and-drop, so regenerate any repeats.
const ensureUniqueIds = (slides) => {
  const seen = new Set();
  return slides.map((slide, index) => {
    let { id } = slide;
    while (seen.has(id)) {
      id = Date.now() + index + Math.floor(Math.random() * 100000);
    }
    seen.add(id);
    return id === slide.id ? slide : { ...slide, id };
  });
};

const getStoredSlides = () => {
  if (typeof window === 'undefined') {
    return [defaultSlide];
  }

  try {
    const saved = localStorage.getItem('sunnyside-slides');
    if (!saved) {
      return [defaultSlide];
    }

    const parsed = JSON.parse(saved);
    if (!Array.isArray(parsed) || parsed.length === 0) {
      return [defaultSlide];
    }

    return ensureUniqueIds(parsed.map((slide, index) => normalizeSlide(slide, slide?.id ?? Date.now() + index)));
  } catch (error) {
    console.error('Failed to parse saved slides:', error);
    return [defaultSlide];
  }
}

function App() {
  const [slides, setSlides] = useState(getStoredSlides);

  const [isEditorOpen, setIsEditorOpen] = useState(false)
  const [isPresenting, setIsPresenting] = useState(false)
  const [theme, setTheme] = useState(getStoredTheme)
  const [gesturesEnabled, setGesturesEnabled] = useState(() => getStoredGestureSettings().enabled)
  const [showCameraPreview, setShowCameraPreview] = useState(() => getStoredGestureSettings().showPreview)

  const copy = getTheme(theme);

  // Memoized so the preview row doesn't get a fresh array (and re-render) on every App render.
  const reversedSlides = useMemo(() => [...slides].reverse(), [slides]);

  useEffect(() => {
    document.documentElement.dataset.theme = theme;
    document.title = getTheme(theme).pageTitle;
    try {
      localStorage.setItem('deck-theme', theme);
    } catch (error) {
      console.error('Failed to save theme:', error);
    }
  }, [theme]);

  useEffect(() => {
    try {
      localStorage.setItem('deck-gestures', JSON.stringify({ enabled: gesturesEnabled, showPreview: showCameraPreview }));
    } catch (error) {
      console.error('Failed to save gesture settings:', error);
    }
  }, [gesturesEnabled, showCameraPreview]);

  useEffect(() => {
    try {
      localStorage.setItem('sunnyside-slides', JSON.stringify(slides));
    } catch (error) {
      console.error('Failed to save slides:', error);
    }
  }, [slides]);

  const [editingSlide, setEditingSlide] = useState(null);

  const handleSaveSlide = (slideData) => {
    if (editingSlide) {
      setSlides((currentSlides) => currentSlides.map((slide) => (
        slide.id === editingSlide.id
          ? normalizeSlide({ ...slide, ...slideData }, editingSlide.id)
          : slide
      )));
      setEditingSlide(null);
    } else {
      setSlides((currentSlides) => [...currentSlides, normalizeSlide(slideData, Date.now())]);
    }
  };

  const openEditor = (slide = null) => {
    setEditingSlide(slide);
    setIsEditorOpen(true);
  };

  const handleReorder = (newOrder) => {
    setSlides(newOrder);
  }

  const handleDeleteSlide = (slideId) => {
    if (window.confirm('Are you sure you want to delete this slide?')) {
      setSlides((currentSlides) => currentSlides.filter((slide) => slide.id !== slideId));
    }
  };


  const handlePresent = () => {
    if (slides.length === 0) {
      alert('Add at least one slide before presenting.');
      return;
    }
    setIsPresenting(true);
  };

  const handleExport = () => {
    const dataStr = JSON.stringify(slides, null, 2);
    const dataUri = 'data:application/json;charset=utf-8,' + encodeURIComponent(dataStr);

    const exportFileDefaultName = 'sunnyside-slides.json';

    const linkElement = document.createElement('a');
    linkElement.setAttribute('href', dataUri);
    linkElement.setAttribute('download', exportFileDefaultName);
    linkElement.click();
  };

  const handleImport = (event) => {
    const file = event.target.files[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (e) => {
      try {
        const fileContent = e.target?.result;
        if (typeof fileContent !== 'string') {
          throw new Error('Unsupported file content');
        }

        const importedSlides = JSON.parse(fileContent);
        if (Array.isArray(importedSlides) && importedSlides.length > 0) {
          setSlides(ensureUniqueIds(importedSlides.map((slide, index) => normalizeSlide(slide, slide?.id ?? Date.now() + index))));
          alert('Slides imported successfully!');
        } else {
          alert('Invalid file format. Please upload a JSON file containing a non-empty array of slides.');
        }
      } catch (err) {
        console.error('Error importing slides:', err);
        alert('Failed to import slides. Please check the file content.');
      }
    };
    reader.readAsText(file);
    // Clear the input value so the same file can be uploaded again if needed
    event.target.value = '';
  };

  return (
    <div className="app">
      {isPresenting ? (
        <Suspense fallback={<div className="presentation-shell"><div className="app presentation-background" /></div>}>
          <PresentationMode
            slides={slides}
            onExit={() => setIsPresenting(false)}
            theme={theme}
            gesturesEnabled={gesturesEnabled}
            onToggleGestures={() => setGesturesEnabled((on) => !on)}
            showCameraPreview={showCameraPreview}
          />
        </Suspense>
      ) : (
        <>
          <Navbar
            onAddSlide={() => openEditor(null)}
            onPresent={handlePresent}
            onExport={handleExport}
            onImport={handleImport}
            slideCount={slides.length}
            theme={theme}
            onThemeChange={setTheme}
            gesturesEnabled={gesturesEnabled}
            onGesturesToggle={() => setGesturesEnabled((on) => !on)}
            showCameraPreview={showCameraPreview}
            onPreviewToggle={() => setShowCameraPreview((visible) => !visible)}
            copy={copy}
          />
          <main className="app-shell">
            <Hero slide={slides[0]} onPlay={handlePresent} slideCount={slides.length} copy={copy} />
            <div className="content-rows">
              <SlideRow title={copy.rowSlides} eyebrow={copy.rowEyebrow} typeIcons={copy.icons.slideTypes} slides={slides} onReorder={handleReorder} onEdit={openEditor} onDelete={handleDeleteSlide} />
              <SlideRow title={copy.rowPreview} eyebrow={copy.rowEyebrow} typeIcons={copy.icons.slideTypes} slides={reversedSlides} />
            </div>
          </main>

          {isEditorOpen && (
            <EditorModal
              key={editingSlide?.id ?? 'new-slide'}
              onClose={() => { setIsEditorOpen(false); setEditingSlide(null); }}
              onSave={handleSaveSlide}
              initialData={editingSlide}
              eyebrow={copy.editorEyebrow}
            />
          )}
        </>
      )}
    </div>
  )
}

export default App
