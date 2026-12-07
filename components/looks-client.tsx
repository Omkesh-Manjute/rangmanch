'use client';

import React, { useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { motion } from 'motion/react';
import { ArrowRight, ShoppingBag } from 'lucide-react';
import { useRentalStore } from './rental-provider';
import { StorefrontShell } from './storefront-shell';
import { Tilt3DCard } from './scoop-motion';
import type { InventoryItem } from '@/lib/types';
import { formatINR } from '@/lib/whatsapp';

interface StageLookBundle {
  id: string;
  eyebrow: string;
  title: string;
  description: string;
  costumeIds: string[];
}

const STAGE_LOOKS: StageLookBundle[] = [
  {
    id: 'royal-wedding-couple',
    eyebrow: '01. Marriage and Reception Couple',
    title: 'Royal Crimson Bridal and Maharaja Sherwani Duo',
    description:
      'Matched deep-crimson zardozi bridal lehenga paired with charcoal velvet Maharaja sherwani and royal pagdi for wedding entries and grand receptions.',
    costumeIds: ['inv-16', 'inv-2'],
  },
  {
    id: 'haldi-sangeet-squad',
    eyebrow: '02. Haldi, Mehendi and Wedding Guest Squad',
    title: 'Wedding Celebration and Sangeet Trio',
    description:
      'Marigold mirror-work Haldi sharara, tailored emerald Bandhgala Jodhpuri, and wide-flare Rajasthani mirror lehenga for full wedding weekend celebrations.',
    costumeIds: ['inv-17', 'inv-18', 'inv-4'],
  },
  {
    id: 'kids-mythological-cast',
    eyebrow: '03. School Annual Day and Mythological Play',
    title: 'Bal Hanuman, Bal Krishna and Radha Kids Cast',
    description:
      'Authentic kids mythological ensembles with golden Gada prop, peacock-feather mukut, bansuri flute, and soft cotton inner lining for school stages.',
    costumeIds: ['inv-9', 'inv-10', 'inv-11'],
  },
  {
    id: 'heritage-classical-gala',
    eyebrow: '04. Cultural Day and Classical Performance',
    title: 'Shivaji Maharaj, Paithani Saree and Bharatanatyam Gala',
    description:
      'Pearl Jiretop Maratha royal set, pre-stitched Nauvari Paithani silk saree, and Kanchipuram temple silk Bharatanatyam ensemble.',
    costumeIds: ['inv-12', 'inv-3', 'inv-1'],
  },
];

export default function LooksClient() {
  const { inventory, addManyToBag } = useRentalStore();
  const [sizeOverrides, setSizeOverrides] = useState<Record<string, string>>({});

  return (
    <StorefrontShell>
      <section className="max-w-[1280px] mx-auto px-4 sm:px-8 py-10 md:py-14">
        <div className="max-w-2xl pb-8 border-b border-[#E5DFD5]">
          <p className="text-xs font-medium text-[#57534E] mb-2">
            Head-to-Toe Coordinated Ensembles · 1-Click Cast Booking
          </p>
          <h1 className="font-serif text-[clamp(2rem,3.6vw,3rem)] font-semibold text-[#1C1917] leading-tight tracking-tight">
            Curated Stage and School Looks
          </h1>
          <p className="mt-2.5 text-sm text-[#57534E] leading-relaxed">
            Every look combines matched color palettes, era-accurate props, and pre-sanitized sizes
            so teachers, parents, and theatre directors can book an entire cast in one click.
          </p>
        </div>

        <div className="mt-10 space-y-12">
          {STAGE_LOOKS.map((look, lookIdx) => {
            const costumes = look.costumeIds
              .map((id) => inventory.find((i) => i.id === id))
              .filter((x): x is InventoryItem => Boolean(x));

            if (costumes.length === 0) return null;

            const combinedDaily = costumes.reduce((sum, c) => sum + c.dailyRate, 0);

            return (
              <motion.section
                key={look.id}
                initial={{ opacity: 0, y: 14 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.15 }}
                transition={{ duration: 0.35, ease: [0.16, 1, 0.3, 1] }}
                className="bg-white border border-[#E5DFD5] rounded-xl p-5 sm:p-8"
              >
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
                  {/* Overlapping 3D Arch Gallery */}
                  <div
                    className={`lg:col-span-7 grid gap-4 ${
                      costumes.length === 2 ? 'grid-cols-2' : 'grid-cols-1 sm:grid-cols-3'
                    } ${lookIdx % 2 === 1 ? 'lg:order-2' : ''}`}
                  >
                    {costumes.map((costume) => (
                      <Tilt3DCard key={costume.id} maxTilt={7}>
                        <Link
                          href={`/costume/${costume.id}`}
                          className="group block rounded-t-[999px] rounded-b-lg overflow-hidden border border-[#E5DFD5] bg-[#F2EFE9] shadow-sm hover:shadow-lg transition-all"
                        >
                          <div className="relative aspect-[3/4] w-full overflow-hidden">
                            {costume.imageUrl && (
                              <Image
                                src={costume.imageUrl}
                                alt={costume.name}
                                fill
                                sizes="(max-width: 640px) 100vw, 25vw"
                                referrerPolicy="no-referrer"
                                className="object-cover object-[50%_18%] transition-transform duration-300 ease-[cubic-bezier(0.16,1,0.3,1)] group-hover:scale-[1.08]"
                              />
                            )}
                            <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-[#1C1917]/88 via-[#1C1917]/35 to-transparent p-3 pt-10">
                              <p className="text-[11px] font-mono tabular-nums text-[#E7E5E4]">
                                {formatINR(costume.dailyRate)} / day
                              </p>
                              <p className="font-serif text-sm font-semibold text-white line-clamp-1">
                                {costume.name}
                              </p>
                            </div>
                          </div>
                        </Link>
                      </Tilt3DCard>
                    ))}
                  </div>

                  {/* Look Breakdown + Per-Costume Size Selector + Add All */}
                  <div className={`lg:col-span-5 ${lookIdx % 2 === 1 ? 'lg:order-1' : ''}`}>
                    <p className="text-xs font-semibold text-[#9F1239]">{look.eyebrow}</p>
                    <h2 className="font-serif text-2xl sm:text-3xl font-semibold text-[#1C1917] mt-1 leading-snug">
                      {look.title}
                    </h2>
                    <p className="mt-2.5 text-sm text-[#57534E] leading-relaxed">
                      {look.description}
                    </p>

                    <div className="mt-5 pt-4 border-t border-[#E5DFD5] space-y-3">
                      {costumes.map((costume) => {
                        const fieldKey = `${look.id}::${costume.id}`;
                        const currentSize = sizeOverrides[fieldKey] ?? costume.sizes[0] ?? 'Standard';
                        return (
                          <div
                            key={costume.id}
                            className="flex items-center justify-between gap-3 text-xs"
                          >
                            <div className="min-w-0">
                              <Link
                                href={`/costume/${costume.id}`}
                                className="font-semibold text-[#1C1917] hover:text-[#9F1239] truncate block"
                              >
                                {costume.name}
                              </Link>
                              <span className="font-mono tabular-nums text-[#57534E]">
                                {formatINR(costume.dailyRate)} / day
                              </span>
                            </div>
                            <select
                              aria-label={`Select size for ${costume.name}`}
                              value={currentSize}
                              onChange={(e) =>
                                setSizeOverrides((prev) => ({
                                  ...prev,
                                  [fieldKey]: e.target.value,
                                }))
                              }
                              className="px-2.5 py-1.5 text-xs bg-[#FAF8F5] border border-[#E5DFD5] rounded-sm text-[#1C1917] shrink-0"
                            >
                              {costume.sizes.map((sz) => (
                                <option key={sz} value={sz}>
                                  {sz}
                                </option>
                              ))}
                            </select>
                          </div>
                        );
                      })}
                    </div>

                    <div className="mt-6 pt-4 border-t border-[#E5DFD5] flex items-center justify-between gap-4">
                      <div>
                        <span className="block text-[11px] text-[#57534E]">Full Cast Daily Rate</span>
                        <span className="font-mono tabular-nums text-xl font-bold text-[#1C1917]">
                          {formatINR(combinedDaily)}
                        </span>
                      </div>
                      <button
                        type="button"
                        onClick={() =>
                          addManyToBag(
                            costumes.map((c) => ({
                              costumeId: c.id,
                              size: sizeOverrides[`${look.id}::${c.id}`] ?? c.sizes[0] ?? 'Standard',
                              quantity: 1,
                            })),
                            look.title
                          )
                        }
                        className="px-4 py-2.5 text-xs sm:text-sm font-semibold text-white bg-[#9F1239] hover:bg-[#881337] rounded-md inline-flex items-center gap-2 transition-colors cursor-pointer whitespace-nowrap"
                      >
                        <ShoppingBag className="w-4 h-4" />
                        Add Full Cast
                      </button>
                    </div>
                  </div>
                </div>
              </motion.section>
            );
          })}
        </div>

        <div className="mt-12 text-center">
          <Link
            href="/search"
            className="inline-flex items-center gap-2 text-sm font-semibold text-[#9F1239] hover:underline"
          >
            Search All 15 Individual Costumes
            <ArrowRight className="w-4 h-4" />
          </Link>
        </div>
      </section>
    </StorefrontShell>
  );
}
