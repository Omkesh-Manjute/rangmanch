'use client';

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { AnimatePresence, motion } from 'motion/react';
import {
  ArrowRight,
  ChevronLeft,
  ChevronRight,
  Ruler,
  Search,
  ShoppingBag,
  SlidersHorizontal,
  X,
} from 'lucide-react';
import { COSTUME_CATEGORIES, SIZE_GROUPS, useRentalStore } from './rental-provider';
import { AnimatedDropdown, CostumeMedia, SlideDrawer } from './ui-controls';
import { SIZE_GUIDE_ADULTS, SIZE_GUIDE_KIDS, StorefrontShell } from './storefront-shell';
import {
  KineticArchHero,
  ReceiptReviewsSection,
  RentByOccasionShowcase,
  SpinTheLookMixer,
  Tilt3DCard,
} from './scoop-motion';
import type { CostumeCategory, SizeGroup } from '@/lib/types';
import { formatINR } from '@/lib/whatsapp';

function compactSizeLabel(size: string): string {
  const kidsMatch = size.match(/Kids\s+(\d+)/i);
  if (kidsMatch) return `Sz ${kidsMatch[1]}`;
  if (size.startsWith('Adult ')) return size.replace('Adult ', '');
  if (size.includes('Pre-Stitched')) return 'Pre-Stitched';
  if (size.includes('Unstitched')) return '9-Yard';
  return size;
}

interface HeroSlide {
  id: string;
  label: string;
  eyebrow: string;
  title: string;
  subtitle: string;
  imageUrl: string;
  costumeId?: string;
  targetCategory?: CostumeCategory;
}

const MOBILE_CATEGORY_SHORTCUTS: {
  value: string;
  label: string;
  imageUrl: string;
}[] = [
  { value: 'all', label: 'All Sets', imageUrl: '/images/model_wedding_bridal.jpg' },
  { value: 'Wedding Bridal', label: 'Wedding', imageUrl: '/images/model_adult_maharaja.jpg' },
  { value: 'Haldi Mehendi', label: 'Haldi', imageUrl: '/images/model_haldi_festive.jpg' },
  { value: 'Wedding Guest', label: 'Guest', imageUrl: '/images/model_wedding_guest_men.jpg' },
  { value: 'Festive Party', label: 'Festive', imageUrl: '/images/model_ghoomar_garba.jpg' },
  { value: 'Sarees Ethnic', label: 'Sarees', imageUrl: '/images/model_lavani_saree.jpg' },
  { value: 'Kids Mythological', label: 'Hanuman', imageUrl: '/images/model_kids_hanuman.jpg' },
  { value: 'School Annual Day', label: 'Annual Day', imageUrl: '/images/model_kids_peacock_girl.jpg' },
];

const slideVariants = {
  enter: (direction: number) => ({
    x: direction > 0 ? '100%' : '-100%',
    opacity: 0.35,
  }),
  center: {
    x: 0,
    opacity: 1,
  },
  exit: (direction: number) => ({
    x: direction > 0 ? '-100%' : '100%',
    opacity: 0.35,
  }),
};

export default function StorefrontClient() {
  const { inventory, getAvailableStock, addToBag } = useRentalStore();

  const [mobileFilterOpen, setMobileFilterOpen] = useState(false);
  const [sizeGuideOpen, setSizeGuideOpen] = useState(false);
  const [[mobileSlideIdx, slideDir], setMobileSlide] = useState<[number, number]>([0, 1]);

  // Catalog Filters
  const [searchQuery, setSearchQuery] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('all');
  const [audienceFilter, setAudienceFilter] = useState('all');
  const [sizeGroupFilter, setSizeGroupFilter] = useState('all');
  const [availabilityFilter, setAvailabilityFilter] = useState('all');
  const [sortBy, setSortBy] = useState('featured');

  // Inline quick size selection per card
  const [cardSizes, setCardSizes] = useState<Record<string, string>>({});

  const heroSlides: HeroSlide[] = useMemo(() => {
    const bridal = inventory.find((i) => i.id === 'inv-16');
    const haldi = inventory.find((i) => i.id === 'inv-17');
    const guestMen = inventory.find((i) => i.id === 'inv-18');
    const hanuman = inventory.find((i) => i.id === 'inv-9');
    const ghoomar = inventory.find((i) => i.id === 'inv-4');
    return [
      {
        id: 'bridal',
        label: 'Marriage Bridal',
        eyebrow: 'Marriage and Reception · Custom Fit',
        title: 'Royal Crimson Zardozi Bridal Lehenga Set',
        subtitle: bridal ? `${formatINR(bridal.dailyRate)} / day · Double Net Dupatta` : '₹1,450 / day',
        imageUrl: '/images/model_wedding_bridal.jpg',
        costumeId: bridal?.id,
        targetCategory: 'Wedding Bridal',
      },
      {
        id: 'haldi',
        label: 'Haldi Mehendi',
        eyebrow: 'Haldi and Festive Parties · Adults S–XL',
        title: 'Marigold Mirror-Work Haldi and Mehendi Sharara',
        subtitle: haldi ? `${formatINR(haldi.dailyRate)} / day · Organza Dupatta Included` : '₹780 / day',
        imageUrl: '/images/model_haldi_festive.jpg',
        costumeId: haldi?.id,
        targetCategory: 'Haldi Mehendi',
      },
      {
        id: 'guest',
        label: 'Wedding Guest',
        eyebrow: 'Wedding Guest and Sangeet · Menswear',
        title: 'Emerald and Ivory Royal Bandhgala Jodhpuri Set',
        subtitle: guestMen ? `${formatINR(guestMen.dailyRate)} / day · Tailored 3-Piece Set` : '₹920 / day',
        imageUrl: '/images/model_wedding_guest_men.jpg',
        costumeId: guestMen?.id,
        targetCategory: 'Wedding Guest',
      },
      {
        id: 'hanuman',
        label: 'Bal Hanuman',
        eyebrow: 'Kids Mythological · Sizes 22–34',
        title: 'Bal Hanuman Ji Saffron Silk Set with Gada',
        subtitle: hanuman ? `${formatINR(hanuman.dailyRate)} / day · Crown and Gada Included` : '₹350 / day',
        imageUrl: '/images/model_kids_hanuman.jpg',
        costumeId: hanuman?.id,
        targetCategory: 'Kids Mythological',
      },
      {
        id: 'ghoomar',
        label: 'Sangeet Garba',
        eyebrow: 'Festive Parties · Kids and Adults',
        title: 'Rajasthani Ghoomar and Navratri Mirror Lehenga',
        subtitle: ghoomar ? `${formatINR(ghoomar.dailyRate)} / day · Wide 12-Kali Flare` : '₹640 / day',
        imageUrl: '/images/model_ghoomar_garba.jpg',
        costumeId: ghoomar?.id,
        targetCategory: 'Festive Party',
      },
    ];
  }, [inventory]);

  const slideCount = heroSlides.length;

  const paginateMobileSlide = useCallback(
    (delta: number) => {
      setMobileSlide(([curr]) => {
        const next = (curr + delta + slideCount) % slideCount;
        return [next, delta];
      });
    },
    [slideCount]
  );

  useEffect(() => {
    const timer = window.setInterval(() => {
      paginateMobileSlide(1);
    }, 4200);
    return () => window.clearInterval(timer);
  }, [paginateMobileSlide]);

  const activeMobileSlide = heroSlides[mobileSlideIdx] ?? heroSlides[0];

  const kidsCostumeCount = useMemo(
    () => inventory.filter((i) => i.audience === 'Kids' || i.audience === 'Kids and Adults').length,
    [inventory]
  );

  const filteredInventory = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const list = inventory.filter((item) => {
      if (categoryFilter !== 'all' && item.category !== categoryFilter) return false;
      if (audienceFilter === 'kids' && item.audience === 'Adults') return false;
      if (audienceFilter === 'adults' && item.audience === 'Kids') return false;
      if (sizeGroupFilter !== 'all' && !item.sizeGroups.includes(sizeGroupFilter as SizeGroup)) {
        return false;
      }
      const avail = getAvailableStock(item.id);
      if (availabilityFilter === 'in_stock' && avail <= 0) return false;
      if (availabilityFilter === 'low_stock' && (avail === 0 || avail > 3)) return false;
      if (q) {
        const hay = `${item.name} ${item.sku} ${item.category} ${item.occasion} ${item.fabricNotes} ${item.sizes.join(' ')}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    return [...list].sort((a, b) => {
      if (sortBy === 'rate_asc') return a.dailyRate - b.dailyRate;
      if (sortBy === 'rate_desc') return b.dailyRate - a.dailyRate;
      if (sortBy === 'stock_desc') return getAvailableStock(b.id) - getAvailableStock(a.id);
      return Number(Boolean(b.featured)) - Number(Boolean(a.featured));
    });
  }, [
    inventory,
    categoryFilter,
    audienceFilter,
    sizeGroupFilter,
    availabilityFilter,
    searchQuery,
    sortBy,
    getAvailableStock,
  ]);

  const audienceOptions = [
    { value: 'all', label: 'All Ages (Kids, Adults)' },
    { value: 'kids', label: 'Kids and School Students', meta: String(kidsCostumeCount) },
    {
      value: 'adults',
      label: 'Adults and College Groups',
      meta: String(inventory.filter((i) => i.audience !== 'Kids').length),
    },
  ];

  const sizeGroupOptions = useMemo(
    () => [
      { value: 'all', label: 'All Sizes' },
      ...SIZE_GROUPS.map((grp) => ({
        value: grp,
        label: grp,
        meta: String(inventory.filter((i) => i.sizeGroups.includes(grp)).length),
      })),
    ],
    [inventory]
  );

  const sortOptions = [
    { value: 'featured', label: 'Featured' },
    { value: 'rate_asc', label: 'Price: Low to High' },
    { value: 'rate_desc', label: 'Price: High to Low' },
    { value: 'stock_desc', label: 'Most Available' },
  ];

  const availabilityOptions = [
    { value: 'all', label: 'All Stock Levels' },
    { value: 'in_stock', label: 'Available Today' },
    { value: 'low_stock', label: 'Low Stock (1–3 left)' },
  ];

  const activeFilterCount = [
    categoryFilter !== 'all',
    audienceFilter !== 'all',
    sizeGroupFilter !== 'all',
    availabilityFilter !== 'all',
  ].filter(Boolean).length;

  const hasActiveFilters = Boolean(searchQuery.trim()) || activeFilterCount > 0;

  const resetFilters = () => {
    setSearchQuery('');
    setCategoryFilter('all');
    setAudienceFilter('all');
    setSizeGroupFilter('all');
    setAvailabilityFilter('all');
    setSortBy('featured');
  };

  return (
    <StorefrontShell onOpenSizeGuide={() => setSizeGuideOpen(true)}>
      {/* ================================================================ */}
      {/* MOBILE TOP SLIDING BANNER CAROUSEL + PHOTO CATEGORY RAIL         */}
      {/* ================================================================ */}
      <section className="md:hidden bg-[#FAF8F5] border-b border-[#E5DFD5]">
        <div className="px-3.5 pt-3 pb-2">
          <div className="relative w-full aspect-[16/10] rounded-lg overflow-hidden border border-[#E5DFD5] bg-[#1C1917]">
            <AnimatePresence initial={false} custom={slideDir} mode="popLayout">
              <motion.div
                key={activeMobileSlide.id}
                custom={slideDir}
                variants={slideVariants}
                initial="enter"
                animate="center"
                exit="exit"
                transition={{ duration: 0.36, ease: [0.16, 1, 0.3, 1] }}
                drag="x"
                dragConstraints={{ left: 0, right: 0 }}
                dragElastic={0.18}
                onDragEnd={(_, info) => {
                  if (info.offset.x < -45) paginateMobileSlide(1);
                  else if (info.offset.x > 45) paginateMobileSlide(-1);
                }}
                className="absolute inset-0 cursor-grab active:cursor-grabbing"
              >
                <Image
                  src={activeMobileSlide.imageUrl}
                  alt={activeMobileSlide.title}
                  fill
                  priority
                  sizes="100vw"
                  referrerPolicy="no-referrer"
                  className="object-cover object-[50%_18%]"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-[#1C1917]/90 via-[#1C1917]/35 to-transparent flex flex-col justify-end p-4">
                  <p className="text-[11px] font-medium text-[#F5EFE6]/90">
                    {activeMobileSlide.eyebrow}
                  </p>
                  <p className="font-serif text-[18px] font-semibold text-white leading-snug mt-0.5 line-clamp-2">
                    {activeMobileSlide.title}
                  </p>
                  <div className="mt-2.5 flex items-center justify-between gap-2">
                    <span className="text-[11px] text-[#E7E5E4] truncate">
                      {activeMobileSlide.subtitle}
                    </span>
                    {activeMobileSlide.costumeId ? (
                      <Link
                        href={`/costume/${activeMobileSlide.costumeId}`}
                        className="px-3 py-1.5 text-[11px] font-semibold bg-[#9F1239] text-white rounded-sm whitespace-nowrap shrink-0"
                      >
                        View Look
                      </Link>
                    ) : null}
                  </div>
                </div>
              </motion.div>
            </AnimatePresence>

            <button
              type="button"
              onClick={() => paginateMobileSlide(-1)}
              aria-label="Previous slide"
              className="absolute left-2 top-1/2 -translate-y-1/2 w-7 h-7 rounded-full bg-[#1C1917]/55 text-white flex items-center justify-center cursor-pointer"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => paginateMobileSlide(1)}
              aria-label="Next slide"
              className="absolute right-2 top-1/2 -translate-y-1/2 w-7 h-7 rounded-full bg-[#1C1917]/55 text-white flex items-center justify-center cursor-pointer"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>

          <div className="flex items-center justify-center gap-1.5 mt-2.5">
            {heroSlides.map((slide, idx) => (
              <button
                key={slide.id}
                type="button"
                aria-label={`Go to slide ${idx + 1}`}
                onClick={() => setMobileSlide([idx, idx >= mobileSlideIdx ? 1 : -1])}
                className={`h-1.5 rounded-full transition-all duration-200 cursor-pointer ${
                  idx === mobileSlideIdx ? 'w-5 bg-[#9F1239]' : 'w-1.5 bg-[#D6CEC2]'
                }`}
              />
            ))}
          </div>
        </div>

        {/* Visual Category Shortcut Rail */}
        <div className="px-3.5 pt-2 pb-3.5 overflow-x-auto">
          <div className="flex items-start gap-3 min-w-max">
            {MOBILE_CATEGORY_SHORTCUTS.map((cat) => {
              const isSelected = categoryFilter === cat.value;
              return (
                <button
                  key={cat.value}
                  type="button"
                  onClick={() => {
                    setCategoryFilter(cat.value);
                    document.getElementById('catalog')?.scrollIntoView({ behavior: 'smooth' });
                  }}
                  className="flex flex-col items-center gap-1.5 w-[64px] shrink-0 cursor-pointer"
                >
                  <div
                    className={`relative w-14 h-14 rounded-t-full rounded-b-md overflow-hidden border transition-all ${
                      isSelected
                        ? 'border-[#9F1239] ring-2 ring-[#9F1239]/25'
                        : 'border-[#E5DFD5]'
                    }`}
                  >
                    <Image
                      src={cat.imageUrl}
                      alt={cat.label}
                      fill
                      sizes="56px"
                      referrerPolicy="no-referrer"
                      className="object-cover object-[50%_18%]"
                    />
                  </div>
                  <span
                    className={`text-[11px] leading-tight text-center truncate w-full ${
                      isSelected ? 'font-semibold text-[#9F1239]' : 'font-medium text-[#57534E]'
                    }`}
                  >
                    {cat.label}
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      </section>

      {/* ================================================================ */}
      {/* CONTINUOUS FLUID 3D KINETIC ARCH RUNWAY HERO                     */}
      {/* ================================================================ */}
      <KineticArchHero inventory={inventory} />

      {/* ================================================================ */}
      {/* RENT BY OCCASION SHOWCASE (Marriage, Wedding Guest, Festive)     */}
      {/* ================================================================ */}
      <RentByOccasionShowcase inventory={inventory} />

      {/* ================================================================ */}
      {/* INTERACTIVE DRAGGABLE WEDDING AND STAGE PAIR MIXER               */}
      {/* ================================================================ */}
      <SpinTheLookMixer inventory={inventory} />

      {/* ================================================================ */}
      {/* CURATED COSTUME CATALOG (3D TILT + HOVER ZOOM + AMAZON MOBILE)   */}
      {/* ================================================================ */}
      <section id="catalog" className="max-w-[1280px] mx-auto px-3.5 sm:px-8 py-8 md:py-16">
        <div className="hidden md:flex items-end justify-between gap-4 pb-6">
          <div>
            <p className="text-xs font-medium text-[#57534E] mb-1.5">
              Live Rental Inventory · {filteredInventory.length} of {inventory.length} styles shown
            </p>
            <h2 className="font-serif text-3xl font-semibold text-[#1C1917] tracking-tight">
              Curated Costume Collection
            </h2>
          </div>
          <div className="flex items-center gap-3">
            <Link
              href="/new-in"
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#1C1917] hover:text-[#9F1239] border border-[#E5DFD5] bg-white px-3.5 py-2 rounded-md transition-colors whitespace-nowrap"
            >
              Swinging Hangers View
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
            <button
              type="button"
              onClick={() => setSizeGuideOpen(true)}
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#1C1917] hover:text-[#9F1239] border border-[#E5DFD5] bg-white px-3.5 py-2 rounded-md transition-colors cursor-pointer whitespace-nowrap"
            >
              <Ruler className="w-3.5 h-3.5" />
              Size Guide
            </button>
            {hasActiveFilters && (
              <button
                type="button"
                onClick={resetFilters}
                className="text-xs font-semibold text-[#9F1239] hover:underline cursor-pointer whitespace-nowrap"
              >
                Clear Filters
              </button>
            )}
          </div>
        </div>

        {/* Mobile Compact Search + Filter/Sort Strip */}
        <div className="md:hidden space-y-2.5 mb-4">
          <div className="relative">
            <Search className="w-4 h-4 text-[#57534E] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search Hanuman, Krishna, Shivaji, Saree..."
              aria-label="Search costumes"
              className="w-full h-11 pl-10 pr-9 bg-white border border-[#E5DFD5] focus:border-[#9F1239] focus:outline-none rounded-md text-[14px] text-[#1C1917] placeholder:text-[#A8A29E]"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                aria-label="Clear search"
                className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-[#57534E]"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>

          <div className="grid grid-cols-3 gap-2">
            <button
              type="button"
              onClick={() => setMobileFilterOpen(true)}
              className={`h-10 px-2.5 rounded-md border text-xs font-semibold flex items-center justify-center gap-1.5 cursor-pointer transition-colors ${
                activeFilterCount > 0
                  ? 'bg-[#1C1917] text-white border-[#1C1917]'
                  : 'bg-white text-[#1C1917] border-[#E5DFD5]'
              }`}
            >
              <SlidersHorizontal className="w-3.5 h-3.5" />
              <span>Filter{activeFilterCount > 0 ? ` (${activeFilterCount})` : ''}</span>
            </button>

            <AnimatedDropdown
              value={sortBy}
              options={sortOptions}
              onChange={setSortBy}
              className="[&_button]:h-10 [&_button]:min-h-0 [&_button]:text-xs [&_button]:px-2.5"
            />

            <button
              type="button"
              onClick={() => setSizeGuideOpen(true)}
              className="h-10 px-2.5 bg-white border border-[#E5DFD5] rounded-md text-xs font-semibold text-[#1C1917] flex items-center justify-center gap-1.5 cursor-pointer"
            >
              <Ruler className="w-3.5 h-3.5 text-[#9F1239]" />
              <span>Size Chart</span>
            </button>
          </div>

          <div className="flex items-center justify-between text-[12px] text-[#57534E] pt-0.5">
            <span>
              Showing{' '}
              <strong className="font-mono tabular-nums text-[#1C1917]">
                {filteredInventory.length}
              </strong>{' '}
              costumes
            </span>
            {hasActiveFilters && (
              <button
                type="button"
                onClick={resetFilters}
                className="font-semibold text-[#9F1239] cursor-pointer"
              >
                Reset all
              </button>
            )}
          </div>
        </div>

        {/* Desktop Animated Category Tabs */}
        <div className="hidden md:block border-b border-[#E5DFD5] overflow-x-auto">
          <div className="flex items-center gap-6 min-w-max">
            {[
              { value: 'all', label: 'All Costumes', count: inventory.length },
              ...COSTUME_CATEGORIES.map((cat) => ({
                value: cat,
                label: cat,
                count: inventory.filter((i) => i.category === cat).length,
              })),
            ].map((tab) => {
              const isActive = categoryFilter === tab.value;
              return (
                <button
                  key={tab.value}
                  type="button"
                  onClick={() => setCategoryFilter(tab.value)}
                  className={`relative pb-3.5 pt-1 text-sm font-medium transition-colors whitespace-nowrap cursor-pointer flex items-center gap-1.5 ${
                    isActive ? 'text-[#9F1239]' : 'text-[#57534E] hover:text-[#1C1917]'
                  }`}
                >
                  <span>{tab.label}</span>
                  <span className="font-mono tabular-nums text-[11px] opacity-75">{tab.count}</span>
                  {isActive && (
                    <motion.span
                      layoutId="activeCatalogTabLine"
                      transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
                      className="absolute inset-x-0 bottom-0 h-[2px] bg-[#9F1239]"
                    />
                  )}
                </button>
              );
            })}
          </div>
        </div>

        {/* Desktop Search + Filter Dropdowns */}
        <div className="hidden md:grid mt-6 grid-cols-12 gap-3.5 items-end">
          <div className="col-span-4">
            <label
              htmlFor="catalog-search"
              className="block text-xs font-medium text-[#57534E] mb-1.5"
            >
              Search Costumes or Characters
            </label>
            <div className="relative">
              <Search className="w-4 h-4 text-[#57534E] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                id="catalog-search"
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Hanuman, Krishna, Shivaji, Peacock, Saree..."
                className="w-full min-h-[42px] pl-10 pr-3.5 py-2 bg-white border border-[#E5DFD5] focus:border-[#9F1239] focus:outline-none rounded-md text-sm text-[#1C1917] placeholder:text-[#A8A29E] transition-colors"
              />
            </div>
          </div>

          <div className="col-span-2">
            <AnimatedDropdown
              label="Age Group"
              value={audienceFilter}
              options={audienceOptions}
              onChange={setAudienceFilter}
            />
          </div>

          <div className="col-span-2">
            <AnimatedDropdown
              label="Size Filter"
              value={sizeGroupFilter}
              options={sizeGroupOptions}
              onChange={setSizeGroupFilter}
            />
          </div>

          <div className="col-span-2">
            <AnimatedDropdown
              label="Availability"
              value={availabilityFilter}
              options={availabilityOptions}
              onChange={setAvailabilityFilter}
            />
          </div>

          <div className="col-span-2">
            <AnimatedDropdown
              label="Sort By"
              value={sortBy}
              options={sortOptions}
              onChange={setSortBy}
              align="right"
            />
          </div>
        </div>

        {/* Product Display: Amazon/Flipkart Mobile Rows + 3D-Tilt Desktop Grid */}
        {filteredInventory.length === 0 ? (
          <div className="mt-6 md:mt-10 py-14 px-6 bg-white border border-[#E5DFD5] rounded-md text-center">
            <p className="font-serif text-xl font-semibold text-[#1C1917]">
              No costumes match your current filters
            </p>
            <p className="text-sm text-[#57534E] mt-2">
              Clear the size or category filter to view all {inventory.length} costumes.
            </p>
            <button
              type="button"
              onClick={resetFilters}
              className="mt-5 px-4 py-2 text-sm font-medium text-white bg-[#1C1917] hover:bg-[#292524] rounded-md transition-colors cursor-pointer"
            >
              Reset Filters
            </button>
          </div>
        ) : (
          <div className="mt-3 md:mt-8 flex flex-col gap-3 sm:grid sm:grid-cols-2 lg:grid-cols-3 sm:gap-5 lg:gap-7">
            {filteredInventory.map((item, idx) => {
              const available = getAvailableStock(item.id);
              const activeCardSize = cardSizes[item.id] ?? item.sizes[0] ?? 'Standard';
              const stockTone =
                available === 0
                  ? 'text-[#B91C1C]'
                  : available <= 3
                  ? 'text-[#B45309]'
                  : 'text-[#15803D]';
              const mobileStockLabel =
                available === 0
                  ? 'Out of stock'
                  : available <= 3
                  ? `Only ${available} left`
                  : `${available} in stock`;
              const desktopStockLabel =
                available === 0
                  ? 'Out of Stock'
                  : available <= 3
                  ? `Low Stock · ${available} of ${item.totalStock} left`
                  : `${available} of ${item.totalStock} available`;

              return (
                <Tilt3DCard key={item.id} maxTilt={5}>
                  <motion.article
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{
                      duration: 0.2,
                      delay: Math.min(idx * 0.025, 0.18),
                      ease: [0.16, 1, 0.3, 1],
                    }}
                    className="group h-full transform-gpu bg-white border border-[#E5DFD5] rounded-md overflow-hidden flex flex-row sm:flex-col transition-all duration-300 ease-[cubic-bezier(0.16,1,0.3,1)] hover:shadow-xl hover:border-[#9F1239]/35"
                  >
                    {/* Fluid Left Thumbnail on Mobile, Uniform 4:3 Photo on Desktop -> Links to PDP */}
                    <Link
                      href={`/costume/${item.id}`}
                      className="relative w-[35%] min-w-[112px] max-w-[144px] self-stretch shrink-0 sm:w-full sm:min-w-0 sm:max-w-none sm:self-auto sm:aspect-[4/3] overflow-hidden bg-[#F2EFE9] block"
                    >
                      <CostumeMedia
                        item={item}
                        sizesAttr="(max-width: 640px) 144px, (max-width: 1024px) 50vw, 33vw"
                      />
                    </Link>

                    {/* Structured Responsive Details Column */}
                    <div className="p-3 sm:p-4 lg:p-5 flex-1 min-w-0 flex flex-col justify-between">
                      <div className="min-w-0">
                        <div className="flex items-center justify-between gap-2 text-[11px] sm:text-[12px] text-[#57534E]">
                          <span className="truncate">
                            {item.category} · {item.audience}
                          </span>
                          <span className="hidden sm:inline font-mono tabular-nums text-[11px] shrink-0">
                            {item.sku}
                          </span>
                        </div>

                        <Link href={`/costume/${item.id}`} className="block">
                          <h3 className="mt-1 sm:mt-1.5 font-sans sm:font-serif text-[14px] sm:text-[16px] lg:text-[17px] font-semibold text-[#1C1917] leading-[1.32] line-clamp-2 sm:min-h-[2.64em] group-hover:text-[#9F1239] transition-colors">
                            {item.name}
                          </h3>
                        </Link>

                        <p className="hidden sm:block mt-1.5 text-[12px] lg:text-[13px] text-[#57534E] line-clamp-2 leading-relaxed sm:min-h-[2.5em]">
                          {item.includes}
                        </p>

                        {/* Responsive Size Selector Row */}
                        <div className="mt-2 sm:mt-3.5">
                          <span className="hidden sm:block text-[11px] font-medium text-[#57534E] mb-1.5">
                            Select Size:
                          </span>
                          <div className="flex flex-wrap gap-1 sm:gap-1.5">
                            {item.sizes.slice(0, 4).map((sz) => {
                              const isPicked = activeCardSize === sz;
                              return (
                                <button
                                  key={sz}
                                  type="button"
                                  onClick={() =>
                                    setCardSizes((prev) => ({ ...prev, [item.id]: sz }))
                                  }
                                  className={`px-2 py-0.5 sm:px-2.5 sm:py-1 text-[11px] font-medium rounded-sm border leading-tight transition-colors cursor-pointer whitespace-nowrap ${
                                    isPicked
                                      ? 'bg-[#1C1917] text-white border-[#1C1917]'
                                      : 'bg-[#FAF8F5] text-[#57534E] border-[#E5DFD5] hover:border-[#1C1917] hover:text-[#1C1917]'
                                  }`}
                                >
                                  <span className="sm:hidden">{compactSizeLabel(sz)}</span>
                                  <span className="hidden sm:inline">{sz}</span>
                                </button>
                              );
                            })}
                          </div>
                        </div>
                      </div>

                      {/* Price, Stock and Action Baseline */}
                      <div className="mt-2.5 sm:mt-4 lg:mt-5 pt-2 sm:pt-3.5 border-t border-[#F2EFE9] flex items-end justify-between gap-2">
                        <div className="min-w-0">
                          <div className="flex items-baseline gap-1">
                            <span className="font-mono tabular-nums text-[15px] sm:text-[16px] lg:text-[17px] font-bold text-[#1C1917]">
                              {formatINR(item.dailyRate)}
                            </span>
                            <span className="text-[11px] sm:text-[12px] text-[#57534E]">/ day</span>
                          </div>
                          <p
                            className={`text-[11px] sm:text-[12px] font-medium mt-0.5 truncate ${stockTone}`}
                          >
                            <span className="sm:hidden">{mobileStockLabel}</span>
                            <span className="hidden sm:inline">{desktopStockLabel}</span>
                          </p>
                        </div>

                        <div className="flex items-center gap-1.5 shrink-0">
                          <button
                            type="button"
                            disabled={available === 0}
                            onClick={() => addToBag(item.id, activeCardSize, 1, true)}
                            className="min-h-[34px] sm:min-h-[36px] px-3 sm:px-3.5 py-1.5 text-[12px] font-semibold text-white bg-[#9F1239] hover:bg-[#881337] disabled:bg-[#D6CEC2] rounded-sm inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 transition-colors cursor-pointer"
                          >
                            <ShoppingBag className="w-3.5 h-3.5" />
                            <span>Add</span>
                          </button>
                        </div>
                      </div>
                    </div>
                  </motion.article>
                </Tilt3DCard>
              );
            })}
          </div>
        )}
      </section>

      {/* ================================================================ */}
      {/* RECEIPT-STYLE CUSTOMER & SCHOOL REVIEWS                          */}
      {/* ================================================================ */}
      <ReceiptReviewsSection />

      {/* Mobile Filter Drawer */}
      <SlideDrawer
        open={mobileFilterOpen}
        onClose={() => setMobileFilterOpen(false)}
        title="Filter Costumes"
        subtitle="Narrow down by category, age group, size, or live counter availability."
        widthClass="max-w-sm"
      >
        <div className="space-y-5">
          <AnimatedDropdown
            label="Category"
            value={categoryFilter}
            onChange={setCategoryFilter}
            options={[
              { value: 'all', label: 'All Categories', meta: String(inventory.length) },
              ...COSTUME_CATEGORIES.map((c) => ({
                value: c,
                label: c,
                meta: String(inventory.filter((i) => i.category === c).length),
              })),
            ]}
          />

          <AnimatedDropdown
            label="Age Group"
            value={audienceFilter}
            options={audienceOptions}
            onChange={setAudienceFilter}
          />

          <AnimatedDropdown
            label="Size Range"
            value={sizeGroupFilter}
            options={sizeGroupOptions}
            onChange={setSizeGroupFilter}
          />

          <AnimatedDropdown
            label="Stock Status"
            value={availabilityFilter}
            options={availabilityOptions}
            onChange={setAvailabilityFilter}
          />

          <div className="pt-4 border-t border-[#E5DFD5] flex items-center gap-3">
            <button
              type="button"
              onClick={resetFilters}
              className="flex-1 py-2.5 text-xs font-semibold text-[#1C1917] bg-white border border-[#E5DFD5] rounded-md cursor-pointer"
            >
              Reset All
            </button>
            <button
              type="button"
              onClick={() => setMobileFilterOpen(false)}
              className="flex-1 py-2.5 text-xs font-semibold text-white bg-[#9F1239] rounded-md cursor-pointer"
            >
              Show {filteredInventory.length} Results
            </button>
          </div>
        </div>
      </SlideDrawer>

      {/* Kids and Adult Size Guide Drawer */}
      <SlideDrawer
        open={sizeGuideOpen}
        onClose={() => setSizeGuideOpen(false)}
        title="Kids and Adult Size Guide"
        subtitle="Standard Indian stage and school costume measurements."
        widthClass="max-w-xl"
      >
        <div className="space-y-6">
          <div>
            <h3 className="font-serif text-base font-semibold text-[#1C1917] mb-3">
              Kids Sizes (Ages 3–15)
            </h3>
            <div className="overflow-x-auto bg-white border border-[#E5DFD5] rounded-md">
              <table className="w-full text-left text-xs">
                <thead className="bg-[#F2EFE9] text-[#57534E] border-b border-[#E5DFD5]">
                  <tr>
                    <th className="py-2.5 px-3 font-semibold">Size</th>
                    <th className="py-2.5 px-3 font-semibold">Age</th>
                    <th className="py-2.5 px-3 font-semibold">Height</th>
                    <th className="py-2.5 px-3 font-semibold">Chest</th>
                    <th className="py-2.5 px-3 font-semibold">Length</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#F2EFE9] font-mono tabular-nums">
                  {SIZE_GUIDE_KIDS.map((row) => (
                    <tr key={row.size}>
                      <td className="py-2 px-3 font-sans font-semibold text-[#1C1917]">
                        {row.size}
                      </td>
                      <td className="py-2 px-3 font-sans text-[#57534E]">{row.age}</td>
                      <td className="py-2 px-3">{row.height}</td>
                      <td className="py-2 px-3">{row.chest}</td>
                      <td className="py-2 px-3">{row.length}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          <div>
            <h3 className="font-serif text-base font-semibold text-[#1C1917] mb-3">
              Adults and Pre-Stitched Sarees
            </h3>
            <div className="overflow-x-auto bg-white border border-[#E5DFD5] rounded-md">
              <table className="w-full text-left text-xs">
                <thead className="bg-[#F2EFE9] text-[#57534E] border-b border-[#E5DFD5]">
                  <tr>
                    <th className="py-2.5 px-3 font-semibold">Size</th>
                    <th className="py-2.5 px-3 font-semibold">Chest</th>
                    <th className="py-2.5 px-3 font-semibold">Waist</th>
                    <th className="py-2.5 px-3 font-semibold">Notes</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#F2EFE9] font-mono tabular-nums">
                  {SIZE_GUIDE_ADULTS.map((row) => (
                    <tr key={row.size}>
                      <td className="py-2 px-3 font-sans font-semibold text-[#1C1917]">
                        {row.size}
                      </td>
                      <td className="py-2 px-3">{row.chest}</td>
                      <td className="py-2 px-3">{row.waist}</td>
                      <td className="py-2 px-3 font-sans text-[#57534E]">{row.note}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </SlideDrawer>
    </StorefrontShell>
  );
}
