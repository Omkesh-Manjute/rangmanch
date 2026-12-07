'use client';

import React, { useMemo, useState } from 'react';
import Link from 'next/link';
import { motion } from 'motion/react';
import { Search, ShoppingBag, X } from 'lucide-react';
import { COSTUME_CATEGORIES, useRentalStore } from './rental-provider';
import { StorefrontShell } from './storefront-shell';
import { CostumeMedia } from './ui-controls';
import { Tilt3DCard } from './scoop-motion';
import { formatINR } from '@/lib/whatsapp';

const QUICK_SEARCH_TERMS = [
  'Bridal Lehenga',
  'Haldi Sharara',
  'Bandhgala',
  'Sherwani',
  'Paithani Saree',
  'Hanuman',
  'Krishna',
  'Shivaji',
  'Peacock',
];

export default function SearchClient() {
  const { inventory, getAvailableStock, addToBag } = useRentalStore();
  const [query, setQuery] = useState('');
  const [audience, setAudience] = useState<'all' | 'Kids' | 'Adults'>('all');
  const [category, setCategory] = useState('all');

  const results = useMemo(() => {
    const q = query.trim().toLowerCase();
    return inventory.filter((item) => {
      if (audience === 'Kids' && item.audience === 'Adults') return false;
      if (audience === 'Adults' && item.audience === 'Kids') return false;
      if (category !== 'all' && item.category !== category) return false;
      if (!q) return true;
      const hay = `${item.name} ${item.sku} ${item.category} ${item.occasion} ${item.fabricNotes} ${item.includes} ${item.sizes.join(' ')}`.toLowerCase();
      return hay.includes(q);
    });
  }, [inventory, query, audience, category]);

  return (
    <StorefrontShell>
      <section className="max-w-[1280px] mx-auto px-4 sm:px-8 py-10 md:py-14">
        <div className="max-w-3xl">
          <p className="text-xs font-medium text-[#57534E] mb-2">
            Real-Time Wardrobe Search · Instant Counter Availability
          </p>
          <h1 className="font-serif text-[clamp(2rem,3.6vw,3rem)] font-semibold text-[#1C1917] leading-tight">
            Find Any Character, Dance or Size
          </h1>

          {/* Live Dynamic Search Field */}
          <div className="mt-6 relative">
            <Search className="w-5 h-5 text-[#57534E] absolute left-4 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              autoFocus
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Type Hanuman, Krishna, Nauvari, Ghoomar, Kids 26..."
              aria-label="Live search costumes"
              className="w-full h-14 pl-12 pr-12 bg-white border border-[#E5DFD5] focus:border-[#9F1239] focus:outline-none rounded-lg text-base text-[#1C1917] placeholder:text-[#A8A29E] shadow-xs"
            />
            {query && (
              <button
                type="button"
                onClick={() => setQuery('')}
                aria-label="Clear search"
                className="absolute right-3.5 top-1/2 -translate-y-1/2 p-1.5 text-[#57534E] hover:text-[#1C1917] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>

          {/* Interactive Quick Character Suggestions */}
          <div className="mt-4 flex flex-wrap items-center gap-2">
            <span className="text-xs text-[#57534E] mr-1">Popular:</span>
            {QUICK_SEARCH_TERMS.map((term) => (
              <button
                key={term}
                type="button"
                onClick={() => setQuery(term)}
                className={`px-3 py-1 text-xs font-medium rounded-sm border transition-colors cursor-pointer ${
                  query.toLowerCase() === term.toLowerCase()
                    ? 'bg-[#1C1917] text-white border-[#1C1917]'
                    : 'bg-white text-[#57534E] border-[#E5DFD5] hover:border-[#1C1917] hover:text-[#1C1917]'
                }`}
              >
                {term}
              </button>
            ))}
          </div>
        </div>

        {/* Audience & Category Controls */}
        <div className="mt-8 pb-5 border-b border-[#E5DFD5] flex flex-wrap items-center justify-between gap-4">
          <div className="inline-flex items-center p-1 bg-white border border-[#E5DFD5] rounded-md">
            {(
              [
                { id: 'all', label: 'All Ages' },
                { id: 'Kids', label: 'Kids' },
                { id: 'Adults', label: 'Adults' },
              ] as const
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setAudience(tab.id)}
                className={`px-3 py-1.5 text-xs font-semibold rounded-sm transition-colors cursor-pointer ${
                  audience === tab.id
                    ? 'bg-[#1C1917] text-white'
                    : 'text-[#57534E] hover:text-[#1C1917]'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <select
              aria-label="Filter by category"
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              className="px-3 py-2 text-xs font-medium bg-white border border-[#E5DFD5] rounded-md text-[#1C1917]"
            >
              <option value="all">All Categories</option>
              {COSTUME_CATEGORIES.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
            <span className="text-xs text-[#57534E] font-mono tabular-nums">
              {results.length} match{results.length === 1 ? '' : 'es'}
            </span>
          </div>
        </div>

        {/* Results Grid */}
        {results.length === 0 ? (
          <div className="mt-10 py-14 px-6 bg-white border border-[#E5DFD5] rounded-md text-center">
            <p className="font-serif text-xl font-semibold text-[#1C1917]">
              No costumes matched &ldquo;{query}&rdquo;
            </p>
            <p className="text-sm text-[#57534E] mt-2">
              Try searching by character (Hanuman, Shivaji), dance style (Kathak, Ghoomar), or size.
            </p>
            <button
              type="button"
              onClick={() => {
                setQuery('');
                setAudience('all');
                setCategory('all');
              }}
              className="mt-5 px-4 py-2 text-xs font-semibold bg-[#1C1917] text-white rounded-md cursor-pointer"
            >
              Show All Costumes
            </button>
          </div>
        ) : (
          <div className="mt-8 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {results.map((item, idx) => {
              const available = getAvailableStock(item.id);
              return (
                <Tilt3DCard key={item.id} maxTilt={5}>
                  <motion.article
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.2, delay: Math.min(idx * 0.02, 0.16) }}
                    className="group h-full bg-white border border-[#E5DFD5] rounded-md overflow-hidden flex flex-col hover:shadow-lg hover:border-[#9F1239]/35 transition-all"
                  >
                    <Link
                      href={`/costume/${item.id}`}
                      className="block relative aspect-[4/3] bg-[#F2EFE9] overflow-hidden"
                    >
                      <CostumeMedia item={item} />
                    </Link>

                    <div className="p-4 flex-1 flex flex-col justify-between">
                      <div>
                        <p className="text-xs text-[#57534E]">
                          {item.category} · {item.audience}
                        </p>
                        <Link href={`/costume/${item.id}`}>
                          <h2 className="mt-1 font-serif text-base font-semibold text-[#1C1917] group-hover:text-[#9F1239] transition-colors line-clamp-2">
                            {item.name}
                          </h2>
                        </Link>
                        <p className="mt-1 text-xs text-[#57534E] line-clamp-1">{item.sizeRange}</p>
                      </div>

                      <div className="mt-4 pt-3 border-t border-[#F2EFE9] flex items-center justify-between gap-2">
                        <div>
                          <span className="font-mono tabular-nums text-base font-bold text-[#1C1917]">
                            {formatINR(item.dailyRate)}
                          </span>
                          <span className="text-xs text-[#57534E]"> / day</span>
                        </div>
                        <button
                          type="button"
                          disabled={available === 0}
                          onClick={() => addToBag(item.id, item.sizes[0] ?? 'Standard', 1, true)}
                          className="px-3 py-1.5 text-xs font-semibold text-white bg-[#9F1239] hover:bg-[#881337] disabled:bg-[#D6CEC2] rounded-sm inline-flex items-center gap-1.5 cursor-pointer"
                        >
                          <ShoppingBag className="w-3.5 h-3.5" />
                          Add
                        </button>
                      </div>
                    </div>
                  </motion.article>
                </Tilt3DCard>
              );
            })}
          </div>
        )}
      </section>
    </StorefrontShell>
  );
}
