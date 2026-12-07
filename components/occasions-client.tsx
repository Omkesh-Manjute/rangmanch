'use client';

import React, { useMemo, useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { motion } from 'motion/react';
import { ArrowRight, Calendar, Check, ShoppingBag } from 'lucide-react';
import { OCCASION_COLLECTIONS } from '@/lib/occasions';
import type { OccasionTag } from '@/lib/types';
import { useRentalStore } from './rental-provider';
import { StorefrontShell } from './storefront-shell';
import { CostumeMedia } from './ui-controls';
import { Tilt3DCard } from './scoop-motion';
import { formatINR } from '@/lib/whatsapp';

const RENTAL_WINDOWS = [
  { days: 2, label: '2 Days', discountPct: 0, note: 'Quick Event' },
  { days: 3, label: '3 Days', discountPct: 0, note: 'Standard Wedding' },
  { days: 5, label: '5 Days', discountPct: 10, note: '10% Multi-Day Off' },
  { days: 7, label: '7 Days', discountPct: 15, note: 'Marriage Vacation' },
];

export default function OccasionsClient() {
  const searchParams = useSearchParams();
  const initialSlug = searchParams.get('occasion');
  const initialOccasion =
    OCCASION_COLLECTIONS.find((o) => o.slug === initialSlug)?.id ?? 'Marriage and Reception';

  const { inventory, getAvailableStock, addToBag } = useRentalStore();
  const [selectedOccasion, setSelectedOccasion] = useState<OccasionTag>(initialOccasion);
  const [rentalWindowDays, setRentalWindowDays] = useState<number>(
    OCCASION_COLLECTIONS.find((o) => o.id === initialOccasion)?.recommendedDays ?? 3
  );
  const [sizePicks, setSizePicks] = useState<Record<string, string>>({});

  const activeCollection = useMemo(
    () =>
      OCCASION_COLLECTIONS.find((o) => o.id === selectedOccasion) ?? OCCASION_COLLECTIONS[0],
    [selectedOccasion]
  );

  const activeWindow =
    RENTAL_WINDOWS.find((w) => w.days === rentalWindowDays) ?? RENTAL_WINDOWS[1];

  const matchingOutfits = useMemo(
    () => inventory.filter((item) => item.occasions?.includes(selectedOccasion)),
    [inventory, selectedOccasion]
  );

  const calcWindowRate = (dailyRate: number) => {
    const gross = dailyRate * activeWindow.days;
    return Math.round(gross * (1 - activeWindow.discountPct / 100));
  };

  return (
    <StorefrontShell>
      {/* Editorial Occasion Header Banner */}
      <section className="max-w-[1280px] mx-auto px-4 sm:px-8 pt-8 pb-6 md:pt-12 md:pb-8">
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 pb-8 border-b border-[#E5DFD5]">
          <div className="max-w-2xl">
            <p className="text-xs font-medium text-[#57534E] mb-2">
              Rent by Occasion · Flexible 2, 3, 5 and 7-Day Packages
            </p>
            <h1 className="font-serif text-[clamp(2rem,3.8vw,3.1rem)] font-semibold text-[#1C1917] leading-tight tracking-tight">
              Dress for Every Celebration Without Buying Once
            </h1>
            <p className="mt-2.5 text-sm text-[#57534E] leading-relaxed">
              Choose your occasion—from grand weddings, destination marriage vacations, and Haldi
              mornings to festive parties and kids annual-day plays. Custom fitting and dry-cleaning
              are included in every rental.
            </p>
          </div>

          {/* Flexible Rental Duration Selector (Rent An Attire Inspired) */}
          <div className="bg-white border border-[#E5DFD5] rounded-lg p-3 shrink-0">
            <div className="flex items-center gap-1.5 text-[11px] font-medium text-[#57534E] mb-2">
              <Calendar className="w-3.5 h-3.5 text-[#9F1239]" />
              <span>Preview Rental Window</span>
            </div>
            <div className="grid grid-cols-4 gap-1.5">
              {RENTAL_WINDOWS.map((win) => {
                const active = win.days === rentalWindowDays;
                return (
                  <button
                    key={win.days}
                    type="button"
                    onClick={() => setRentalWindowDays(win.days)}
                    className={`px-2.5 py-1.5 text-xs font-semibold rounded-sm transition-colors cursor-pointer whitespace-nowrap ${
                      active
                        ? 'bg-[#1C1917] text-white'
                        : 'bg-[#FAF8F5] text-[#57534E] hover:text-[#1C1917]'
                    }`}
                  >
                    {win.label}
                  </button>
                );
              })}
            </div>
            <p className="text-[11px] text-[#9F1239] font-medium mt-2">{activeWindow.note}</p>
          </div>
        </div>

        {/* Visual Occasion Selector Rail */}
        <div className="mt-6 overflow-x-auto pb-2">
          <div className="flex items-stretch gap-3 min-w-max">
            {OCCASION_COLLECTIONS.map((occ) => {
              const isSelected = occ.id === selectedOccasion;
              const count = inventory.filter((i) => i.occasions?.includes(occ.id)).length;
              return (
                <button
                  key={occ.id}
                  type="button"
                  onClick={() => {
                    setSelectedOccasion(occ.id);
                    setRentalWindowDays(occ.recommendedDays);
                  }}
                  className={`group flex items-center gap-3 p-2 pr-4 rounded-lg border text-left transition-all cursor-pointer shrink-0 ${
                    isSelected
                      ? 'bg-[#1C1917] text-white border-[#1C1917] shadow-md'
                      : 'bg-white text-[#1C1917] border-[#E5DFD5] hover:border-[#9F1239]/50'
                  }`}
                >
                  <div className="relative w-12 h-14 rounded-t-full rounded-b-sm overflow-hidden bg-[#F2EFE9] shrink-0">
                    <Image
                      src={occ.imageUrl}
                      alt={occ.shortLabel}
                      fill
                      sizes="48px"
                      referrerPolicy="no-referrer"
                      className="object-cover object-[50%_18%]"
                    />
                  </div>
                  <div>
                    <span className="block text-xs font-semibold whitespace-nowrap">
                      {occ.shortLabel}
                    </span>
                    <span
                      className={`block text-[11px] font-mono tabular-nums mt-0.5 ${
                        isSelected ? 'text-[#E7E5E4]' : 'text-[#57534E]'
                      }`}
                    >
                      {count} outfits
                    </span>
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      </section>

      {/* Active Occasion Spotlight + Matching Real-Model Outfits Grid */}
      <section className="max-w-[1280px] mx-auto px-4 sm:px-8 pb-16">
        <div className="bg-[#F2EFE9] border border-[#E5DFD5] rounded-xl p-5 sm:p-7 mb-8 flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <p className="text-xs font-semibold text-[#9F1239]">
              Selected Occasion · {matchingOutfits.length} Curated Outfits
            </p>
            <h2 className="font-serif text-2xl sm:text-3xl font-semibold text-[#1C1917] mt-1">
              {activeCollection.title}
            </h2>
            <p className="text-sm text-[#57534E] mt-1 max-w-2xl">{activeCollection.subtitle}</p>
          </div>
          <div className="flex flex-wrap items-center gap-4 text-xs text-[#57534E] shrink-0">
            <span className="inline-flex items-center gap-1.5">
              <Check className="w-3.5 h-3.5 text-[#15803D]" />
              Custom Alteration Included
            </span>
            <span className="inline-flex items-center gap-1.5">
              <Check className="w-3.5 h-3.5 text-[#15803D]" />
              Steam-Sanitized Pack
            </span>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {matchingOutfits.map((item, idx) => {
            const available = getAvailableStock(item.id);
            const chosenSize = sizePicks[item.id] ?? item.sizes[0] ?? 'Standard';
            const windowTotal = calcWindowRate(item.dailyRate);

            return (
              <Tilt3DCard key={item.id} maxTilt={5}>
                <motion.article
                  initial={{ opacity: 0, y: 12 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.24, delay: Math.min(idx * 0.04, 0.2) }}
                  className="group h-full bg-white border border-[#E5DFD5] rounded-md overflow-hidden flex flex-col hover:shadow-xl hover:border-[#9F1239]/35 transition-all"
                >
                  <Link
                    href={`/costume/${item.id}`}
                    className="block relative aspect-[4/3] bg-[#F2EFE9] overflow-hidden"
                  >
                    <CostumeMedia item={item} />
                  </Link>

                  <div className="p-5 flex-1 flex flex-col justify-between">
                    <div>
                      <div className="flex items-center justify-between gap-2 text-xs text-[#57534E]">
                        <span className="truncate">
                          {item.category} · {item.audience}
                        </span>
                        <span className="font-mono tabular-nums text-[11px] shrink-0">
                          {item.sku}
                        </span>
                      </div>

                      <Link href={`/costume/${item.id}`}>
                        <h3 className="mt-1.5 font-serif text-[17px] font-semibold text-[#1C1917] group-hover:text-[#9F1239] transition-colors line-clamp-2 min-h-[2.6em]">
                          {item.name}
                        </h3>
                      </Link>

                      <p className="mt-1.5 text-xs text-[#57534E] line-clamp-2 leading-relaxed">
                        {item.includes}
                      </p>

                      <div className="mt-3.5 flex flex-wrap gap-1.5">
                        {item.sizes.slice(0, 4).map((sz) => {
                          const picked = chosenSize === sz;
                          return (
                            <button
                              key={sz}
                              type="button"
                              onClick={() => setSizePicks((prev) => ({ ...prev, [item.id]: sz }))}
                              className={`px-2 py-1 text-[11px] font-medium rounded-sm border transition-colors cursor-pointer whitespace-nowrap ${
                                picked
                                  ? 'bg-[#1C1917] text-white border-[#1C1917]'
                                  : 'bg-[#FAF8F5] text-[#57534E] border-[#E5DFD5] hover:border-[#1C1917]'
                              }`}
                            >
                              {sz}
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    <div className="mt-5 pt-3.5 border-t border-[#F2EFE9] flex items-end justify-between gap-2">
                      <div>
                        <div className="flex items-baseline gap-1.5">
                          <span className="font-mono tabular-nums text-lg font-bold text-[#1C1917]">
                            {formatINR(windowTotal)}
                          </span>
                          <span className="text-xs text-[#57534E]">/ {activeWindow.days} days</span>
                        </div>
                        <p className="text-[11px] text-[#57534E] font-mono tabular-nums mt-0.5">
                          {formatINR(item.dailyRate)}/day · {available} ready
                        </p>
                      </div>

                      <button
                        type="button"
                        disabled={available === 0}
                        onClick={() => addToBag(item.id, chosenSize, 1, true)}
                        className="px-3.5 py-2 text-xs font-semibold text-white bg-[#9F1239] hover:bg-[#881337] disabled:bg-[#D6CEC2] rounded-sm inline-flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap"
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

        {/* How Renting Works Strip (Rent An Attire Style) */}
        <div className="mt-14 pt-10 border-t border-[#E5DFD5] grid grid-cols-1 md:grid-cols-4 gap-5">
          {[
            {
              step: '01.',
              title: 'Choose Your Occasion',
              desc: 'Pick Marriage, Haldi, Wedding Guest, Festive Party, or Kids Stage attire sized to fit.',
            },
            {
              step: '02.',
              title: 'Select 2 to 7-Day Window',
              desc: 'Book local Pune events or 5 to 7-day destination marriage vacation packages.',
            },
            {
              step: '03.',
              title: 'Custom Fit and Steam Press',
              desc: 'Every lehenga, sherwani, saree, and kids set is dry-cleaned and fitted before delivery.',
            },
            {
              step: '04.',
              title: 'Celebrate and Easy Return',
              desc: 'Track deposit, balance, and pickup reminders seamlessly over WhatsApp.',
            },
          ].map((item) => (
            <div key={item.step} className="bg-white border border-[#E5DFD5] rounded-md p-5">
              <span className="font-mono tabular-nums text-xs font-semibold text-[#9F1239]">
                {item.step}
              </span>
              <h3 className="font-serif text-base font-semibold text-[#1C1917] mt-1.5">
                {item.title}
              </h3>
              <p className="text-xs text-[#57534E] mt-1.5 leading-relaxed">{item.desc}</p>
            </div>
          ))}
        </div>

        <div className="mt-10 text-center">
          <Link
            href="/looks"
            className="inline-flex items-center gap-2 text-sm font-semibold text-[#9F1239] hover:underline"
          >
            Explore Coordinated Couple and Cast Looks
            <ArrowRight className="w-4 h-4" />
          </Link>
        </div>
      </section>
    </StorefrontShell>
  );
}
