import { useState, useEffect, useCallback, useRef, lazy, Suspense } from 'react'
import Navbar from './components/Navbar'
import EditorWorkspace from './components/EditorWorkspace'
import { useDeckHistory } from './utils/useDeckHistory'
import './workspace.css'
import { normalizeSlide, ensureUniqueIds } from './utils/slideSchema'
import { useDeckLibrary } from './utils/useDeckLibrary'
import DeckLibrary from './components/DeckLibrary'
import PrintDeck from './components/PrintDeck'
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


const getStoredSlides = () => {
  if (typeof window === 'undefined') {
    return { slides: [defaultSlide], error: '' };
  }

  try {
    const saved = localStorage.getItem('sunnyside-slides');
    if (!saved) {
      return { slides: [defaultSlide], error: '' };
    }

    const parsed = JSON.parse(saved);
    if (!Array.isArray(parsed)) throw new Error('Invalid saved deck');

    return { slides: ensureUniqueIds(parsed.map((slide, index) => normalizeSlide(slide, Date.now() + index))), error: '' };
  } catch (error) {
    console.error('Failed to parse saved slides:', error);
    return { slides: [defaultSlide], error: 'Saved slides could not be loaded. The original storage has been left untouched. Import a backup or edit a slide to start saving again.' };
  }
}

function readLegacyRecord() {
  const stored = getStoredSlides();
  let name = 'Untitled presentation', transitionMode = 'classic', importBackup = null;
  try {
    name = localStorage.getItem('deck-name') || name;
    const transition = localStorage.getItem('deck-transition');
    if (['classic', 'quick', 'instant'].includes(transition)) transitionMode = transition;
    const backup = JSON.parse(localStorage.getItem('deck-before-import'));
    if (Array.isArray(backup)) importBackup = ensureUniqueIds(backup.map((slide, i) => normalizeSlide(slide, i + 1)));
  } catch { /* The visible deck remains available when a preference is corrupt. */ }
  return { ...stored, name, theme: getStoredTheme(), transitionMode, importBackup, presenterMinutes: 5, blocked: !!stored.error };
}

function DeckEditor({ record, onRecordChange, onOpenLibrary, libraryError, legacyProtected }) {
  const [initialDeck] = useState(() => ({ slides: record.slides, error: record.error || '' }));
  const { slides, update: setSlides, undo, redo, endGroup, canUndo, canRedo } = useDeckHistory(initialDeck.slides);
  const [selectedId, setSelectedId] = useState(initialDeck.slides[0]?.id);
  const selectedSlide = slides.find(slide => slide.id === selectedId) || slides[0];
  const [presentIndex, setPresentIndex] = useState(0);
  const [deckName, setDeckName] = useState(record.name);
  const [storageError, setStorageError] = useState(initialDeck.error);
  const [savePaused, setSavePaused] = useState(!!initialDeck.error);
  const [importBackup, setImportBackup] = useState(record.importBackup);
  const [importNotice, setImportNotice] = useState('');
  const slidesRef = useRef(slides);
  const importReader = useRef(null);
  useEffect(() => () => { importReader.current?.abort(); }, []);
  useEffect(() => { slidesRef.current = slides; }, [slides]);

  const [isPresenting, setIsPresenting] = useState(false)
  const [isPrinting, setIsPrinting] = useState(false)
  const [theme, setTheme] = useState(record.theme)
  const [gesturesEnabled, setGesturesEnabled] = useState(() => getStoredGestureSettings().enabled)
  const [showCameraPreview, setShowCameraPreview] = useState(() => getStoredGestureSettings().showPreview)
  const [transitionMode, setTransitionMode] = useState(record.transitionMode);
  const [presenterMinutes, setPresenterMinutes] = useState(record.presenterMinutes || 5);
  const recordId = record.id;

  useEffect(() => {
    onRecordChange(recordId, { slides, name: deckName, theme, transitionMode, presenterMinutes, importBackup, blocked: savePaused, error: savePaused ? initialDeck.error : '' });
  }, [onRecordChange, recordId, slides, deckName, theme, transitionMode, presenterMinutes, importBackup, savePaused, initialDeck.error]);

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
    if (savePaused || legacyProtected) return;
    try {
      localStorage.setItem('sunnyside-slides', JSON.stringify(slides));
      setStorageError('');
    } catch (error) {
      console.error('Failed to save slides:', error);
      setStorageError('Slides could not be saved in this browser. Export your slides before closing the page.');
    }
  }, [slides, savePaused, legacyProtected]);

  useEffect(() => {
    try { localStorage.setItem('deck-transition', transitionMode); } catch { /* preference only */ }
  }, [transitionMode]);

  const selectSlide = useCallback((id) => { setSelectedId(id); endGroup(); }, [endGroup]);

  const handleAddSlide = () => {
    const slide = normalizeSlide({ id: crypto.randomUUID(), title: 'Untitled slide', type: 'text' });
    setSavePaused(false);
    setSlides(current => [...current, slide]);
    setSelectedId(slide.id);
  };

  const handleChange = (field, value) => {
    if (!selectedSlide) return;
    setSavePaused(false);
    setSlides(current => current.map(slide => slide.id === selectedSlide.id ? { ...slide, [field]: value } : slide), `${selectedSlide.id}:${field}`);
  };

  const handleReorder = useCallback((newOrder) => {
    setSavePaused(false);
    setSlides(newOrder);
  }, [setSlides]);

  const handleDuplicate = () => {
    if (!selectedSlide) return;
    const duplicate = { ...selectedSlide, id: crypto.randomUUID(), title: `${selectedSlide.title || 'Untitled slide'} copy` };
    setSavePaused(false);
    setSlides(current => {
      const next = [...current];
      next.splice(current.findIndex(slide => slide.id === selectedSlide.id) + 1, 0, duplicate);
      return next;
    });
    setSelectedId(duplicate.id);
  };

  const handleDelete = () => {
    if (!selectedSlide) return;
    const index = slides.indexOf(selectedSlide);
    setSavePaused(false);
    setSlides(current => current.filter(slide => slide.id !== selectedSlide.id));
    setSelectedId(slides[index + 1]?.id ?? slides[index - 1]?.id);
  };

  const handlePresent = (index = 0) => {
    if (!slides.length) return;
    endGroup();
    setPresentIndex(index);
    setIsPresenting(true);
  };

  useEffect(() => {
    if (isPresenting || isPrinting) return;
    const shortcut = event => {
      if (!(event.ctrlKey || event.metaKey) || event.altKey || event.key.toLowerCase() !== 'z') return;
      const target = event.target;
      if (target instanceof Element && (target.closest('input, textarea, select') || target.isContentEditable)) return;
      event.preventDefault();
      if (event.shiftKey) redo(); else undo();
    };
    window.addEventListener('keydown', shortcut);
    return () => window.removeEventListener('keydown', shortcut);
  }, [isPresenting, isPrinting, undo, redo]);

  const handleDeckName = value => {
    setDeckName(value);
    try { localStorage.setItem('deck-name', value); } catch { /* Slide saving reports storage failures. */ }
  };

  const handleExport = () => {
    const dataStr = JSON.stringify(slides, null, 2);
    const dataUri = URL.createObjectURL(new Blob([dataStr], { type: 'application/json' }));

    const exportFileDefaultName = `${deckName.trim().replace(/[<>:"/\\|?*]/g, '-') || 'presentation'}.json`;

    const linkElement = document.createElement('a');
    linkElement.setAttribute('href', dataUri);
    linkElement.setAttribute('download', exportFileDefaultName);
    linkElement.click();
    setTimeout(() => URL.revokeObjectURL(dataUri), 1000);
  };

  const handleImport = (event) => {
    const file = event.target.files[0];
    if (!file) return;

    importReader.current?.abort();
    const reader = new FileReader();
    importReader.current = reader;
    reader.onload = (e) => {
      try {
        const fileContent = e.target?.result;
        if (typeof fileContent !== 'string') {
          throw new Error('Unsupported file content');
        }

        const importedSlides = JSON.parse(fileContent);
        if (Array.isArray(importedSlides)) {
          const backup = slidesRef.current;
          setImportBackup(backup);
          try {
            localStorage.setItem('deck-before-import', JSON.stringify(backup));
            setImportNotice('Import complete. Undo import restores the previous slides. Keep a JSON backup if a save warning appears.');
          } catch {
            setImportNotice('Import complete. The previous deck can only be restored until this page closes.');
          }
          setSavePaused(false);
          setSlides(ensureUniqueIds(importedSlides.map((slide, index) => normalizeSlide(slide, slide?.id ?? Date.now() + index))));
        } else {
          alert('Invalid file format. Please upload a JSON file containing an array of slides.');
        }
      } catch (err) {
        console.error('Error importing slides:', err);
        alert('Failed to import slides. Please check the file content.');
      }
    };
    reader.onerror = () => setImportNotice('The file could not be read. Your slides have not changed.');
    reader.readAsText(file);
    // Clear the input value so the same file can be uploaded again if needed
    event.target.value = '';
  };

  const undoImport = () => {
    if (!importBackup) return;
    setSavePaused(false);
    setSlides(importBackup);
    setImportBackup(null);
    setImportNotice('Previous deck restored.');
    try { localStorage.removeItem('deck-before-import'); } catch { /* restored in memory */ }
  };

  if (isPrinting) return <PrintDeck slides={slides} deckName={deckName} theme={theme} onClose={() => setIsPrinting(false)} />;

  return (
    <div className={`app ${isPresenting ? '' : 'workspace-app'}`}>
      {isPresenting ? (
        <Suspense fallback={<div className="presentation-shell"><div className="app presentation-background" /></div>}>
          <PresentationMode
            slides={slides}
            initialIndex={presentIndex}
            onExit={() => setIsPresenting(false)}
            theme={theme}
            gesturesEnabled={gesturesEnabled}
            onToggleGestures={() => setGesturesEnabled((on) => !on)}
            showCameraPreview={showCameraPreview}
            transitionMode={transitionMode}
            presenterMinutes={presenterMinutes}
          />
        </Suspense>
      ) : (
        <>
          <Navbar
            onAddSlide={handleAddSlide}
            onPresent={() => handlePresent(0)}
            onExport={handleExport}
            onExportPdf={() => setIsPrinting(true)}
            onOpenLibrary={onOpenLibrary}
            onImport={handleImport}
            slideCount={slides.length}
            theme={theme}
            onThemeChange={setTheme}
            gesturesEnabled={gesturesEnabled}
            onGesturesToggle={() => setGesturesEnabled(on => !on)}
            showCameraPreview={showCameraPreview}
            onPreviewToggle={() => setShowCameraPreview(visible => !visible)}
            transitionMode={transitionMode}
            onTransitionChange={setTransitionMode}
            presenterMinutes={presenterMinutes}
            onPresenterMinutesChange={setPresenterMinutes}
            deckName={deckName}
            onDeckNameChange={handleDeckName}
            storageError={libraryError || storageError}
            canUndo={canUndo}
            canRedo={canRedo}
            onUndo={undo}
            onRedo={redo}
          />
          {(importNotice || importBackup) && <div className="workspace-notice" role="status">
            <span>{importNotice || 'A deck from before your last import is available.'}</span>
            {importBackup && <button className="workspace-action" onClick={undoImport}>Undo import</button>}
          </div>}
          <EditorWorkspace
            slides={slides}
            selectedId={selectedSlide?.id}
            onSelect={selectSlide}
            onChange={handleChange}
            onEndEdit={endGroup}
            onReorder={handleReorder}
            onDuplicate={handleDuplicate}
            onDelete={handleDelete}
            onAdd={handleAddSlide}
            onPresent={handlePresent}
          />
        </>
      )}
    </div>
  )
}

function App() {
  const library = useDeckLibrary(readLegacyRecord);
  const [libraryOpen, setLibraryOpen] = useState(false);
  return <>
    <DeckEditor key={library.activeId} record={library.active} onRecordChange={library.update} libraryError={library.error} legacyProtected={library.legacyProtected} onOpenLibrary={() => setLibraryOpen(true)} />
    {libraryOpen && <DeckLibrary decks={library.decks} activeId={library.activeId} error={library.error}
      deletedDecks={library.deletedDecks} deletionDisabled={library.legacyProtected}
      onDelete={library.remove} onUndoDelete={library.undoDelete}
      onClose={() => setLibraryOpen(false)}
      onSelect={id => { library.select(id); setLibraryOpen(false); }}
      onCreate={() => { library.create(); setLibraryOpen(false); }}
      onOpenFile={deck => { library.openFile(deck); setLibraryOpen(false); }}
      onDuplicate={deck => { library.create(deck); setLibraryOpen(false); }} />}
  </>;
}

export default App
