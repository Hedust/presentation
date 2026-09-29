import { useEffect, useRef } from 'react';
import { Play, CircleCheck, CircleAlert, Maximize, Minimize, Square } from 'lucide-react';
import { useTerminalSession } from '../utils/useTerminalSession';
import { useFullscreen } from '../utils/useFullscreen';
import { describeCommand } from '../utils/launcher';

/* Embedded terminal slide — runs a console program (e.g. a Java project)
   through /api/term/*, streams its output into the slide via SSE, and
   forwards typed input to the program's stdin. */
const TerminalCommandSlide = ({ slide }) => {
    const { running, starting, output, exitCode, error, inputValue, setInputValue, start, stop, sendInput } = useTerminalSession(slide);
    const outputRef = useRef(null);
    const shellRef = useRef(null);
    const [isFullscreen, toggleFullscreen] = useFullscreen(shellRef);

    // Keep the newest output in view.
    useEffect(() => {
        const el = outputRef.current;
        if (el) el.scrollTop = el.scrollHeight;
    }, [output]);

    return (
        <div className="present-app-layout">
            <div className="present-app-header">
                <h2 className="present-app-title">{slide.title}</h2>
                <div className="present-app-actions">
                    {running ? (
                        <button type="button" className="glass camera-pip-button" onClick={stop}>
                            <Square size={13} /> Stop
                        </button>
                    ) : (
                        <button type="button" className="glass camera-pip-button" onClick={start} disabled={starting || !slide.command?.trim()} title={describeCommand(slide)}>
                            <Play size={13} /> {starting ? 'Starting…' : 'Run'}
                        </button>
                    )}
                    <button type="button" className="glass camera-pip-button" onClick={toggleFullscreen} title="Show the terminal full screen">
                        <Maximize size={13} /> Fullscreen
                    </button>
                </div>
            </div>

            <div ref={shellRef} className="glass present-term-shell">
                <pre ref={outputRef} className="present-term-output">
                    {output || (running ? '' : 'Press Run to start the program.')}
                </pre>
                <form className="present-term-input-row" onSubmit={sendInput}>
                    <span className="present-term-prompt">›</span>
                    <input
                        type="text"
                        className="present-term-input"
                        value={inputValue}
                        onChange={(e) => setInputValue(e.target.value)}
                        placeholder={running ? 'Type input for the program and press Enter…' : 'Program is not running'}
                        disabled={!running}
                    />
                </form>
                {isFullscreen && (
                    <button type="button" className="glass camera-pip-button present-app-fs-exit" onClick={toggleFullscreen}>
                        <Minimize size={13} /> Exit fullscreen
                    </button>
                )}
            </div>

            {(error || exitCode !== null) && (
                <div className={`present-command-status ${error || exitCode ? 'present-command-status-error' : ''}`}>
                    {error || exitCode ? <CircleAlert size={15} /> : <CircleCheck size={15} />}
                    <span>{error || `Process exited with code ${exitCode}`}</span>
                </div>
            )}
        </div>
    );
};

export default TerminalCommandSlide;
