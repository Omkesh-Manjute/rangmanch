'use client';

import React, { useMemo, useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { motion } from 'motion/react';
import {
  ArrowLeft,
  Check,
  MessageSquare,
  Minus,
  Plus,
  Ruler,
  ShoppingBag,
} from 'lucide-react';
import { useRentalStore } from './rental-provider';
import { SIZE_GUIDE_ADULTS, SIZE_GUIDE_KIDS, StorefrontShell } from './storefront-shell';
import { SlideDrawer } from './ui-controls';
import { Tilt3DCard } from './scoop-motion';
import { buildWhatsAppUrl, formatINR } from '@/lib/whatsapp';

export default function CostumeDetailClient({ costumeId }: { costumeId: string }) {
  const { inventory, getAvailableStock, addToBag, whatsAppConfig } = useRentalStore();
  const costume = useMemo(
    () => inventory.find((item) => item.id === costumeId),
    [inventory, costumeId]
  );

  const [selectedSize, setSelectedSize] = useState<string>('');
  const [qty, setQty] = useState(1);
  const [sizeGuideOpen, setSizeGuideOpen] = useState(false);

  const effectiveSize = selectedSize || costume?.sizes[0] || 'Standard';
  const available = costume ? getAvailableStock(costume.id) : 0;

  const relatedCostumes = useMemo(() => {
    if (!costume) return [];
    return inventory
      .filter((i) => i.id !== costume.id && (i.category === costume.category || i.audience === costume.audience))
      .slice(0, 3);
  }, [inventory, costume]);

  if (!costume) {
    return (
      <StorefrontShell>
        <div className="max-w-[1280px] mx-auto px-4 sm:px-8 py-20 text-center">
          <h1 className="font-serif text-3xl font-semibold text-[#1C1917]">Costume not found</h1>
          <p className="text-sm text-[#57534E] mt-2">
            This item may have been removed or moved in our wardrobe archive.
          </p>
          <Link
            href="/"
            className="mt-6 inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold text-white bg-[#9F1239] rounded-md"
          >
            <ArrowLeft className="w-4 h-4" />
            Back to Catalog
          </Link>
        </div>
      </StorefrontShell>
    );
  }

  const sizePickerHeading =
    costume.category === 'Sarees Ethnic'
      ? 'Select Saree Drape Fit'
      : costume.audience === 'Kids'
      ? 'Select Child Size (Ages 3–15)'
      : costume.audience === 'Adults'
      ? 'Select Adult Stage Fit'
      : 'Select Kids or Adult Size';

  const includesList = costume.includes
    .split(/,| and /)
    .map((s) => s.trim())
    .filter(Boolean);

  const whatsappInquiryHref = buildWhatsAppUrl(
    whatsAppConfig.shopPhone,
    `Namaste ${whatsAppConfig.shopName}, I would like to check availability for ${costume.name} (${costume.sku}) in size ${effectiveSize} (${qty} set).`
  );

  return (
    <StorefrontShell onOpenSizeGuide={() => setSizeGuideOpen(true)}>
      <section className="max-w-[1280px] mx-auto px-4 sm:px-8 py-6 md:py-12">
        {/* Clean Breadcrumb */}
        <div className="mb-6 flex items-center justify-between gap-4 text-xs text-[#57534E]">
          <Link
            href="/#catalog"
            className="inline-flex items-center gap-1.5 font-medium text-[#1C1917] hover:text-[#9F1239] transition-colors"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            Back to Collection
          </Link>
          <span className="font-mono tabular-nums">{costume.sku}</span>
        </div>

        {/* Scoop-Inspired 2-Column PDP: 3 Stacked Sticky Arch Layers Left + Sticky Purchase Module Right */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-start">
          {/* LEFT: 3 Stacked Arch Photo Cards that Layer Smoothly on Scroll */}
          <div className="lg:col-span-7 space-y-6 lg:space-y-8">
            {/* Stacked Arch Layer 01: Full-Body Look */}
            <motion.div
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.35, ease: [0.16, 1, 0.3, 1] }}
              className="lg:sticky lg:top-24 z-10 bg-white border border-[#E5DFD5] rounded-t-[260px] sm:rounded-t-[360px] rounded-b-xl overflow-hidden shadow-sm"
            >
              <div className="relative aspect-[4/4.3] w-full bg-[#F2EFE9] overflow-hidden">
                {costume.imageUrl && (
                  <Image
                    src={costume.imageUrl}
                    alt={costume.name}
                    fill
                    priority
                    sizes="(max-width: 1024px) 100vw, 58vw"
                    referrerPolicy="no-referrer"
                    className="object-cover object-[50%_15%]"
                  />
                )}
                <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-[#1C1917]/80 via-[#1C1917]/25 to-transparent p-5 pt-14 flex items-end justify-between gap-3">
                  <div>
                    <p className="text-[11px] font-mono text-[#E7E5E4]">01 / Full Stage Look</p>
                    <p className="font-serif text-lg font-semibold text-white">{costume.name}</p>
                  </div>
                  <span className="text-xs font-mono tabular-nums text-white shrink-0">
                    {costume.sizeRange}
                  </span>
                </div>
              </div>
            </motion.div>

            {/* Stacked Arch Layer 02: Tailoring & Fabric Craft Zoom */}
            <div className="lg:sticky lg:top-28 z-20 bg-white border border-[#E5DFD5] rounded-t-[260px] sm:rounded-t-[360px] rounded-b-xl overflow-hidden shadow-md">
              <div className="relative aspect-[4/4.2] w-full bg-[#F2EFE9] overflow-hidden">
                {costume.imageUrl && (
                  <Image
                    src={costume.imageUrl}
                    alt={`${costume.name} fabric detail`}
                    fill
                    sizes="(max-width: 1024px) 100vw, 58vw"
                    referrerPolicy="no-referrer"
                    className="object-cover object-[50%_40%] scale-[1.28]"
                  />
                )}
                <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-[#1C1917]/90 via-[#1C1917]/50 to-transparent p-6 pt-16">
                  <p className="text-[11px] font-mono text-[#E7E5E4]">
                    02 / Fabric and Zari Craftsmanship
                  </p>
                  <p className="mt-1.5 text-sm sm:text-base text-white leading-relaxed max-w-lg">
                    {costume.fabricNotes}
                  </p>
                </div>
              </div>
            </div>

            {/* Stacked Arch Layer 03: Included Props & Complete Stage Pack */}
            <div className="lg:sticky lg:top-32 z-30 bg-[#1C1917] text-[#FAF8F5] border border-[#292524] rounded-t-[260px] sm:rounded-t-[360px] rounded-b-xl overflow-hidden shadow-lg">
              <div className="relative aspect-[4/3.6] w-full overflow-hidden">
                {costume.imageUrl && (
                  <Image
                    src={costume.imageUrl}
                    alt={`${costume.name} stage pack`}
                    fill
                    sizes="(max-width: 1024px) 100vw, 58vw"
                    referrerPolicy="no-referrer"
                    className="object-cover object-[50%_12%] opacity-45 scale-[1.08]"
                  />
                )}
                <div className="absolute inset-0 bg-gradient-to-t from-[#1C1917] via-[#1C1917]/75 to-[#1C1917]/30 flex flex-col justify-end p-6 sm:p-8">
                  <p className="text-[11px] font-mono text-[#FDA4AF]">
                    03 / Complete Included Stage Pack
                  </p>
                  <h2 className="font-serif text-xl sm:text-2xl font-semibold text-white mt-1">
                    Everything Packed and Sanitized Together
                  </h2>
                  <ul className="mt-4 grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs sm:text-sm text-[#E7E5E4]">
                    {includesList.map((piece) => (
                      <li key={piece} className="flex items-start gap-2">
                        <Check className="w-4 h-4 text-[#FDA4AF] shrink-0 mt-0.5" />
                        <span>{piece}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>
            </div>
          </div>

          {/* RIGHT: Sticky Contiguous Purchase / Rental Module */}
          <div className="lg:col-span-5 lg:sticky lg:top-24">
            <div className="bg-white border border-[#E5DFD5] rounded-xl p-5 sm:p-7 space-y-6">
              <div>
                <p className="text-xs font-medium text-[#57534E]">
                  {costume.category} · {costume.audience}
                </p>
                <h1 className="mt-1.5 font-serif text-2xl sm:text-3xl font-semibold text-[#1C1917] leading-tight">
                  {costume.name}
                </h1>
                <p className="mt-2 text-xs text-[#57534E]">Ideal for: {costume.occasion}</p>
              </div>

              {/* Rate + Deposit + Live Stock */}
              <div className="pt-4 border-t border-[#E5DFD5] flex items-end justify-between gap-4">
                <div>
                  <div className="flex items-baseline gap-1.5">
                    <span className="font-mono tabular-nums text-3xl font-bold text-[#1C1917]">
                      {formatINR(costume.dailyRate)}
                    </span>
                    <span className="text-sm text-[#57534E]">/ day</span>
                  </div>
                  <p className="text-xs text-[#57534E] mt-1 font-mono tabular-nums">
                    Refundable deposit: {formatINR(costume.depositAmount)} / set
                  </p>
                </div>

                <div className="text-right">
                  <span
                    className={`text-xs font-semibold block ${
                      available === 0
                        ? 'text-[#B91C1C]'
                        : available <= 3
                        ? 'text-[#B45309]'
                        : 'text-[#15803D]'
                    }`}
                  >
                    {available === 0
                      ? 'Out of Stock'
                      : `${available} of ${costume.totalStock} Ready`}
                  </span>
                  <span className="text-[11px] text-[#57534E]">Live Counter Stock</span>
                </div>
              </div>

              {/* Smart Adaptive Size Picker */}
              <div className="pt-4 border-t border-[#E5DFD5]">
                <div className="flex items-center justify-between gap-2 mb-2.5">
                  <span className="text-xs font-semibold text-[#1C1917]">{sizePickerHeading}</span>
                  <button
                    type="button"
                    onClick={() => setSizeGuideOpen(true)}
                    className="inline-flex items-center gap-1 text-xs font-semibold text-[#9F1239] hover:underline cursor-pointer"
                  >
                    <Ruler className="w-3.5 h-3.5" />
                    Size Chart
                  </button>
                </div>

                <div className="grid grid-cols-2 gap-2">
                  {costume.sizes.map((sz) => {
                    const active = effectiveSize === sz;
                    return (
                      <button
                        key={sz}
                        type="button"
                        onClick={() => setSelectedSize(sz)}
                        className={`px-3 py-2.5 text-xs font-semibold rounded-md border text-center transition-colors cursor-pointer ${
                          active
                            ? 'bg-[#1C1917] text-white border-[#1C1917]'
                            : 'bg-[#FAF8F5] text-[#1C1917] border-[#E5DFD5] hover:border-[#1C1917]'
                        }`}
                      >
                        {sz}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Quantity Stepper */}
              <div className="flex items-center justify-between gap-4 pt-2">
                <div>
                  <span className="block text-xs font-semibold text-[#1C1917]">
                    Number of Sets
                  </span>
                  <span className="text-[11px] text-[#57534E]">
                    Bulk school sets supported up to {available}
                  </span>
                </div>

                <div className="inline-flex items-center border border-[#E5DFD5] rounded-md bg-[#FAF8F5]">
                  <button
                    type="button"
                    onClick={() => setQty((q) => Math.max(1, q - 1))}
                    aria-label="Decrease quantity"
                    className="p-2.5 text-[#1C1917] hover:bg-white cursor-pointer"
                  >
                    <Minus className="w-4 h-4" />
                  </button>
                  <span className="px-4 text-sm font-mono tabular-nums font-bold">{qty}</span>
                  <button
                    type="button"
                    onClick={() => setQty((q) => Math.min(Math.max(1, available), q + 1))}
                    aria-label="Increase quantity"
                    className="p-2.5 text-[#1C1917] hover:bg-white cursor-pointer"
                  >
                    <Plus className="w-4 h-4" />
                  </button>
                </div>
              </div>

              {/* Primary Rental Bag Action + WhatsApp Direct */}
              <div className="space-y-2.5 pt-2">
                <button
                  type="button"
                  disabled={available === 0}
                  onClick={() => addToBag(costume.id, effectiveSize, qty, true)}
                  className="w-full py-3.5 px-5 bg-[#9F1239] hover:bg-[#881337] disabled:bg-[#D6CEC2] text-white text-sm font-semibold rounded-md transition-colors inline-flex items-center justify-center gap-2 cursor-pointer"
                >
                  <ShoppingBag className="w-4 h-4" />
                  Add to Rental Bag · {formatINR(costume.dailyRate * qty)} / day
                </button>

                <a
                  href={whatsappInquiryHref}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="w-full py-3 px-5 bg-[#FAF8F5] hover:bg-[#F2EFE9] border border-[#E5DFD5] text-[#1C1917] text-xs font-semibold rounded-md transition-colors inline-flex items-center justify-center gap-2"
                >
                  <MessageSquare className="w-4 h-4 text-[#15803D]" />
                  Ask Counter on WhatsApp
                </a>
              </div>

              <div className="pt-4 border-t border-[#E5DFD5] text-xs text-[#57534E] space-y-1.5">
                <p>· Free local Pune school and home delivery on rentals ₹2,000+</p>
                <p>· Steam-sanitized and minor fitting pins included before pickup</p>
                <p>· Transparent advance and balance ledger synced to Rangmanch CRM</p>
              </div>
            </div>
          </div>
        </div>

        {/* Related Costumes Strip */}
        {relatedCostumes.length > 0 && (
          <div className="mt-16 pt-10 border-t border-[#E5DFD5]">
            <h2 className="font-serif text-2xl font-semibold text-[#1C1917] mb-6">
              Pair With Matching Costumes
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-6">
              {relatedCostumes.map((rel) => (
                <Tilt3DCard key={rel.id} maxTilt={6}>
                  <Link
                    href={`/costume/${rel.id}`}
                    className="group block bg-white border border-[#E5DFD5] rounded-md overflow-hidden hover:shadow-lg transition-all"
                  >
                    <div className="relative aspect-[4/3] bg-[#F2EFE9] overflow-hidden">
                      {rel.imageUrl && (
                        <Image
                          src={rel.imageUrl}
                          alt={rel.name}
                          fill
                          sizes="(max-width: 640px) 100vw, 33vw"
                          referrerPolicy="no-referrer"
                          className="object-cover object-[50%_18%] transition-transform duration-300 ease-[cubic-bezier(0.16,1,0.3,1)] group-hover:scale-[1.08]"
                        />
                      )}
                    </div>
                    <div className="p-4">
                      <p className="text-xs text-[#57534E]">{rel.category}</p>
                      <p className="font-serif text-base font-semibold text-[#1C1917] group-hover:text-[#9F1239] mt-1 line-clamp-1">
                        {rel.name}
                      </p>
                      <p className="font-mono tabular-nums text-sm font-bold text-[#1C1917] mt-2">
                        {formatINR(rel.dailyRate)} / day
                      </p>
                    </div>
                  </Link>
                </Tilt3DCard>
              ))}
            </div>
          </div>
        )}
      </section>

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
