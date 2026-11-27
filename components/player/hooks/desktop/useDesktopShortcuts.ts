import { useEffect } from 'react';

interface UseDesktopShortcutsProps {
    videoRef: React.RefObject<HTMLVideoElement | null>;
    isPlaying: boolean;
    isTV?: boolean;
    isFullscreen?: boolean;
    volume: number;
    isPiPSupported: boolean;
    togglePlay: () => void;
    toggleMute: () => void;
    toggleFullscreen: () => void;
    toggleWindowFullscreen: () => void;
    exitFullscreen?: () => void;
    togglePictureInPicture: () => void;
    skipForward: () => void;
    skipBackward: () => void;
    showVolumeBarTemporarily: () => void;
    setShowControls: (show: boolean) => void;
    setVolume: (volume: number) => void;
    setIsMuted: (muted: boolean) => void;
    controlsTimeoutRef: React.MutableRefObject<NodeJS.Timeout | null>;
}

export function useDesktopShortcuts({
    videoRef,
    isPlaying,
    isTV = false,
    isFullscreen = false,
    volume,
    isPiPSupported,
    togglePlay,
    toggleMute,
    toggleFullscreen,
    toggleWindowFullscreen,
    exitFullscreen,
    togglePictureInPicture,
    skipForward,
    skipBackward,
    showVolumeBarTemporarily,
    setShowControls,
    setVolume,
    setIsMuted,
    controlsTimeoutRef,
}: UseDesktopShortcutsProps) {
    useEffect(() => {
        const showControlsTemporarily = () => {
            setShowControls(true);
            if (controlsTimeoutRef.current) {
                clearTimeout(controlsTimeoutRef.current);
            }
            if (isPlaying) {
                controlsTimeoutRef.current = setTimeout(() => {
                    setShowControls(false);
                }, 3000);
            }
        };

        const handleKeyDown = (e: KeyboardEvent) => {
            // Ignore shortcuts if typing in an input
            if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) {
                return;
            }

            const key = e.key.toLowerCase();

            // TV Remote Mode:
            // - When NOT in fullscreen: let spatial navigation handle D-pad (ArrowUp/Down/Left/Right & Enter)
            //   so the user can freely browse episodes, sources, and buttons.
            // - When IN fullscreen: D-pad controls playback cleanly (no volume hijack; TV has hardware volume keys).
            if (isTV) {
                if (!isFullscreen) {
                    if (key === ' ') {
                        e.preventDefault();
                        showControlsTemporarily();
                        togglePlay();
                    }
                    return;
                }

                switch (key) {
                    case 'enter':
                    case ' ':
                    case 'k':
                        e.preventDefault();
                        e.stopPropagation();
                        showControlsTemporarily();
                        togglePlay();
                        break;
                    case 'arrowright':
                    case 'l':
                        e.preventDefault();
                        e.stopPropagation();
                        showControlsTemporarily();
                        skipForward();
                        break;
                    case 'arrowleft':
                    case 'j':
                        e.preventDefault();
                        e.stopPropagation();
                        showControlsTemporarily();
                        skipBackward();
                        break;
                    case 'arrowup':
                        // Show playback info/controls bar (never hijack TV volume)
                        e.preventDefault();
                        e.stopPropagation();
                        showControlsTemporarily();
                        break;
                    case 'arrowdown':
                    case 'escape':
                        // Exit fullscreen so user can select episodes or switch sources with D-pad
                        e.preventDefault();
                        e.stopPropagation();
                        if (exitFullscreen) {
                            exitFullscreen();
                        } else {
                            toggleWindowFullscreen();
                        }
                        break;
                }
                return;
            }

            // Desktop keyboard mode
            showControlsTemporarily();

            switch (key) {
                case ' ':
                case 'k':
                    e.preventDefault();
                    togglePlay();
                    break;
                case 'f':
                    e.preventDefault();
                    toggleFullscreen();
                    break;
                case 'w':
                    e.preventDefault();
                    toggleWindowFullscreen();
                    break;
                case 'm':
                    e.preventDefault();
                    toggleMute();
                    break;
                case 'p':
                    if (isPiPSupported) {
                        e.preventDefault();
                        togglePictureInPicture();
                    }
                    break;
                case 'arrowright':
                case 'l':
                    e.preventDefault();
                    skipForward();
                    break;
                case 'arrowleft':
                case 'j':
                    e.preventDefault();
                    skipBackward();
                    break;
                case 'arrowup':
                    e.preventDefault();
                    const newVolUp = Math.min(1, volume + 0.1);
                    setVolume(newVolUp);
                    if (videoRef.current) {
                        videoRef.current.volume = newVolUp;
                        videoRef.current.muted = newVolUp === 0;
                    }
                    setIsMuted(newVolUp === 0);
                    localStorage.setItem('kvideo-volume', String(newVolUp));
                    localStorage.setItem('kvideo-muted', String(newVolUp === 0));
                    showVolumeBarTemporarily();
                    break;
                case 'arrowdown':
                    e.preventDefault();
                    const newVolDown = Math.max(0, volume - 0.1);
                    setVolume(newVolDown);
                    if (videoRef.current) {
                        videoRef.current.volume = newVolDown;
                        videoRef.current.muted = newVolDown === 0;
                    }
                    setIsMuted(newVolDown === 0);
                    localStorage.setItem('kvideo-volume', String(newVolDown));
                    localStorage.setItem('kvideo-muted', String(newVolDown === 0));
                    showVolumeBarTemporarily();
                    break;
            }
        };

        window.addEventListener('keydown', handleKeyDown);
        return () => window.removeEventListener('keydown', handleKeyDown);
    }, [
        videoRef,
        isPlaying,
        isTV,
        isFullscreen,
        volume,
        isPiPSupported,
        togglePlay,
        toggleMute,
        toggleFullscreen,
        toggleWindowFullscreen,
        exitFullscreen,
        togglePictureInPicture,
        skipForward,
        skipBackward,
        showVolumeBarTemporarily,
        setShowControls,
        setVolume,
        setIsMuted,
        controlsTimeoutRef,
    ]);
}
