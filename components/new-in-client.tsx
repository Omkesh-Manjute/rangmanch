'use client';

import React, { useMemo, useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { motion } from 'motion/react';
import { ArrowRight, ShoppingBag, Wind } from 'lucide-react';
import { useRentalStore } from './rental-provider';
import { StorefrontShell } from './storefront-shell';
import type { InventoryItem } from '@/lib/types';
import { formatINR } from '@/lib/whatsapp';

function SwingingHangerCard({
  item,
  index,
  waveTick,
}: {
  item: InventoryItem;
  index: number;
  waveTick: number;
}) {
  const { addToBag, getAvailableStock } = useRentalStore();
  const [swingCount, setSwingCount] = useState(0);
  const [selectedSize, setSelectedSize] = useState(item.sizes[0] ?? 'Standard');
  const available = getAvailableStock(item.id);

  const triggerSwing = () => setSwingCount((c) => c + 1);
  const combinedKey = `${swingCount}-${waveTick}`;

  return (
    <div className="relative pt-10" style={{ perspective: 950 }}>
      {/* Overhead Rail Hook & Hanger Stem */}
      <div
        aria-hidden="true"
        className="absolute top-0 left-1/2 -translate-x-1/2 w-3 h-3 rounded-full border-2 border-[#1C1917] bg-[#FAF8F5] z-20"
      />

      <motion.div
        key={combinedKey}
        initial={
          waveTick > 0 || swingCount > 0
            ? { rotateZ: index % 2 === 0 ? 7.5 : -7.5, rotateY: index % 2 === 0 ? 8 : -8 }
            : { rotateZ: 0, rotateY: 0 }
        }
        animate={{ rotateZ: 0, rotateY: 0 }}
        transition={{
          type: 'spring',
          stiffness: 110,
          damping: 7.5,
          mass: 1.1,
          delay: waveTick > 0 && swingCount === 0 ? index * 0.06 : 0,
        }}
        whileHover={{
          rotateZ: index % 2 === 0 ? 3.5 : -3.5,
          rotateY: index % 2 === 0 ? 5 : -5,
          transition: { type: 'spring', stiffness: 220, damping: 12 },
        }}
        onMouseEnter={triggerSwing}
        onTap={triggerSwing}
        style={{ transformOrigin: 'top center', transformStyle: 'preserve-3d' }}
        className="will-change-transform flex flex-col items-center"
      >
        {/* Minimalist Geometric Wire Hanger Frame */}
        <div
          aria-hidden="true"
          className="relative -mt-8 mb-0 flex flex-col items-center pointer-events-none"
        >
          <div className="w-[2px] h-5 bg-[#57534E]" />
          <div className="w-28 h-5 border-t-2 border-l-2 border-r-2 border-[#57534E]/80 rounded-t-[100%]" />
        </div>

        {/* Hanging Costume Garment Card */}
        <article className="group w-full bg-white border border-[#E5DFD5] hover:border-[#9F1239]/40 rounded-t-xl rounded-b-md overflow-hidden shadow-sm hover:shadow-xl transition-shadow">
          <Link
            href={`/costume/${item.id}`}
            className="block relative aspect-[4/3] w-full overflow-hidden bg-[#F2EFE9]"
          >
            {item.imageUrl && (
              <Image
                src={item.imageUrl}
                alt={item.name}
                fill
                sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw"
                referrerPolicy="no-referrer"
                className="object-cover object-[50%_18%] will-change-transform transition-transform duration-300 ease-[cubic-bezier(0.16,1,0.3,1)] group-hover:scale-[1.08]"
              />
            )}
          </Link>

          <div className="p-4">
            <div className="flex items-center justify-between gap-2 text-xs text-[#57534E]">
              <span className="truncate">
                {item.category} · {item.audience}
              </span>
              <span className="font-mono tabular-nums text-[11px] shrink-0">{item.sku}</span>
            </div>

            <Link href={`/costume/${item.id}`} className="block mt-1.5">
              <h2 className="font-serif text-[16px] font-semibold text-[#1C1917] group-hover:text-[#9F1239] transition-colors line-clamp-2 min-h-[2.6em]">
                {item.name}
              </h2>
            </Link>

            <div className="mt-3 flex flex-wrap gap-1.5">
              {item.sizes.slice(0, 3).map((sz) => {
                const active = selectedSize === sz;
                return (
                  <button
                    key={sz}
                    type="button"
                    onClick={() => setSelectedSize(sz)}
                    className={`px-2 py-1 text-[11px] font-medium rounded-sm border transition-colors cursor-pointer whitespace-nowrap ${
                      active
                        ? 'bg-[#1C1917] text-white border-[#1C1917]'
                        : 'bg-[#FAF8F5] text-[#57534E] border-[#E5DFD5] hover:border-[#1C1917]'
                    }`}
                  >
                    {sz}
                  </button>
                );
              })}
            </div>

            <div className="mt-4 pt-3.5 border-t border-[#F2EFE9] flex items-center justify-between gap-2">
              <div>
                <span className="font-mono tabular-nums text-base font-bold text-[#1C1917]">
                  {formatINR(item.dailyRate)}
                </span>
                <span className="text-xs text-[#57534E]"> / day</span>
              </div>

              <button
                type="button"
                disabled={available === 0}
                onClick={() => addToBag(item.id, selectedSize, 1, true)}
                className="px-3.5 py-2 text-xs font-semibold text-white bg-[#9F1239] hover:bg-[#881337] disabled:bg-[#D6CEC2] rounded-sm inline-flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap"
              >
                <ShoppingBag className="w-3.5 h-3.5" />
                Add to Bag
              </button>
            </div>
          </div>
        </article>
      </motion.div>
    </div>
  );
}

export default function NewInClient() {
  const { inventory } = useRentalStore();
  const [audienceTab, setAudienceTab] = useState<'all' | 'Kids' | 'Adults'>('all');
  const [waveTick, setWaveTick] = useState(0);

  const newArrivals = useMemo(() => {
    const ordered = [...inventory].sort(
      (a, b) => Number(Boolean(b.featured)) - Number(Boolean(a.featured))
    );
    if (audienceTab === 'Kids') {
      return ordered.filter((i) => i.audience === 'Kids' || i.audience === 'Kids and Adults');
    }
    if (audienceTab === 'Adults') {
      return ordered.filter((i) => i.audience === 'Adults' || i.audience === 'Kids and Adults');
    }
    return ordered;
  }, [inventory, audienceTab]);

  return (
    <StorefrontShell>
      <section className="max-w-[1280px] mx-auto px-4 sm:px-8 py-10 md:py-14">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 pb-8 border-b border-[#E5DFD5]">
          <div className="max-w-xl">
            <p className="text-xs font-medium text-[#57534E] mb-2">
              Freshly Sanitized Wardrobe Rail · Hover or Tap Any Hanger
            </p>
            <h1 className="font-serif text-[clamp(2rem,3.6vw,3rem)] font-semibold text-[#1C1917] leading-tight tracking-tight">
              New In on the Hanging Rack
            </h1>
            <p className="mt-2.5 text-sm text-[#57534E] leading-relaxed">
              Every newly tailored and steam-pressed costume hangs ready for trial. Brush across any
              garment or sway the full rail to inspect the collection.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <div className="inline-flex items-center p-1 bg-white border border-[#E5DFD5] rounded-md">
              {(
                [
                  { id: 'all', label: 'All New In' },
                  { id: 'Kids', label: 'Kids Sets' },
                  { id: 'Adults', label: 'Adults Sets' },
                ] as const
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setAudienceTab(tab.id)}
                  className={`px-3 py-1.5 text-xs font-semibold rounded-sm transition-colors cursor-pointer whitespace-nowrap ${
                    audienceTab === tab.id
                      ? 'bg-[#1C1917] text-white'
                      : 'text-[#57534E] hover:text-[#1C1917]'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            <button
              type="button"
              onClick={() => setWaveTick((t) => t + 1)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-[#1C1917] bg-white border border-[#E5DFD5] hover:border-[#1C1917] rounded-md transition-colors cursor-pointer whitespace-nowrap"
            >
              <Wind className="w-3.5 h-3.5 text-[#9F1239]" />
              Sway Rail
            </button>
          </div>
        </div>

        {/* Wardrobe Rail Bar + Hanging Garments Grid */}
        <div className="relative mt-10">
          {/* Continuous Metallic Rail Line */}
          <div
            aria-hidden="true"
            className="hidden sm:block absolute top-[5px] inset-x-0 h-[3px] bg-gradient-to-r from-[#57534E]/40 via-[#1C1917] to-[#57534E]/40 rounded-full"
          />

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-x-7 gap-y-12">
            {newArrivals.map((item, idx) => (
              <SwingingHangerCard key={item.id} item={item} index={idx} waveTick={waveTick} />
            ))}
          </div>
        </div>

        <div className="mt-14 pt-8 border-t border-[#E5DFD5] flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <p className="text-sm text-[#57534E]">
            Planning a complete school play or dance troupe with matched sets?
          </p>
          <Link
            href="/looks"
            className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold text-white bg-[#1C1917] hover:bg-[#292524] rounded-md transition-colors whitespace-nowrap"
          >
            View Coordinated Stage Looks
            <ArrowRight className="w-4 h-4" />
          </Link>
        </div>
      </section>
    </StorefrontShell>
  );
}
