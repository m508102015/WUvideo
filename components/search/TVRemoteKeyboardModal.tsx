'use client';

import { useEffect, useRef } from 'react';
import { Keyboard, Delete, Search, X } from 'lucide-react';

interface TVRemoteKeyboardModalProps {
  isOpen: boolean;
  value: string;
  onChange: (nextValue: string) => void;
  onSubmit: (query: string) => void;
  onClose: () => void;
  onRequestNativeKeyboard: () => void;
}

const QUICK_TAGS = [
  '電影', '電視劇', '韓劇', '美劇', '日劇', '動漫', '綜藝', '紀錄片', '4K', '2026', '2025', '國語',
];

const KEY_ROWS = [
  ['1', '2', '3', '4', '5', '6', '7', '8', '9', '0'],
  ['Q', 'W', 'E', 'R', 'T', 'Y', 'U', 'I', 'O', 'P'],
  ['A', 'S', 'D', 'F', 'G', 'H', 'J', 'K', 'L', '-'],
  ['Z', 'X', 'C', 'V', 'B', 'N', 'M', ' '],
];

export function TVRemoteKeyboardModal({
  isOpen,
  value,
  onChange,
  onSubmit,
  onClose,
  onRequestNativeKeyboard,
}: TVRemoteKeyboardModalProps) {
  const firstKeyRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!isOpen) return;
    firstKeyRef.current?.focus();

    const handleEscape = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        onClose();
      }
    };
    window.addEventListener('keydown', handleEscape);
    return () => window.removeEventListener('keydown', handleEscape);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-[10000] flex items-center justify-center bg-black/75 backdrop-blur-md p-4"
      role="dialog"
      aria-modal="true"
      aria-label="電視遙控器鍵盤"
    >
      <div className="w-full max-w-3xl rounded-[var(--radius-2xl)] bg-[var(--glass-bg)] border border-[var(--glass-border)] p-6 shadow-2xl space-y-5 text-[var(--text-color)]">
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-2 text-lg font-bold">
            <Keyboard size={22} className="text-[var(--accent-color)]" />
            <span>電視遙控器輸入面板</span>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              data-focusable
              onClick={() => {
                onClose();
                onRequestNativeKeyboard();
              }}
              className="px-3 py-2 rounded-[var(--radius-xl)] bg-[var(--glass-bg)] border border-[var(--glass-border)] text-sm font-medium hover:border-[var(--accent-color)] cursor-pointer"
            >
              呼叫小米電視輸入法 / 語音
            </button>
            <button
              type="button"
              data-focusable
              onClick={onClose}
              className="p-2 rounded-[var(--radius-xl)] bg-[var(--glass-bg)] border border-[var(--glass-border)] hover:border-[var(--accent-color)] cursor-pointer"
              aria-label="關閉鍵盤"
            >
              <X size={20} />
            </button>
          </div>
        </div>

        <div className="px-4 py-3 rounded-[var(--radius-xl)] bg-black/30 border border-[var(--glass-border)] text-xl min-h-[52px] flex items-center justify-between">
          <span className={value ? 'text-[var(--text-color)]' : 'text-[var(--text-color-secondary)]'}>
            {value || '請使用方向鍵點選下方快速分類或字元...'}
          </span>
          {value && (
            <button
              type="button"
              data-focusable
              onClick={() => onChange('')}
              className="text-xs px-2.5 py-1 rounded-lg bg-white/10 hover:bg-white/20 cursor-pointer"
            >
              清空
            </button>
          )}
        </div>

        <div className="space-y-2">
          <div className="text-xs text-[var(--text-color-secondary)]">熱門快速搜尋（按確定鍵直接搜尋）</div>
          <div className="flex flex-wrap gap-2">
            {QUICK_TAGS.map((tag, idx) => (
              <button
                key={tag}
                ref={idx === 0 ? firstKeyRef : undefined}
                type="button"
                data-focusable
                onClick={() => {
                  onChange(tag);
                  onSubmit(tag);
                  onClose();
                }}
                className="px-3.5 py-2 rounded-[var(--radius-xl)] bg-[var(--accent-color)]/15 border border-[var(--accent-color)]/30 text-sm font-medium hover:bg-[var(--accent-color)] hover:text-white transition-colors cursor-pointer"
              >
                {tag}
              </button>
            ))}
          </div>
        </div>

        <div className="space-y-2">
          {KEY_ROWS.map((row, rowIndex) => (
            <div key={rowIndex} className="grid grid-cols-10 gap-2">
              {row.map((keyChar) => (
                <button
                  key={keyChar}
                  type="button"
                  data-focusable
                  onClick={() => onChange(value + keyChar)}
                  className={`py-2.5 rounded-[var(--radius-xl)] bg-[var(--glass-bg)] border border-[var(--glass-border)] font-semibold text-base hover:bg-[var(--accent-color)] hover:text-white transition-colors cursor-pointer ${
                    keyChar === ' ' ? 'col-span-3' : ''
                  }`}
                >
                  {keyChar === ' ' ? '空白' : keyChar}
                </button>
              ))}
            </div>
          ))}
        </div>

        <div className="grid grid-cols-3 gap-3 pt-1">
          <button
            type="button"
            data-focusable
            onClick={() => onChange(value.slice(0, -1))}
            className="flex items-center justify-center gap-2 py-3 rounded-[var(--radius-xl)] bg-[var(--glass-bg)] border border-[var(--glass-border)] font-semibold hover:border-[var(--accent-color)] cursor-pointer"
          >
            <Delete size={18} />
            <span>退格</span>
          </button>
          <button
            type="button"
            data-focusable
            onClick={() => onChange('')}
            className="py-3 rounded-[var(--radius-xl)] bg-[var(--glass-bg)] border border-[var(--glass-border)] font-semibold hover:border-[var(--accent-color)] cursor-pointer"
          >
            全部清除
          </button>
          <button
            type="button"
            data-focusable
            disabled={!value.trim()}
            onClick={() => {
              if (!value.trim()) return;
              onSubmit(value.trim());
              onClose();
            }}
            className="flex items-center justify-center gap-2 py-3 rounded-[var(--radius-xl)] bg-[var(--accent-color)] text-white font-bold disabled:opacity-40 cursor-pointer"
          >
            <Search size={18} />
            <span>開始搜尋</span>
          </button>
        </div>
      </div>
    </div>
  );
}
