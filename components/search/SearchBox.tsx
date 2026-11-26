import { useState, useEffect, useRef } from 'react';
import { Keyboard } from 'lucide-react';
import { Input } from '@/components/ui/Input';
import { Button } from '@/components/ui/Button';
import { Icons } from '@/components/ui/Icon';
import { SearchHistoryDropdown } from '@/components/search/SearchHistoryDropdown';
import { TVRemoteKeyboardModal } from '@/components/search/TVRemoteKeyboardModal';
import { useSearchHistory } from '@/lib/hooks/useSearchHistory';
import { useIsTV } from '@/lib/contexts/TVContext';
import { useSearchBoxHandlers } from './hooks/useSearchBoxHandlers';

interface SearchBoxProps {
    onSearch: (query: string) => void;
    onClear?: () => void;
    initialQuery?: string;
    placeholder?: string;
    isPremium?: boolean;
}

export function SearchBox({ onSearch, onClear, initialQuery = '', placeholder = '搜尋電影、電視劇、綜藝...', isPremium = false }: SearchBoxProps) {
    const [query, setQuery] = useState(initialQuery);
    const [isTVKeyboardOpen, setIsTVKeyboardOpen] = useState(false);
    const inputRef = useRef<HTMLInputElement>(null);
    const isTV = useIsTV();

    // Search history hook
    const {
        searchHistory,
        isDropdownOpen,
        highlightedIndex,
        showDropdown,
        hideDropdown,
        addSearch,
        removeSearch,
        clearAll,
        selectHistoryItem,
        navigateDropdown,
        resetHighlight,
    } = useSearchHistory((selectedQuery) => {
        setQuery(selectedQuery);
        onSearch(selectedQuery);
        // Blur the input after selecting from history
        inputRef.current?.blur();
    }, isPremium);

    // Update query when initialQuery changes
    useEffect(() => {
        setQuery(initialQuery);
    }, [initialQuery]);

    const {
        handleSubmit,
        handleClear,
        handleInputFocus,
        handleInputBlur,
        handleKeyDown,
    } = useSearchBoxHandlers({
        query,
        setQuery,
        onSearch,
        onClear,
        inputRef,
        isDropdownOpen,
        highlightedIndex,
        searchHistory,
        addSearch,
        hideDropdown,
        showDropdown,
        resetHighlight,
        selectHistoryItem,
        navigateDropdown,
    });

    return (
        <form onSubmit={handleSubmit} className="relative group" style={{ isolation: 'isolate' }}>
            <Input
                ref={inputRef}
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                onFocus={handleInputFocus}
                onBlur={handleInputBlur}
                onKeyDown={handleKeyDown}
                placeholder={placeholder}
                className="text-base sm:text-lg pr-28 sm:pr-36 md:pr-44 truncate"
                aria-label="搜索视频内容"
                aria-expanded={isDropdownOpen}
                aria-controls="search-history-dropdown"
                aria-autocomplete="list"
                data-focusable
            />

            <div className="absolute right-2 top-1/2 -translate-y-1/2 flex items-center gap-1 z-10">
                {isTV && (
                    <button
                        type="button"
                        data-focusable
                        onClick={() => setIsTVKeyboardOpen(true)}
                        className="p-2 rounded-[var(--radius-xl)] text-[var(--text-color)] opacity-80 hover:opacity-100 hover:bg-white/10 transition-all cursor-pointer"
                        aria-label="開啟電視遙控器鍵盤"
                        title="電視遙控器輸入"
                    >
                        <Keyboard size={20} />
                    </button>
                )}
                {query && (
                    <button
                        type="button"
                        data-focusable
                        onClick={handleClear}
                        className="p-2 text-[var(--text-color)] opacity-70 hover:opacity-100 transition-opacity touch-manipulation cursor-pointer"
                        aria-label="清除搜尋"
                    >
                        <Icons.X size={20} />
                    </button>
                )}
                <Button
                    type="submit"
                    data-focusable
                    disabled={!query.trim()}
                    variant="primary"
                    className="px-3 sm:px-4 md:px-6"
                >
                    <span className="flex items-center gap-2">
                        <Icons.Search size={20} />
                        <span className="hidden sm:inline">搜尋</span>
                    </span>
                </Button>
            </div>

            <TVRemoteKeyboardModal
                isOpen={isTVKeyboardOpen}
                value={query}
                onChange={setQuery}
                onSubmit={(nextQuery) => {
                    addSearch(nextQuery);
                    onSearch(nextQuery);
                }}
                onClose={() => setIsTVKeyboardOpen(false)}
                onRequestNativeKeyboard={() => {
                    setTimeout(() => {
                        inputRef.current?.focus();
                        const win = window as unknown as {
                            KVideoAndroid?: { showSoftKeyboard?: () => void };
                        };
                        win.KVideoAndroid?.showSoftKeyboard?.();
                    }, 80);
                }}
            />

            {/* Search History Dropdown */}
            <SearchHistoryDropdown
                isOpen={isDropdownOpen}
                searchHistory={searchHistory}
                highlightedIndex={highlightedIndex}
                triggerRef={inputRef}
                onSelectItem={selectHistoryItem}
                onRemoveItem={removeSearch}
                onClearAll={clearAll}
            />
        </form>
    );
}
