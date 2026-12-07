'use client';

import React, { useMemo, useRef, useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import {
  AnimatePresence,
  motion,
  useInView,
  useMotionValue,
  useScroll,
  useSpring,
  useTransform,
} from 'motion/react';
import {
  ArrowRight,
  ChevronLeft,
  ChevronRight,
  MessageSquare,
  ShoppingBag,
  Shuffle,
} from 'lucide-react';
import type { InventoryItem } from '@/lib/types';
import { OCCASION_COLLECTIONS } from '@/lib/occasions';
import { useRentalStore } from './rental-provider';
import { buildWhatsAppUrl, formatINR } from '@/lib/whatsapp';

/* ============================================================================
 * 1. TILT 3D CARD (Compositor-only 3D Perspective Pointer Tilt)
 * ============================================================================ */
export function Tilt3DCard({
  children,
  className = '',
  maxTilt = 7,
}: {
  children: React.ReactNode;
  className?: string;
  maxTilt?: number;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const mouseX = useMotionValue(0);
  const mouseY = useMotionValue(0);

  const smoothX = useSpring(mouseX, { stiffness: 260, damping: 24, mass: 0.5 });
  const smoothY = useSpring(mouseY, { stiffness: 260, damping: 24, mass: 0.5 });

  const rotateX = useTransform(smoothY, [-0.5, 0.5], [maxTilt, -maxTilt]);
  const rotateY = useTransform(smoothX, [-0.5, 0.5], [-maxTilt, maxTilt]);

  const handleMove = (e: React.MouseEvent<HTMLDivElement>) => {
    const el = ref.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const px = (e.clientX - rect.left) / rect.width - 0.5;
    const py = (e.clientY - rect.top) / rect.height - 0.5;
    mouseX.set(px);
    mouseY.set(py);
  };

  const handleLeave = () => {
    mouseX.set(0);
    mouseY.set(0);
  };

  return (
    <div style={{ perspective: 1000 }} className="h-full">
      <motion.div
        ref={ref}
        onMouseMove={handleMove}
        onMouseLeave={handleLeave}
        style={{
          rotateX,
          rotateY,
          transformStyle: 'preserve-3d',
        }}
        className={`h-full will-change-transform ${className}`}
      >
        {children}
      </motion.div>
    </div>
  );
}

/* ============================================================================
 * 2. CONTINUOUS FLUID 3D KINETIC ARCH RUNWAY HERO (Zero Manual Spin Button!)
 * ============================================================================ */
export function KineticArchHero({ inventory }: { inventory: InventoryItem[] }) {
  const sectionRef = useRef<HTMLElement>(null);
  const [paused, setPaused] = useState(false);

  const { scrollYProgress } = useScroll({
    target: sectionRef,
    offset: ['start start', 'end start'],
  });
  const runwayY = useTransform(scrollYProgress, [0, 1], [0, -28]);
  const runwayTilt = useTransform(scrollYProgress, [0, 1], [0, 4]);

  const runwayItems = useMemo(() => {
    const preferredIds = [
      'inv-16',
      'inv-9',
      'inv-17',
      'inv-18',
      'inv-10',
      'inv-2',
      'inv-3',
      'inv-11',
      'inv-4',
      'inv-12',
      'inv-1',
      'inv-6',
    ];
    const picked = preferredIds
      .map((id) => inventory.find((i) => i.id === id))
      .filter((x): x is InventoryItem => Boolean(x));
    return picked.length > 0 ? picked : inventory;
  }, [inventory]);

  const seamlessTrack = useMemo(() => [...runwayItems, ...runwayItems], [runwayItems]);

  return (
    <section
      ref={sectionRef}
      className="relative overflow-hidden pt-7 pb-10 md:pt-12 md:pb-16 border-b border-[#E5DFD5]"
    >
      {/* Editorial Hero Header */}
      <div className="max-w-[1280px] mx-auto px-4 sm:px-8 flex flex-col lg:flex-row lg:items-end justify-between gap-6 mb-8 md:mb-11">
        <motion.div
          initial={{ opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
          className="max-w-2xl"
        >
          <p className="text-xs font-medium text-[#57534E] mb-2.5">
            Wedding, Festive Party and School Stage Rentals · Pune and Mumbai
          </p>
          <h1 className="font-serif text-[clamp(2rem,4.2vw,3.55rem)] font-semibold leading-[1.08] tracking-tight text-[#1C1917] text-balance">
            Designer wedding wear and stage costumes, rented effortlessly.
          </h1>
          <p className="mt-3.5 text-[15px] leading-relaxed text-[#57534E] max-w-xl">
            From crimson bridal lehengas, Haldi shararas, and emerald Bandhgalas to kids Bal
            Hanuman, Krishna, and Shivaji Maharaj sets—every outfit is steam-sanitized and ready for
            instant pickup or delivery.
          </p>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.45, delay: 0.08, ease: [0.16, 1, 0.3, 1] }}
          className="flex flex-wrap items-center gap-3 shrink-0"
        >
          <Link
            href="/occasions"
            className="inline-flex items-center gap-2 px-5 py-3 text-sm font-semibold text-white bg-[#9F1239] hover:bg-[#881337] rounded-md transition-colors whitespace-nowrap"
          >
            Rent by Occasion
            <ArrowRight className="w-4 h-4" />
          </Link>
          <Link
            href="/new-in"
            className="inline-flex items-center gap-2 px-4 py-3 text-sm font-semibold text-[#1C1917] bg-white border border-[#E5DFD5] hover:border-[#1C1917] rounded-md transition-colors whitespace-nowrap"
          >
            Swinging Hangers
          </Link>
        </motion.div>
      </div>

      {/* Continuous Smooth Auto-Gliding 3D Arch Runway (No Click Needed!) */}
      <motion.div
        style={{ y: runwayY, rotateX: runwayTilt, perspective: 1100 }}
        onMouseEnter={() => setPaused(true)}
        onMouseLeave={() => setPaused(false)}
        className="relative w-full overflow-hidden py-2"
      >
        {/* Subtle Edge Fade Masks */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-y-0 left-0 w-10 sm:w-20 bg-gradient-to-r from-[#FAF8F5] to-transparent z-10"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-y-0 right-0 w-10 sm:w-20 bg-gradient-to-l from-[#FAF8F5] to-transparent z-10"
        />

        <div
          className="flex w-max gap-4 sm:gap-6 will-change-transform animate-rangmanch-runway"
          style={{
            animationPlayState: paused ? 'paused' : 'running',
          }}
        >
          {seamlessTrack.map((item, idx) => (
            <div
              key={`${item.id}-${idx}`}
              className={`w-[195px] sm:w-[238px] lg:w-[260px] shrink-0 transition-transform duration-300 ${
                idx % 2 === 1 ? 'mt-5 sm:mt-7' : 'mt-0'
              }`}
            >
              <Tilt3DCard maxTilt={8}>
                <Link
                  href={`/costume/${item.id}`}
                  className="group block rounded-t-[999px] rounded-b-xl overflow-hidden border border-[#E5DFD5] bg-[#F2EFE9] shadow-sm hover:shadow-xl hover:border-[#9F1239]/45 transition-all duration-300"
                >
                  <div className="relative aspect-[3/4] w-full overflow-hidden">
                    {item.imageUrl && (
                      <Image
                        src={item.imageUrl}
                        alt={item.name}
                        fill
                        priority={idx < 4}
                        sizes="(max-width: 640px) 200px, 260px"
                        referrerPolicy="no-referrer"
                        className="object-cover object-[50%_18%] will-change-transform transition-transform duration-500 ease-[cubic-bezier(0.16,1,0.3,1)] group-hover:scale-[1.09]"
                      />
                    )}
                    <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-[#1C1917]/90 via-[#1C1917]/40 to-transparent pt-12 pb-3.5 px-3.5">
                      <p className="text-[11px] text-[#E7E5E4] truncate">
                        {item.category} · {formatINR(item.dailyRate)}/day
                      </p>
                      <p className="font-serif text-[14px] sm:text-[15px] font-semibold text-white leading-snug line-clamp-1 mt-0.5">
                        {item.name}
                      </p>
                    </div>
                  </div>
                </Link>
              </Tilt3DCard>
            </div>
          ))}
        </div>
      </motion.div>
    </section>
  );
}

/* ============================================================================
 * 3. RENT AN ATTIRE STYLE — RENT BY OCCASION SHOWCASE (Home Section)
 * ============================================================================ */
export function RentByOccasionShowcase({ inventory }: { inventory: InventoryItem[] }) {
  return (
    <section className="max-w-[1280px] mx-auto px-4 sm:px-8 py-12 lg:py-16">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-8">
        <div>
          <p className="text-xs font-medium text-[#57534E] mb-1.5">
            Curated by Event · Marriage, Wedding Guest, Haldi, Festive and Stage
          </p>
          <h2 className="font-serif text-2xl sm:text-3xl font-semibold text-[#1C1917] tracking-tight">
            Rent by Occasion
          </h2>
        </div>
        <Link
          href="/occasions"
          className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#9F1239] hover:underline whitespace-nowrap"
        >
          View All Occasion Packs
          <ArrowRight className="w-4 h-4" />
        </Link>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3.5 sm:gap-5">
        {OCCASION_COLLECTIONS.map((occ, idx) => {
          const matching = inventory.filter((item) => item.occasions?.includes(occ.id));
          const minRate =
            matching.length > 0 ? Math.min(...matching.map((m) => m.dailyRate)) : 450;

          return (
            <Tilt3DCard
              key={occ.id}
              maxTilt={6}
              className={idx === 0 ? 'col-span-2 sm:col-span-2 lg:col-span-2' : ''}
            >
              <Link
                href={`/occasions?occasion=${occ.slug}`}
                className="group relative block h-full min-h-[220px] sm:min-h-[270px] rounded-xl overflow-hidden border border-[#E5DFD5] bg-[#1C1917] shadow-sm hover:shadow-xl hover:border-[#9F1239]/40 transition-all duration-300"
              >
                <Image
                  src={occ.imageUrl}
                  alt={occ.title}
                  fill
                  sizes={idx === 0 ? '(max-width: 1024px) 100vw, 50vw' : '(max-width: 640px) 50vw, 25vw'}
                  referrerPolicy="no-referrer"
                  className="object-cover object-[50%_18%] will-change-transform transition-transform duration-500 ease-[cubic-bezier(0.16,1,0.3,1)] group-hover:scale-[1.09]"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-[#1C1917]/92 via-[#1C1917]/38 to-transparent p-4 sm:p-5 flex flex-col justify-end">
                  <p className="text-[11px] font-mono tabular-nums text-[#F5EFE6]/90">
                    {matching.length} outfits · From {formatINR(minRate)}/day
                  </p>
                  <h3 className="font-serif text-[16px] sm:text-[20px] font-semibold text-white leading-snug mt-0.5">
                    {occ.shortLabel}
                  </h3>
                  <p className="hidden sm:block text-xs text-[#E7E5E4] mt-1 line-clamp-2 leading-relaxed">
                    {occ.subtitle}
                  </p>
                  <span className="mt-2.5 inline-flex items-center gap-1 text-[11px] font-semibold text-[#FDA4AF] group-hover:translate-x-1 transition-transform">
                    Explore {occ.recommendedDays}-Day Rentals
                    <ArrowRight className="w-3 h-3" />
                  </span>
                </div>
              </Link>
            </Tilt3DCard>
          );
        })}
      </div>
    </section>
  );
}

/* ============================================================================
 * 4. SPIN-THE-LOOK STAGE & WEDDING PAIR MIXER (Draggable Remix Section)
 * ============================================================================ */
export function SpinTheLookMixer({ inventory }: { inventory: InventoryItem[] }) {
  const { addManyToBag } = useRentalStore();
  const [audienceMode, setAudienceMode] = useState<'Adults' | 'Kids' | 'all'>('Adults');
  const [leadIdx, setLeadIdx] = useState(0);
  const [partnerIdx, setPartnerIdx] = useState(2);
  const [shuffleTick, setShuffleTick] = useState(0);

  const filteredPool = useMemo(() => {
    if (audienceMode === 'Kids') {
      return inventory.filter((i) => i.audience === 'Kids' || i.audience === 'Kids and Adults');
    }
    if (audienceMode === 'Adults') {
      return inventory.filter((i) => i.audience === 'Adults' || i.audience === 'Kids and Adults');
    }
    return inventory;
  }, [inventory, audienceMode]);

  const poolLen = Math.max(1, filteredPool.length);
  const leadItem = filteredPool[leadIdx % poolLen] ?? inventory[0];
  const partnerItem =
    filteredPool[(partnerIdx % poolLen === leadIdx % poolLen ? partnerIdx + 1 : partnerIdx) % poolLen] ??
    inventory[1] ??
    inventory[0];

  const stepLead = (delta: number) => {
    setLeadIdx((curr) => (curr + delta + poolLen) % poolLen);
  };

  const stepPartner = (delta: number) => {
    setPartnerIdx((curr) => (curr + delta + poolLen) % poolLen);
  };

  const handleShuffle = () => {
    setShuffleTick((t) => t + 1);
    const nextLead = Math.floor(Math.random() * poolLen);
    let nextPartner = Math.floor(Math.random() * poolLen);
    if (nextPartner === nextLead && poolLen > 1) {
      nextPartner = (nextLead + 1) % poolLen;
    }
    setLeadIdx(nextLead);
    setPartnerIdx(nextPartner);
  };

  const combinedRate = (leadItem?.dailyRate ?? 0) + (partnerItem?.dailyRate ?? 0);

  if (!leadItem || !partnerItem) return null;

  return (
    <section className="bg-[#F2EFE9] border-t border-b border-[#E5DFD5] py-12 lg:py-16">
      <div className="max-w-[1280px] mx-auto px-4 sm:px-8">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-5 mb-8">
          <div>
            <p className="text-xs font-medium text-[#57534E] mb-1.5">
              Interactive Couple and Stage Cast Mixer · Drag Left or Right
            </p>
            <h2 className="font-serif text-2xl sm:text-3xl font-semibold text-[#1C1917] tracking-tight">
              Mix and Match Your Wedding or Stage Pair
            </h2>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <div className="inline-flex items-center p-1 bg-white border border-[#E5DFD5] rounded-md">
              {(
                [
                  { id: 'Adults', label: 'Wedding and Adults' },
                  { id: 'Kids', label: 'Kids Stage Cast' },
                  { id: 'all', label: 'All Styles' },
                ] as const
              ).map((tab) => {
                const active = audienceMode === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => {
                      setAudienceMode(tab.id);
                      setLeadIdx(0);
                      setPartnerIdx(1);
                    }}
                    className={`px-3 py-1.5 text-xs font-semibold rounded-sm transition-colors cursor-pointer whitespace-nowrap ${
                      active ? 'bg-[#1C1917] text-white' : 'text-[#57534E] hover:text-[#1C1917]'
                    }`}
                  >
                    {tab.label}
                  </button>
                );
              })}
            </div>

            <button
              type="button"
              onClick={handleShuffle}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-[#1C1917] bg-white border border-[#E5DFD5] hover:border-[#1C1917] rounded-md transition-colors cursor-pointer whitespace-nowrap"
            >
              <Shuffle className="w-3.5 h-3.5 text-[#9F1239]" />
              Shuffle Pair
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
          <div className="lg:col-span-8 grid grid-cols-1 sm:grid-cols-2 gap-5">
            {[
              {
                roleLabel: '01. First Outfit (Drag or Tap Arrows)',
                item: leadItem,
                onPrev: () => stepLead(-1),
                onNext: () => stepLead(1),
                slotKey: `lead-${leadItem.id}-${shuffleTick}`,
              },
              {
                roleLabel: '02. Partner Outfit (Drag or Tap Arrows)',
                item: partnerItem,
                onPrev: () => stepPartner(-1),
                onNext: () => stepPartner(1),
                slotKey: `partner-${partnerItem.id}-${shuffleTick}`,
              },
            ].map((slot) => (
              <div
                key={slot.roleLabel}
                className="bg-white border border-[#E5DFD5] rounded-xl p-4 flex flex-col justify-between overflow-hidden"
              >
                <div className="flex items-center justify-between gap-2 mb-3">
                  <span className="text-xs font-medium text-[#57534E] truncate">
                    {slot.roleLabel}
                  </span>
                  <div className="flex items-center gap-1 shrink-0">
                    <button
                      type="button"
                      onClick={slot.onPrev}
                      aria-label="Previous outfit"
                      className="w-7 h-7 rounded-sm border border-[#E5DFD5] hover:border-[#1C1917] flex items-center justify-center text-[#1C1917] cursor-pointer transition-colors"
                    >
                      <ChevronLeft className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={slot.onNext}
                      aria-label="Next outfit"
                      className="w-7 h-7 rounded-sm border border-[#E5DFD5] hover:border-[#1C1917] flex items-center justify-center text-[#1C1917] cursor-pointer transition-colors"
                    >
                      <ChevronRight className="w-4 h-4" />
                    </button>
                  </div>
                </div>

                <div style={{ perspective: 900 }} className="relative overflow-hidden">
                  <AnimatePresence mode="popLayout" initial={false}>
                    <motion.div
                      key={slot.slotKey}
                      initial={{ opacity: 0, x: 40, rotateY: 14, scale: 0.96 }}
                      animate={{ opacity: 1, x: 0, rotateY: 0, scale: 1 }}
                      exit={{ opacity: 0, x: -40, rotateY: -14, scale: 0.96 }}
                      transition={{ duration: 0.34, ease: [0.16, 1, 0.3, 1] }}
                      drag="x"
                      dragConstraints={{ left: 0, right: 0 }}
                      dragElastic={0.22}
                      onDragEnd={(_, info) => {
                        if (info.offset.x < -45) slot.onNext();
                        else if (info.offset.x > 45) slot.onPrev();
                      }}
                      className="cursor-grab active:cursor-grabbing select-none"
                    >
                      <div className="relative aspect-[4/3] w-full rounded-t-[140px] rounded-b-lg overflow-hidden bg-[#F2EFE9] border border-[#E5DFD5]">
                        {slot.item.imageUrl && (
                          <Image
                            src={slot.item.imageUrl}
                            alt={slot.item.name}
                            fill
                            sizes="(max-width: 640px) 100vw, 33vw"
                            referrerPolicy="no-referrer"
                            className="object-cover object-[50%_18%] pointer-events-none"
                          />
                        )}
                      </div>
                      <div className="mt-3 flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <Link
                            href={`/costume/${slot.item.id}`}
                            className="font-serif text-[15px] font-semibold text-[#1C1917] hover:text-[#9F1239] transition-colors line-clamp-1"
                          >
                            {slot.item.name}
                          </Link>
                          <p className="text-xs text-[#57534E] mt-0.5 truncate">
                            {slot.item.category} · {slot.item.sizes[0]}
                          </p>
                        </div>
                        <span className="font-mono tabular-nums text-sm font-bold text-[#1C1917] shrink-0">
                          {formatINR(slot.item.dailyRate)}/d
                        </span>
                      </div>
                    </motion.div>
                  </AnimatePresence>
                </div>
              </div>
            ))}
          </div>

          <div className="lg:col-span-4 bg-white border border-[#E5DFD5] rounded-xl p-6 flex flex-col justify-between">
            <div>
              <p className="text-xs font-medium text-[#9F1239]">Coordinated Pair Summary</p>
              <h3 className="font-serif text-xl font-semibold text-[#1C1917] mt-1">
                Matched for Weddings or Stage
              </h3>
              <p className="text-xs text-[#57534E] mt-2 leading-relaxed">
                Drag either arch card to build your couple look or kids drama duo. Both outfits
                arrive custom-fitted and steam-pressed together.
              </p>

              <div className="mt-5 pt-4 border-t border-[#E5DFD5] space-y-3 text-sm">
                <div className="flex items-center justify-between gap-3">
                  <span className="text-[#57534E] truncate">{leadItem.name}</span>
                  <span className="font-mono tabular-nums font-semibold text-[#1C1917] shrink-0">
                    {formatINR(leadItem.dailyRate)}
                  </span>
                </div>
                <div className="flex items-center justify-between gap-3">
                  <span className="text-[#57534E] truncate">{partnerItem.name}</span>
                  <span className="font-mono tabular-nums font-semibold text-[#1C1917] shrink-0">
                    {formatINR(partnerItem.dailyRate)}
                  </span>
                </div>
                <div className="pt-3 border-t border-[#E5DFD5] flex items-baseline justify-between">
                  <span className="text-xs font-medium text-[#57534E]">Combined Daily Rent</span>
                  <span className="font-mono tabular-nums text-2xl font-bold text-[#1C1917]">
                    {formatINR(combinedRate)}
                  </span>
                </div>
              </div>
            </div>

            <div className="mt-6 space-y-2.5">
              <button
                type="button"
                onClick={() =>
                  addManyToBag(
                    [
                      { costumeId: leadItem.id, size: leadItem.sizes[0] ?? 'Standard', quantity: 1 },
                      {
                        costumeId: partnerItem.id,
                        size: partnerItem.sizes[0] ?? 'Standard',
                        quantity: 1,
                      },
                    ],
                    'Coordinated Pair'
                  )
                }
                className="w-full py-3 px-4 bg-[#9F1239] hover:bg-[#881337] text-white text-sm font-semibold rounded-md transition-colors inline-flex items-center justify-center gap-2 cursor-pointer"
              >
                <ShoppingBag className="w-4 h-4" />
                Add Both to Bag
              </button>
              <Link
                href="/occasions"
                className="w-full py-2.5 px-4 bg-[#FAF8F5] hover:bg-[#F2EFE9] border border-[#E5DFD5] text-[#1C1917] text-xs font-semibold rounded-md transition-colors inline-flex items-center justify-center gap-1.5"
              >
                Browse All Wedding and Festive Occasions
                <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

/* ============================================================================
 * 5. RECEIPT-STYLE CUSTOMER & SCHOOL REVIEWS
 * ============================================================================ */
const RECEIPT_REVIEWS = [
  {
    receiptNo: 'RCH-2404',
    date: '06 DEC 2026',
    organization: 'Baner Family Wedding, Pune',
    reviewer: 'Rajeshwari Patil · Bride Family',
    items: [
      { label: '1x Crimson Zardozi Bridal Lehenga', rate: '₹4,350' },
      { label: '2x Nauvari Paithani Saree (3 Days)', rate: '₹3,480' },
    ],
    quote:
      'Felt brand new out of a boutique showroom. Custom fitting took 15 minutes and doorstep pickup after the reception made wedding week completely stress free.',
    total: '₹7,830',
  },
  {
    receiptNo: 'RCH-2408',
    date: '05 DEC 2026',
    organization: 'Podar International School, Wakad',
    reviewer: 'Ananya Nair · Cultural Coordinator',
    items: [
      { label: '6x Bal Hanuman Ji Silk Set (Sz 26)', rate: '₹4,200' },
      { label: '6x Golden Gada and Mukut Props', rate: 'INCLUDED' },
    ],
    quote:
      'Every child fit comfortably in sizes 24 to 30 with soft cotton inner lining. Our Ramayana play looked straight out of a theatre production.',
    total: '₹4,200',
  },
  {
    receiptNo: 'RCH-2407',
    date: '06 DEC 2026',
    organization: 'Groomsmen Sangeet Group, Deccan',
    reviewer: 'Kunal Deshpande · Wedding Guest',
    items: [
      { label: '4x Emerald Royal Bandhgala (3 Days)', rate: '₹11,040' },
      { label: 'Free Local Delivery Pack', rate: 'FREE' },
    ],
    quote:
      'All four of us got coordinated emerald Bandhgalas for our brother sangeet and reception at a fraction of buying price, with transparent WhatsApp billing.',
    total: '₹11,040',
  },
];

export function ReceiptReviewsSection() {
  return (
    <section className="max-w-[1280px] mx-auto px-4 sm:px-8 py-14 lg:py-20">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-9">
        <div>
          <p className="text-xs font-medium text-[#57534E] mb-1.5">
            Verified Rental Counter Receipts
          </p>
          <h2 className="font-serif text-2xl sm:text-3xl font-semibold text-[#1C1917] tracking-tight">
            Trusted by Wedding Families and Schools
          </h2>
        </div>
        <p className="text-xs text-[#57534E]">
          600+ weddings, festive celebrations, and annual-day productions outfitted
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {RECEIPT_REVIEWS.map((rec, idx) => (
          <Tilt3DCard key={rec.receiptNo} maxTilt={6}>
            <div
              className="h-full bg-white border border-[#E5DFD5] rounded-sm p-5 sm:p-6 shadow-sm hover:shadow-lg transition-shadow flex flex-col justify-between relative"
              style={{
                transform: idx === 1 ? 'translateY(-4px)' : undefined,
              }}
            >
              <div>
                <div className="pb-3 border-b border-dashed border-[#D6CEC2] flex items-center justify-between text-[11px] font-mono tabular-nums text-[#57534E]">
                  <span>RECEIPT #{rec.receiptNo}</span>
                  <span>{rec.date}</span>
                </div>

                <div className="py-3 border-b border-dashed border-[#D6CEC2] space-y-1.5 text-xs font-mono">
                  {rec.items.map((line) => (
                    <div key={line.label} className="flex items-baseline justify-between gap-2">
                      <span className="text-[#1C1917] truncate">{line.label}</span>
                      <span className="tabular-nums text-[#57534E] shrink-0">{line.rate}</span>
                    </div>
                  ))}
                </div>

                <blockquote className="mt-4 text-sm text-[#1C1917] leading-relaxed">
                  &ldquo;{rec.quote}&rdquo;
                </blockquote>
              </div>

              <div className="mt-5 pt-3.5 border-t border-dashed border-[#D6CEC2] flex items-end justify-between gap-3">
                <div className="min-w-0">
                  <p className="text-xs font-semibold text-[#1C1917] truncate">
                    {rec.organization}
                  </p>
                  <p className="text-[11px] text-[#57534E] truncate mt-0.5">{rec.reviewer}</p>
                </div>
                <span className="font-mono tabular-nums text-sm font-bold text-[#9F1239] shrink-0">
                  {rec.total}
                </span>
              </div>
            </div>
          </Tilt3DCard>
        ))}
      </div>
    </section>
  );
}

/* ============================================================================
 * 6. PARTING STAGE CURTAIN FOOTER (Scroll-Triggered Fitting-Room Reveal)
 * ============================================================================ */
export function PartingCurtainFooter({
  onOpenSizeGuide,
}: {
  onOpenSizeGuide?: () => void;
}) {
  const { whatsAppConfig } = useRentalStore();
  const footerRef = useRef<HTMLElement>(null);
  const inView = useInView(footerRef, { amount: 0.25, once: false });
  const [manualToggle, setManualToggle] = useState<boolean | null>(null);

  const curtainsOpen = manualToggle !== null ? manualToggle : inView;

  const schoolDeskWhatsAppHref = buildWhatsAppUrl(
    whatsAppConfig.shopPhone,
    `Namaste ${whatsAppConfig.shopName}, we would like to inquire about wedding, festive, or stage costume rentals.`
  );

  return (
    <footer
      ref={footerRef}
      className="relative overflow-hidden bg-[#1C1917] text-[#FAF8F5] border-t border-[#292524]"
    >
      <motion.div
        aria-hidden="true"
        initial={false}
        animate={{ x: curtainsOpen ? '-92%' : '0%' }}
        transition={{ duration: 0.85, ease: [0.16, 1, 0.3, 1] }}
        className="pointer-events-none absolute inset-y-0 left-0 w-1/2 z-20 border-r border-[#C89D3C]/35"
        style={{
          backgroundImage:
            'repeating-linear-gradient(90deg, #881337 0px, #9F1239 22px, #6B0F2B 44px, #881337 64px)',
        }}
      />
      <motion.div
        aria-hidden="true"
        initial={false}
        animate={{ x: curtainsOpen ? '92%' : '0%' }}
        transition={{ duration: 0.85, ease: [0.16, 1, 0.3, 1] }}
        className="pointer-events-none absolute inset-y-0 right-0 w-1/2 z-20 border-l border-[#C89D3C]/35"
        style={{
          backgroundImage:
            'repeating-linear-gradient(90deg, #881337 0px, #6B0F2B 22px, #9F1239 44px, #881337 64px)',
        }}
      />

      <div className="relative z-10 max-w-[1280px] mx-auto px-6 sm:px-14 py-14 lg:py-16">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 pb-10 border-b border-white/10">
          <div className="lg:col-span-5">
            <p className="text-xs font-medium text-[#D6D3D1]">
              Tilak Road Atelier · Mon–Sun, 10:00 AM – 8:30 PM
            </p>
            <h2 className="font-serif text-2xl sm:text-3xl font-semibold text-white mt-2 text-balance">
              Rangmanch Costume House
            </h2>
            <p className="mt-3 text-sm text-[#D6D3D1] leading-relaxed max-w-md">
              Designer bridal lehengas, wedding guest attire, festive party ensembles, and kids
              stage costumes backed by live CRM stock tracking and WhatsApp confirmations.
            </p>

            <div className="mt-6 flex flex-wrap items-center gap-3">
              <a
                href={schoolDeskWhatsAppHref}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 px-4 py-2.5 text-xs font-semibold bg-[#9F1239] hover:bg-[#BE123C] text-white rounded-md transition-colors whitespace-nowrap"
              >
                <MessageSquare className="w-3.5 h-3.5" />
                WhatsApp Rental Desk
              </a>
              <button
                type="button"
                onClick={() => setManualToggle((prev) => (prev === null ? !inView : !prev))}
                className="inline-flex items-center gap-1.5 px-3.5 py-2.5 text-xs font-medium text-[#E7E5E4] border border-white/20 hover:border-white/50 rounded-md transition-colors cursor-pointer whitespace-nowrap"
              >
                {curtainsOpen ? 'Draw Curtains' : 'Part Curtains'}
              </button>
            </div>
          </div>

          <div className="lg:col-span-7 grid grid-cols-2 sm:grid-cols-3 gap-6 text-sm">
            <div>
              <p className="text-xs font-semibold text-[#A8A29E] mb-3">Storefront Pages</p>
              <ul className="space-y-2 text-[#E7E5E4]">
                <li>
                  <Link href="/" className="hover:text-white transition-colors">
                    Home Storefront
                  </Link>
                </li>
                <li>
                  <Link href="/occasions" className="hover:text-white transition-colors">
                    Rent by Occasion
                  </Link>
                </li>
                <li>
                  <Link href="/new-in" className="hover:text-white transition-colors">
                    New In Hangers
                  </Link>
                </li>
                <li>
                  <Link href="/looks" className="hover:text-white transition-colors">
                    Curated Looks
                  </Link>
                </li>
                <li>
                  <Link href="/search" className="hover:text-white transition-colors">
                    Live Search
                  </Link>
                </li>
              </ul>
            </div>

            <div>
              <p className="text-xs font-semibold text-[#A8A29E] mb-3">Rent by Occasion</p>
              <ul className="space-y-2 text-[#E7E5E4]">
                <li>
                  <Link
                    href="/occasions?occasion=marriage-reception"
                    className="hover:text-white transition-colors"
                  >
                    Marriage and Reception
                  </Link>
                </li>
                <li>
                  <Link
                    href="/occasions?occasion=wedding-guest"
                    className="hover:text-white transition-colors"
                  >
                    Wedding Guest
                  </Link>
                </li>
                <li>
                  <Link
                    href="/occasions?occasion=haldi-mehendi"
                    className="hover:text-white transition-colors"
                  >
                    Haldi and Mehendi
                  </Link>
                </li>
                <li>
                  <Link
                    href="/occasions?occasion=festive-parties"
                    className="hover:text-white transition-colors"
                  >
                    Festive Parties
                  </Link>
                </li>
                {onOpenSizeGuide && (
                  <li>
                    <button
                      type="button"
                      onClick={onOpenSizeGuide}
                      className="hover:text-white transition-colors cursor-pointer"
                    >
                      Kids and Adult Size Guide
                    </button>
                  </li>
                )}
              </ul>
            </div>

            <div className="col-span-2 sm:col-span-1">
              <p className="text-xs font-semibold text-[#A8A29E] mb-3">Staff Operations</p>
              <ul className="space-y-2 text-[#E7E5E4]">
                <li>
                  <Link
                    href="/admin"
                    className="font-semibold text-white hover:text-[#FDA4AF] transition-colors inline-flex items-center gap-1"
                  >
                    Open Admin CRM
                    <ArrowRight className="w-3.5 h-3.5" />
                  </Link>
                </li>
                <li className="text-xs text-[#A8A29E] pt-1 leading-relaxed">
                  Track live stock, advance payments, return checks, and WhatsApp follow-ups.
                </li>
              </ul>
            </div>
          </div>
        </div>

        <div className="pt-6 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 text-xs text-[#A8A29E]">
          <span>© 2026 Rangmanch Costume House · Pune and Mumbai</span>
          <span>Sanitized and Custom-Fitted Every Rental Cycle</span>
        </div>
      </div>
    </footer>
  );
}
