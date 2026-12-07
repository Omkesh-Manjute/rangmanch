'use client';

import React, { useEffect, useRef, useState } from 'react';
import Image from 'next/image';
import { AnimatePresence, motion } from 'motion/react';
import { Check, ChevronDown, X } from 'lucide-react';
import { useRentalStore } from './rental-provider';
import type { InventoryItem } from '@/lib/types';

export interface DropdownOption {
  value: string;
  label: string;
  meta?: string;
}

interface AnimatedDropdownProps {
  label?: string;
  value: string;
  options: DropdownOption[];
  onChange: (value: string) => void;
  className?: string;
  align?: 'left' | 'right';
}

export function AnimatedDropdown({
  label,
  value,
  options,
  onChange,
  className = '',
  align = 'left',
}: AnimatedDropdownProps) {
  const [open, setOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function handleOutside(e: MouseEvent) {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    }
    function handleKey(e: KeyboardEvent) {
      if (e.key === 'Escape') setOpen(false);
    }
    document.addEventListener('mousedown', handleOutside);
    document.addEventListener('keydown', handleKey);
    return () => {
      document.removeEventListener('mousedown', handleOutside);
      document.removeEventListener('keydown', handleKey);
    };
  }, []);

  const selected = options.find((o) => o.value === value) ?? options[0];

  return (
    <div ref={containerRef} className={`relative ${className}`}>
      {label && (
        <span className="block text-xs font-medium text-[#57534E] mb-1.5">{label}</span>
      )}
      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        aria-haspopup="listbox"
        aria-expanded={open}
        className="w-full min-h-[42px] px-3.5 py-2 bg-white border border-[#E5DFD5] hover:border-[#1C1917]/40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#9F1239]/30 rounded-md flex items-center justify-between gap-3 text-sm text-[#1C1917] transition-colors cursor-pointer"
      >
        <span className="truncate font-medium whitespace-nowrap">{selected?.label}</span>
        <ChevronDown
          className={`w-4 h-4 text-[#57534E] shrink-0 transition-transform duration-150 ${
            open ? 'rotate-180' : ''
          }`}
        />
      </button>

      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0, y: -6, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -4, scale: 0.98 }}
            transition={{ duration: 0.16, ease: [0.16, 1, 0.3, 1] }}
            role="listbox"
            className={`absolute z-40 mt-1.5 min-w-[210px] w-full bg-white border border-[#E5DFD5] rounded-md shadow-lg py-1 max-h-64 overflow-y-auto ${
              align === 'right' ? 'right-0' : 'left-0'
            }`}
          >
            {options.map((opt) => {
              const isSelected = opt.value === value;
              return (
                <button
                  key={opt.value}
                  type="button"
                  role="option"
                  aria-selected={isSelected}
                  onClick={() => {
                    onChange(opt.value);
                    setOpen(false);
                  }}
                  className={`w-full px-3.5 py-2.5 text-left text-sm flex items-center justify-between gap-3 transition-colors cursor-pointer ${
                    isSelected
                      ? 'bg-[#FAF8F5] text-[#9F1239] font-semibold'
                      : 'text-[#1C1917] hover:bg-[#FAF8F5]'
                  }`}
                >
                  <span className="truncate">{opt.label}</span>
                  <span className="flex items-center gap-2 shrink-0">
                    {opt.meta && (
                      <span className="text-xs font-mono tabular-nums text-[#57534E]">
                        {opt.meta}
                      </span>
                    )}
                    {isSelected && <Check className="w-3.5 h-3.5 text-[#9F1239]" />}
                  </span>
                </button>
              );
            })}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

interface SlideDrawerProps {
  open: boolean;
  onClose: () => void;
  title: string;
  subtitle?: string;
  widthClass?: string;
  children: React.ReactNode;
}

export function SlideDrawer({
  open,
  onClose,
  title,
  subtitle,
  widthClass = 'max-w-lg',
  children,
}: SlideDrawerProps) {
  useEffect(() => {
    if (!open) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKey);
    };
  }, [open, onClose]);

  return (
    <AnimatePresence>
      {open && (
        <div className="fixed inset-0 z-50 flex justify-end">
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.18 }}
            onClick={onClose}
            className="fixed inset-0 bg-[#1C1917]/40 backdrop-blur-[2px]"
          />
          <motion.div
            initial={{ x: '100%' }}
            animate={{ x: 0 }}
            exit={{ x: '100%' }}
            transition={{ duration: 0.24, ease: [0.16, 1, 0.3, 1] }}
            role="dialog"
            aria-modal="true"
            aria-label={title}
            className={`relative z-10 w-full ${widthClass} bg-[#FAF8F5] h-full border-l border-[#E5DFD5] shadow-2xl flex flex-col`}
          >
            <div className="flex items-start justify-between gap-4 px-6 py-5 bg-white border-b border-[#E5DFD5] shrink-0">
              <div className="min-w-0">
                <h2 className="font-serif text-xl font-semibold text-[#1C1917] leading-snug">
                  {title}
                </h2>
                {subtitle && (
                  <p className="text-sm text-[#57534E] mt-1 leading-relaxed">{subtitle}</p>
                )}
              </div>
              <button
                type="button"
                onClick={onClose}
                aria-label="Close panel"
                className="p-2 -mr-1 text-[#57534E] hover:text-[#1C1917] hover:bg-[#F2EFE9] rounded-md transition-colors cursor-pointer shrink-0"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="flex-1 overflow-y-auto px-6 py-6">{children}</div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}

export function CostumeMedia({
  item,
  sizesAttr = '(max-width: 768px) 100vw, (max-width: 1200px) 50vw, 33vw',
  className = '',
}: {
  item: InventoryItem;
  sizesAttr?: string;
  className?: string;
}) {
  const [imgError, setImgError] = useState(false);
  const palette = item.swatchPalette ?? ['#9F1239', '#1C1917', '#C89D3C'];

  if (item.imageUrl && !imgError) {
    return (
      <div className={`relative w-full h-full overflow-hidden bg-[#F2EFE9] ${className}`}>
        <Image
          src={item.imageUrl}
          alt={item.name}
          fill
          sizes={sizesAttr}
          referrerPolicy="no-referrer"
          onError={() => setImgError(true)}
          className="object-cover object-[50%_18%] will-change-transform transition-transform duration-300 ease-[cubic-bezier(0.16,1,0.3,1)] group-hover:scale-[1.09]"
        />
      </div>
    );
  }

  return (
    <div
      className={`relative w-full h-full overflow-hidden bg-[#F2EFE9] flex flex-col justify-between p-2.5 sm:p-5 border-b border-[#E5DFD5] transition-transform duration-300 ease-[cubic-bezier(0.16,1,0.3,1)] group-hover:scale-[1.04] ${className}`}
    >
      <div className="flex items-center justify-between gap-1 text-[10px] sm:text-xs text-[#57534E]">
        <span className="font-mono tabular-nums tracking-tight truncate">{item.sku}</span>
        <span className="hidden sm:inline truncate">{item.category}</span>
      </div>

      <div className="my-auto py-1.5 sm:py-3">
        <div className="flex items-center gap-1.5 sm:gap-2.5 mb-2 sm:mb-3.5">
          {palette.map((hex, idx) => (
            <span
              key={`${hex}-${idx}`}
              className="block h-6 sm:h-10 flex-1 rounded-sm border border-[#1C1917]/10"
              style={{ backgroundColor: hex }}
            />
          ))}
        </div>
        <p className="font-serif text-[12px] sm:text-[16px] font-semibold text-[#1C1917] leading-snug line-clamp-2 text-balance">
          {item.name}
        </p>
        <p className="hidden sm:block text-xs text-[#57534E] mt-1.5 line-clamp-2 leading-relaxed">
          {item.fabricNotes}
        </p>
      </div>

      <div className="hidden sm:flex pt-2.5 border-t border-[#E5DFD5] items-center justify-between gap-2 text-xs text-[#57534E]">
        <span className="truncate">Atelier Swatch Archive</span>
        <span className="font-mono tabular-nums shrink-0">{item.sizeRange}</span>
      </div>
    </div>
  );
}

export function ToastViewport() {
  const { toasts, dismissToast } = useRentalStore();

  return (
    <div
      aria-live="polite"
      className="fixed bottom-5 right-5 z-[60] flex flex-col gap-2.5 max-w-sm w-[calc(100vw-2.5rem)] pointer-events-none"
    >
      <AnimatePresence>
        {toasts.map((t) => (
          <motion.div
            key={t.id}
            initial={{ opacity: 0, y: 12, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 8, scale: 0.98 }}
            transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
            className="pointer-events-auto bg-[#1C1917] text-[#FAF8F5] border border-[#292524] rounded-md px-4 py-3.5 shadow-xl flex items-start justify-between gap-3"
          >
            <div className="min-w-0">
              <p className="text-sm font-semibold leading-snug">{t.title}</p>
              {t.description && (
                <p className="text-xs text-[#D6D3D1] mt-0.5 leading-relaxed">{t.description}</p>
              )}
            </div>
            <button
              type="button"
              onClick={() => dismissToast(t.id)}
              aria-label="Dismiss notification"
              className="p-1 text-[#A8A29E] hover:text-white transition-colors cursor-pointer shrink-0"
            >
              <X className="w-4 h-4" />
            </button>
          </motion.div>
        ))}
      </AnimatePresence>
    </div>
  );
}
