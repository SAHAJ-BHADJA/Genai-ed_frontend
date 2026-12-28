'use client';

import { useRef, useState } from 'react';
import { X, Copy, Check, Maximize2 } from 'lucide-react';
import Markdown from './Markdown';
import { Dialog, DialogContent, DialogTitle } from './ui/dialog';

interface ModelOutputExpandModalProps {
  isOpen: boolean;
  onClose: () => void;
  modelName: string;
  modelIcon?: string;
  modelAccent?: string;
  modelProvider?: string;
  content: string;
  latencyMs?: number;
}

export function ModelOutputExpandModal({
  isOpen,
  onClose,
  modelName,
  modelIcon,
  modelAccent,
  modelProvider,
  content,
  latencyMs
}: ModelOutputExpandModalProps) {
  const [copied, setCopied] = useState(false);

  const previousFocus = useRef<HTMLElement | null>(null);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(content);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch (err) {
      console.error('Failed to copy:', err);
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={(open) => { if (!open) onClose(); }}>
      <DialogContent aria-describedby={undefined} onOpenAutoFocus={() => { previousFocus.current = document.activeElement as HTMLElement; }} onCloseAutoFocus={(event) => { event.preventDefault(); previousFocus.current?.focus(); }} className="flex max-h-[90dvh] w-[calc(100vw-1rem)] max-w-5xl flex-col gap-0 overflow-hidden rounded-2xl border-t-4 bg-white p-0 shadow-2xl [&>button]:hidden" style={{ borderTopColor: modelAccent || '#a90000' }}>
        <div className="flex flex-shrink-0 items-center justify-between border-b border-gray-200 bg-gray-50 gap-3 px-4 py-4 sm:px-6">
          <div className="flex min-w-0 items-center gap-3">
            {modelIcon ? (
              <span className="text-2xl">{modelIcon}</span>
            ) : modelAccent ? (
              <span
                className="h-3.5 w-3.5 shrink-0 rounded-full ring-4 ring-white shadow-sm"
                style={{ backgroundColor: modelAccent }}
              />
            ) : null}
            <div>
              <DialogTitle className="break-words font-semibold text-gray-900 text-base sm:text-lg">
                {modelName}
              </DialogTitle>
              {(modelProvider || (latencyMs !== undefined && latencyMs > 0)) && (
                <p className="mt-0.5 text-xs text-gray-600">
                  {[modelProvider, latencyMs !== undefined && latencyMs > 0 ? `${(latencyMs / 1000).toFixed(1)}s response time` : '']
                    .filter(Boolean)
                    .join(' · ')}
                </p>
              )}
            </div>
          </div>
          <div className="flex shrink-0 items-center gap-1 sm:gap-2">
            <button
              onClick={handleCopy}
              className="flex h-11 w-11 items-center justify-center hover:bg-gray-200 rounded-lg transition-colors"
              title="Copy to clipboard"
              aria-label="Copy to clipboard"
            >
              {copied ? (
                <Check className="w-5 h-5 text-green-600" />
              ) : (
                <Copy className="w-5 h-5 text-gray-600" />
              )}
            </button>
            <button
              onClick={onClose}
              className="flex h-11 w-11 items-center justify-center hover:bg-gray-200 rounded-lg transition-colors"
              aria-label="Close modal"
            >
              <X className="w-5 h-5 text-gray-600" />
            </button>
          </div>
        </div>

        <div className="min-h-0 min-w-0 flex-1 overflow-y-auto px-4 py-5 sm:px-10 sm:py-7">
          <div className="prose prose-sm mx-auto max-w-3xl [&_.markdown-content]:text-[15px] [&_.markdown-content]:leading-7">
            <Markdown value={content} />
          </div>
        </div>

        {copied && (
          <div className="absolute bottom-6 right-6 bg-green-600 text-white px-4 py-2 rounded-lg shadow-lg animate-fade-in">
            Copied to clipboard!
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}

export function ExpandButton({ onClick }: { onClick: () => void }) {
  return (
    <button
      onClick={onClick}
      className="p-1.5 hover:bg-gray-200 rounded transition-colors"
      title="Expand output"
      aria-label="Expand output"
    >
      <Maximize2 className="w-4 h-4 text-gray-600" />
    </button>
  );
}
