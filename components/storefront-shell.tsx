'use client';

import React, { useMemo, useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { AnimatePresence, motion } from 'motion/react';
import {
  Check,
  ExternalLink,
  Menu,
  MessageSquare,
  Minus,
  Plus,
  ShoppingBag,
  Trash2,
  X,
} from 'lucide-react';
import { useRentalStore } from './rental-provider';
import { SlideDrawer } from './ui-controls';
import { PartingCurtainFooter } from './scoop-motion';
import type { Customer, CustomerType, PaymentEntry, RentalOrder } from '@/lib/types';
import { buildWhatsAppUrl, formatDateShort, formatINR, renderWhatsAppTemplate } from '@/lib/whatsapp';

const FREE_DELIVERY_THRESHOLD = 2000;

function addDaysISO(daysAhead: number): string {
  const d = new Date();
  d.setDate(d.getDate() + daysAhead);
  const yyyy = d.getFullYear();
  const mm = String(d.getMonth() + 1).padStart(2, '0');
  const dd = String(d.getDate()).padStart(2, '0');
  return `${yyyy}-${mm}-${dd}`;
}

export const SIZE_GUIDE_KIDS = [
  { size: 'Kids 20', age: '3–4 yrs', height: '37–40"', chest: '21–22"', length: '20"' },
  { size: 'Kids 22', age: '4–5 yrs', height: '40–43"', chest: '22–23"', length: '22"' },
  { size: 'Kids 24', age: '5–6 yrs', height: '43–46"', chest: '24–25"', length: '24"' },
  { size: 'Kids 26', age: '6–7 yrs', height: '46–49"', chest: '25–26"', length: '26"' },
  { size: 'Kids 28', age: '7–9 yrs', height: '49–52"', chest: '27–28"', length: '28"' },
  { size: 'Kids 30', age: '8–10 yrs', height: '52–55"', chest: '28–29"', length: '30"' },
  { size: 'Kids 32', age: '10–12 yrs', height: '55–58"', chest: '30–31"', length: '32"' },
  { size: 'Kids 34', age: '11–14 yrs', height: '58–61"', chest: '32–33"', length: '34"' },
  { size: 'Kids 36', age: '13–15 yrs', height: '61–64"', chest: '34–35"', length: '36"' },
];

export const SIZE_GUIDE_ADULTS = [
  { size: 'Adult S', chest: '34–36"', waist: '28–30"', note: 'Teens and Petite Adults' },
  { size: 'Adult M', chest: '36–38"', waist: '30–32"', note: 'Standard Medium Fit' },
  { size: 'Adult L', chest: '38–40"', waist: '32–34"', note: 'Standard Large Fit' },
  { size: 'Adult XL', chest: '40–43"', waist: '34–37"', note: 'Comfort Stage Fit' },
  { size: 'Pre-Stitched', chest: 'Adjustable', waist: '26–38"', note: 'Quick-drape Nauvari Saree' },
];

export function StorefrontShell({
  children,
  onOpenSizeGuide,
}: {
  children: React.ReactNode;
  onOpenSizeGuide?: () => void;
}) {
  const pathname = usePathname();
  const {
    inventory,
    bag,
    bagOpen,
    setBagOpen,
    updateBagQty,
    removeFromBag,
    checkoutBag,
    whatsAppConfig,
    logWhatsAppMessage,
  } = useRentalStore();

  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [internalSizeGuideOpen, setInternalSizeGuideOpen] = useState(false);

  // Bag checkout state
  const [checkoutStep, setCheckoutStep] = useState<'bag' | 'checkout' | 'done'>('bag');
  const [pickupDate, setPickupDate] = useState(() => addDaysISO(1));
  const [returnDate, setReturnDate] = useState(() => addDaysISO(3));
  const [customerName, setCustomerName] = useState('');
  const [customerPhone, setCustomerPhone] = useState('');
  const [customerType, setCustomerType] = useState<CustomerType>('Individual / Parent');
  const [organization, setOrganization] = useState('');
  const [idProofType, setIdProofType] = useState<Customer['idProofType']>('Aadhaar Card');
  const [idProofLast4, setIdProofLast4] = useState('');
  const [cityArea, setCityArea] = useState('');
  const [eventOccasion, setEventOccasion] = useState('');
  const [advancePaid, setAdvancePaid] = useState('');
  const [paymentMode, setPaymentMode] = useState<PaymentEntry['mode']>('UPI');
  const [formError, setFormError] = useState('');
  const [receipt, setReceipt] = useState<{ order: RentalOrder; customer: Customer } | null>(null);

  const openSizeGuide = () => {
    if (onOpenSizeGuide) onOpenSizeGuide();
    else setInternalSizeGuideOpen(true);
  };

  const bagLines = useMemo(() => {
    return bag
      .map((entry) => {
        const costume = inventory.find((i) => i.id === entry.costumeId);
        if (!costume) return null;
        return { ...entry, costume };
      })
      .filter((x): x is NonNullable<typeof x> => Boolean(x));
  }, [bag, inventory]);

  const bagTotalUnits = useMemo(
    () => bagLines.reduce((sum, l) => sum + l.quantity, 0),
    [bagLines]
  );

  const rentalDays = useMemo(() => {
    const s = new Date(pickupDate + 'T00:00:00').getTime();
    const e = new Date(returnDate + 'T00:00:00').getTime();
    if (Number.isNaN(s) || Number.isNaN(e)) return 1;
    return Math.max(1, Math.round((e - s) / (1000 * 60 * 60 * 24)));
  }, [pickupDate, returnDate]);

  const dailySubtotal = useMemo(
    () => bagLines.reduce((sum, l) => sum + l.costume.dailyRate * l.quantity, 0),
    [bagLines]
  );

  const totalRent = dailySubtotal * rentalDays;
  const totalDeposit = useMemo(
    () => bagLines.reduce((sum, l) => sum + l.costume.depositAmount * l.quantity, 0),
    [bagLines]
  );

  const deliveryProgress = Math.min(100, Math.round((totalRent / FREE_DELIVERY_THRESHOLD) * 100));
  const amountToFreeDelivery = Math.max(0, FREE_DELIVERY_THRESHOLD - totalRent);

  const handleCloseBag = () => {
    setBagOpen(false);
    setTimeout(() => {
      if (checkoutStep === 'done') {
        setCheckoutStep('bag');
        setReceipt(null);
      }
      setFormError('');
    }, 240);
  };

  const handleCheckoutSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setFormError('');
    if (!customerName.trim()) {
      setFormError('Please enter your full name.');
      return;
    }
    const cleanDigits = customerPhone.replace(/\D/g, '');
    if (cleanDigits.length < 10) {
      setFormError('Please enter a valid 10-digit WhatsApp or mobile number.');
      return;
    }

    const parsedAdvance = advancePaid.trim() === '' ? Math.round(totalRent * 0.5) : Number(advancePaid) || 0;
    const res = checkoutBag({
      newCustomer: {
        name: customerName,
        phone: cleanDigits.slice(-10),
        type: customerType,
        organization:
          organization || (customerType === 'Individual / Parent' ? 'Individual Booking' : ''),
        idProofType,
        idProofLast4: idProofLast4 || '0000',
        cityArea: cityArea || 'Pune Counter',
      },
      pickupDate,
      expectedReturnDate: returnDate,
      advancePaid: Math.max(0, Math.min(parsedAdvance, totalRent)),
      paymentMode,
      eventOccasion: eventOccasion || 'School or Stage Performance',
    });

    if (!res.ok || !res.order || !res.customer) {
      setFormError(res.error ?? 'Could not complete reservation.');
      return;
    }

    setReceipt({ order: res.order, customer: res.customer });
    setCheckoutStep('done');
  };

  const navLinks = [
    { href: '/occasions', label: 'Occasions' },
    { href: '/new-in', label: 'New In' },
    { href: '/looks', label: 'Looks' },
    { href: '/search', label: 'Search' },
    { href: '/admin', label: 'Admin CRM' },
  ];

  return (
    <div className="min-h-screen bg-[#FAF8F5] text-[#1C1917] flex flex-col">
      {/* Strict 3-Zone Top Navigation Bar */}
      <header className="sticky top-0 z-30 bg-[#FAF8F5]/95 backdrop-blur-sm border-b border-[#E5DFD5]">
        <div className="max-w-[1280px] mx-auto px-4 sm:px-8 h-14 md:h-16 flex items-center justify-between gap-4 md:gap-8">
          {/* Zone 1: Single-line Brand Wordmark */}
          <Link
            href="/"
            className="font-serif text-[18px] sm:text-[21px] font-semibold tracking-tight text-[#1C1917] whitespace-nowrap shrink-0"
          >
            Rangmanch Costume House
          </Link>

          {/* Zone 2: 5 Concise Single-Line Nav Links */}
          <nav
            aria-label="Primary navigation"
            className="hidden md:flex items-center gap-7 text-sm font-medium text-[#57534E]"
          >
            {navLinks.map((link) => {
              const active =
                link.href !== '/#catalog' &&
                (pathname === link.href || pathname?.startsWith(`${link.href}/`));
              return (
                <Link
                  key={link.href}
                  href={link.href}
                  className={`transition-colors whitespace-nowrap shrink-0 py-1 border-b ${
                    active
                      ? 'text-[#9F1239] border-[#9F1239] font-semibold'
                      : 'border-transparent hover:text-[#1C1917] hover:border-[#9F1239]'
                  }`}
                >
                  {link.label}
                </Link>
              );
            })}
          </nav>

          {/* Zone 3: 1 Primary Action (Rental Bag) + Mobile Menu Toggle */}
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => {
                setCheckoutStep('bag');
                setBagOpen(true);
              }}
              className="inline-flex items-center justify-center gap-2 px-3.5 sm:px-4 py-2 text-xs sm:text-sm font-semibold text-white bg-[#9F1239] hover:bg-[#881337] rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <ShoppingBag className="w-4 h-4" />
              <span>Bag</span>
              <span className="font-mono tabular-nums">({bagTotalUnits})</span>
            </button>

            <button
              type="button"
              onClick={() => setMobileNavOpen((prev) => !prev)}
              aria-label="Toggle navigation menu"
              className="md:hidden p-2 -mr-1 text-[#1C1917] hover:bg-[#F2EFE9] rounded-md transition-colors cursor-pointer"
            >
              {mobileNavOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>
        </div>

        <AnimatePresence>
          {mobileNavOpen && (
            <motion.div
              initial={{ opacity: 0, y: -8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={{ duration: 0.16, ease: [0.16, 1, 0.3, 1] }}
              className="md:hidden bg-white border-b border-[#E5DFD5] px-4 py-3 space-y-0.5 shadow-md"
            >
              <Link
                href="/"
                onClick={() => setMobileNavOpen(false)}
                className="block py-2.5 text-sm font-medium text-[#1C1917] border-b border-[#F2EFE9]"
              >
                Home Storefront
              </Link>
              <Link
                href="/occasions"
                onClick={() => setMobileNavOpen(false)}
                className="block py-2.5 text-sm font-medium text-[#1C1917] border-b border-[#F2EFE9]"
              >
                Rent by Occasion (Wedding and Festive)
              </Link>
              <Link
                href="/new-in"
                onClick={() => setMobileNavOpen(false)}
                className="block py-2.5 text-sm font-medium text-[#1C1917] border-b border-[#F2EFE9]"
              >
                New In (Swinging Hangers)
              </Link>
              <Link
                href="/looks"
                onClick={() => setMobileNavOpen(false)}
                className="block py-2.5 text-sm font-medium text-[#1C1917] border-b border-[#F2EFE9]"
              >
                Coordinated Stage Looks
              </Link>
              <Link
                href="/search"
                onClick={() => setMobileNavOpen(false)}
                className="block py-2.5 text-sm font-medium text-[#1C1917] border-b border-[#F2EFE9]"
              >
                Live Search
              </Link>
              <button
                type="button"
                onClick={() => {
                  setMobileNavOpen(false);
                  openSizeGuide();
                }}
                className="w-full text-left py-2.5 text-sm font-medium text-[#1C1917] border-b border-[#F2EFE9] cursor-pointer"
              >
                Kids and Adult Size Guide
              </button>
              <Link
                href="/admin"
                onClick={() => setMobileNavOpen(false)}
                className="block py-2.5 text-sm font-semibold text-[#9F1239]"
              >
                Open Admin CRM Panel
              </Link>
            </motion.div>
          )}
        </AnimatePresence>
      </header>

      <main className="flex-1">{children}</main>

      <PartingCurtainFooter onOpenSizeGuide={openSizeGuide} />

      {/* ==================================================================== */}
      {/* SCOOP-STYLE SIDE RENTAL BAG DRAWER WITH FREE-DELIVERY METER          */}
      {/* ==================================================================== */}
      <SlideDrawer
        open={bagOpen}
        onClose={handleCloseBag}
        title={
          checkoutStep === 'done'
            ? 'Booking Confirmed'
            : checkoutStep === 'checkout'
            ? 'Reserve Rental Bag'
            : `Rental Bag (${bagTotalUnits})`
        }
        subtitle={
          checkoutStep === 'done'
            ? 'Synced directly to Rangmanch Admin CRM and ready for WhatsApp receipt.'
            : checkoutStep === 'checkout'
            ? 'Enter pickup dates and contact details to lock live counter stock.'
            : 'Adjust sizes or quantities and unlock free local school delivery.'
        }
        widthClass="max-w-lg"
      >
        {checkoutStep === 'done' && receipt ? (
          <div className="space-y-5">
            <div className="bg-white border border-[#E5DFD5] rounded-md p-5">
              <div className="flex items-center gap-2 text-[#15803D] text-sm font-semibold">
                <Check className="w-4 h-4" />
                <span>Booking {receipt.order.bookingCode} Created</span>
              </div>
              <p className="text-xs text-[#57534E] mt-1">
                {receipt.customer.name} · {receipt.customer.organization}
              </p>

              <div className="mt-4 pt-3 border-t border-dashed border-[#D6CEC2] space-y-2 text-xs">
                {receipt.order.items.map((line, i) => (
                  <div key={`${line.costumeId}-${i}`} className="flex justify-between gap-2">
                    <span className="text-[#1C1917]">
                      {line.quantity}× {line.costumeName} ({line.size})
                    </span>
                    <span className="font-mono tabular-nums text-[#57534E] shrink-0">
                      {formatINR(line.dailyRate * line.quantity * receipt.order.rentalDays)}
                    </span>
                  </div>
                ))}
              </div>

              <div className="mt-4 pt-3 border-t border-[#E5DFD5] grid grid-cols-2 gap-3 text-xs">
                <div>
                  <span className="text-[#57534E] block">Pickup / Return</span>
                  <span className="font-medium text-[#1C1917] font-mono tabular-nums">
                    {formatDateShort(receipt.order.pickupDate)} →{' '}
                    {formatDateShort(receipt.order.expectedReturnDate)}
                  </span>
                </div>
                <div className="text-right">
                  <span className="text-[#57534E] block">Balance Due</span>
                  <span className="font-mono tabular-nums font-bold text-[#9F1239]">
                    {formatINR(Math.max(0, receipt.order.totalRent - receipt.order.advancePaid))}
                  </span>
                </div>
              </div>
            </div>

            {(() => {
              const msg = renderWhatsAppTemplate(
                'booking',
                whatsAppConfig,
                receipt.customer,
                receipt.order
              );
              const href = buildWhatsAppUrl(receipt.customer.phone, msg);
              return (
                <a
                  href={href}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={() =>
                    logWhatsAppMessage({
                      customerId: receipt.customer.id,
                      customerName: receipt.customer.name,
                      phone: receipt.customer.phone,
                      bookingCode: receipt.order.bookingCode,
                      templateKey: 'booking',
                      messagePreview: msg,
                      channel: 'WhatsApp Web',
                    })
                  }
                  className="w-full py-3 px-4 bg-[#15803D] hover:bg-[#166534] text-white text-sm font-semibold rounded-md transition-colors flex items-center justify-center gap-2"
                >
                  <MessageSquare className="w-4 h-4" />
                  Send Confirmation on WhatsApp
                  <ExternalLink className="w-3.5 h-3.5" />
                </a>
              );
            })()}

            <div className="flex items-center justify-between gap-3 pt-2">
              <Link
                href="/admin"
                onClick={handleCloseBag}
                className="text-xs font-semibold text-[#9F1239] hover:underline"
              >
                View in Admin CRM
              </Link>
              <button
                type="button"
                onClick={handleCloseBag}
                className="px-4 py-2 text-xs font-semibold text-[#1C1917] bg-white border border-[#E5DFD5] rounded-md cursor-pointer"
              >
                Continue Browsing
              </button>
            </div>
          </div>
        ) : bagLines.length === 0 ? (
          <div className="py-12 text-center space-y-4">
            <div className="w-12 h-12 mx-auto rounded-full bg-[#F2EFE9] border border-[#E5DFD5] flex items-center justify-center text-[#57534E]">
              <ShoppingBag className="w-5 h-5" />
            </div>
            <div>
              <p className="font-serif text-lg font-semibold text-[#1C1917]">
                Your rental bag is empty
              </p>
              <p className="text-xs text-[#57534E] mt-1 max-w-xs mx-auto leading-relaxed">
                Explore kids mythological sets, swinging new arrivals, or coordinated stage looks to
                build your booking.
              </p>
            </div>
            <div className="flex items-center justify-center gap-2.5 pt-2">
              <Link
                href="/new-in"
                onClick={() => setBagOpen(false)}
                className="px-4 py-2 text-xs font-semibold bg-[#9F1239] text-white rounded-md"
              >
                Browse New In
              </Link>
              <Link
                href="/looks"
                onClick={() => setBagOpen(false)}
                className="px-4 py-2 text-xs font-semibold bg-white border border-[#E5DFD5] text-[#1C1917] rounded-md"
              >
                Explore Looks
              </Link>
            </div>
          </div>
        ) : checkoutStep === 'bag' ? (
          <div className="space-y-5">
            {/* Free Local Delivery Progress Meter */}
            <div className="bg-white border border-[#E5DFD5] rounded-md p-4">
              <div className="flex items-center justify-between gap-2 text-xs">
                <span className="font-medium text-[#1C1917]">
                  {amountToFreeDelivery === 0
                    ? 'Free Pune School and Home Delivery Unlocked'
                    : `Add ${formatINR(amountToFreeDelivery)} more for Free Local Delivery`}
                </span>
                <span className="font-mono tabular-nums font-semibold text-[#9F1239]">
                  {deliveryProgress}%
                </span>
              </div>
              <div className="mt-2.5 h-2 w-full bg-[#F2EFE9] rounded-full overflow-hidden">
                <motion.div
                  initial={false}
                  animate={{ width: `${deliveryProgress}%` }}
                  transition={{ duration: 0.4, ease: [0.16, 1, 0.3, 1] }}
                  className={`h-full rounded-full ${
                    amountToFreeDelivery === 0 ? 'bg-[#15803D]' : 'bg-[#9F1239]'
                  }`}
                />
              </div>
              <p className="text-[11px] text-[#57534E] mt-2">
                Calculated for {rentalDays} rental day{rentalDays === 1 ? '' : 's'} · Free delivery
                on orders ₹2,000+
              </p>
            </div>

            {/* Rental Dates Quick Selector */}
            <div className="grid grid-cols-2 gap-3 bg-white border border-[#E5DFD5] rounded-md p-3.5">
              <div>
                <label className="block text-[11px] font-medium text-[#57534E] mb-1">
                  Pickup Date
                </label>
                <input
                  type="date"
                  value={pickupDate}
                  onChange={(e) => setPickupDate(e.target.value)}
                  className="w-full px-2.5 py-1.5 text-xs font-mono bg-[#FAF8F5] border border-[#E5DFD5] rounded-sm text-[#1C1917]"
                />
              </div>
              <div>
                <label className="block text-[11px] font-medium text-[#57534E] mb-1">
                  Return Date ({rentalDays}d)
                </label>
                <input
                  type="date"
                  value={returnDate}
                  min={pickupDate}
                  onChange={(e) => setReturnDate(e.target.value)}
                  className="w-full px-2.5 py-1.5 text-xs font-mono bg-[#FAF8F5] border border-[#E5DFD5] rounded-sm text-[#1C1917]"
                />
              </div>
            </div>

            {/* Bag Items List */}
            <div className="space-y-3">
              {bagLines.map((line) => (
                <div
                  key={line.key}
                  className="bg-white border border-[#E5DFD5] rounded-md p-3 flex gap-3"
                >
                  <div className="relative w-16 h-20 rounded-t-full rounded-b-sm overflow-hidden bg-[#F2EFE9] border border-[#E5DFD5] shrink-0">
                    {line.costume.imageUrl && (
                      <Image
                        src={line.costume.imageUrl}
                        alt={line.costume.name}
                        fill
                        sizes="64px"
                        referrerPolicy="no-referrer"
                        className="object-cover object-[50%_18%]"
                      />
                    )}
                  </div>

                  <div className="flex-1 min-w-0 flex flex-col justify-between">
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <Link
                          href={`/costume/${line.costume.id}`}
                          onClick={() => setBagOpen(false)}
                          className="text-sm font-semibold text-[#1C1917] hover:text-[#9F1239] line-clamp-1"
                        >
                          {line.costume.name}
                        </Link>
                        <p className="text-[11px] text-[#57534E] mt-0.5">Size: {line.size}</p>
                      </div>
                      <button
                        type="button"
                        onClick={() => removeFromBag(line.key)}
                        aria-label="Remove item"
                        className="p-1 text-[#A8A29E] hover:text-[#B91C1C] transition-colors cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>

                    <div className="mt-2 flex items-center justify-between gap-2">
                      <div className="inline-flex items-center border border-[#E5DFD5] rounded-sm bg-[#FAF8F5]">
                        <button
                          type="button"
                          onClick={() => updateBagQty(line.key, -1)}
                          aria-label="Decrease quantity"
                          className="p-1.5 text-[#1C1917] hover:bg-white cursor-pointer"
                        >
                          <Minus className="w-3 h-3" />
                        </button>
                        <span className="px-2.5 text-xs font-mono tabular-nums font-semibold">
                          {line.quantity}
                        </span>
                        <button
                          type="button"
                          onClick={() => updateBagQty(line.key, 1)}
                          aria-label="Increase quantity"
                          className="p-1.5 text-[#1C1917] hover:bg-white cursor-pointer"
                        >
                          <Plus className="w-3 h-3" />
                        </button>
                      </div>

                      <span className="font-mono tabular-nums text-sm font-bold text-[#1C1917]">
                        {formatINR(line.costume.dailyRate * line.quantity * rentalDays)}
                      </span>
                    </div>
                  </div>
                </div>
              ))}
            </div>

            {/* Totals & Checkout CTA */}
            <div className="bg-white border border-[#E5DFD5] rounded-md p-4 space-y-2 text-xs">
              <div className="flex justify-between">
                <span className="text-[#57534E]">
                  Total Rent ({bagTotalUnits} sets × {rentalDays}d)
                </span>
                <span className="font-mono tabular-nums font-semibold text-[#1C1917]">
                  {formatINR(totalRent)}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-[#57534E]">Refundable Security Deposit</span>
                <span className="font-mono tabular-nums text-[#57534E]">
                  {formatINR(totalDeposit)}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-[#57534E]">Local Delivery</span>
                <span className="font-semibold text-[#15803D]">
                  {amountToFreeDelivery === 0 ? 'FREE' : 'Counter Pickup'}
                </span>
              </div>
            </div>

            <button
              type="button"
              onClick={() => {
                setAdvancePaid(String(Math.round(totalRent * 0.5)));
                setCheckoutStep('checkout');
              }}
              className="w-full py-3 px-4 bg-[#9F1239] hover:bg-[#881337] text-white text-sm font-semibold rounded-md transition-colors cursor-pointer"
            >
              Proceed to Reserve ({formatINR(totalRent)})
            </button>
          </div>
        ) : (
          <form onSubmit={handleCheckoutSubmit} className="space-y-4">
            <div className="bg-white border border-[#E5DFD5] rounded-md p-3.5 flex items-center justify-between text-xs">
              <div>
                <p className="font-semibold text-[#1C1917]">
                  {bagTotalUnits} Costume{bagTotalUnits === 1 ? '' : 's'} · {rentalDays} Day
                  {rentalDays === 1 ? '' : 's'}
                </p>
                <p className="text-[#57534E] font-mono tabular-nums">
                  {formatDateShort(pickupDate)} → {formatDateShort(returnDate)}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setCheckoutStep('bag')}
                className="text-[#9F1239] font-semibold hover:underline cursor-pointer"
              >
                Edit Bag
              </button>
            </div>

            {formError && (
              <div className="p-3 bg-[#FEF2F2] border border-[#FECACA] text-[#B91C1C] text-xs rounded-md">
                {formError}
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium text-[#57534E] mb-1">Full Name *</label>
                <input
                  type="text"
                  required
                  value={customerName}
                  onChange={(e) => setCustomerName(e.target.value)}
                  placeholder="e.g. Ananya Kulkarni"
                  className="w-full px-3 py-2 text-sm bg-white border border-[#E5DFD5] rounded-md"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#57534E] mb-1">
                  WhatsApp Number *
                </label>
                <input
                  type="tel"
                  required
                  value={customerPhone}
                  onChange={(e) => setCustomerPhone(e.target.value)}
                  placeholder="10-digit mobile"
                  className="w-full px-3 py-2 text-sm bg-white border border-[#E5DFD5] rounded-md font-mono"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium text-[#57534E] mb-1">
                  Customer Category
                </label>
                <select
                  value={customerType}
                  onChange={(e) => setCustomerType(e.target.value as CustomerType)}
                  className="w-full px-3 py-2 text-sm bg-white border border-[#E5DFD5] rounded-md"
                >
                  <option value="Individual / Parent">Individual / Parent</option>
                  <option value="School / Institution">School / Institution</option>
                  <option value="Dance Academy / Theatre">Dance Academy / Theatre</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium text-[#57534E] mb-1">
                  School or Academy Name
                </label>
                <input
                  type="text"
                  value={organization}
                  onChange={(e) => setOrganization(e.target.value)}
                  placeholder="Optional school / group"
                  className="w-full px-3 py-2 text-sm bg-white border border-[#E5DFD5] rounded-md"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium text-[#57534E] mb-1">ID Proof</label>
                <select
                  value={idProofType}
                  onChange={(e) => setIdProofType(e.target.value as Customer['idProofType'])}
                  className="w-full px-3 py-2 text-sm bg-white border border-[#E5DFD5] rounded-md"
                >
                  <option value="Aadhaar Card">Aadhaar Card</option>
                  <option value="School ID">School ID</option>
                  <option value="Driving License">Driving License</option>
                  <option value="PAN Card">PAN Card</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium text-[#57534E] mb-1">
                  Last 4 Digits
                </label>
                <input
                  type="text"
                  maxLength={4}
                  value={idProofLast4}
                  onChange={(e) => setIdProofLast4(e.target.value)}
                  placeholder="4821"
                  className="w-full px-3 py-2 text-sm bg-white border border-[#E5DFD5] rounded-md font-mono"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium text-[#57534E] mb-1">
                  City / Area
                </label>
                <input
                  type="text"
                  value={cityArea}
                  onChange={(e) => setCityArea(e.target.value)}
                  placeholder="Kothrud, Pune"
                  className="w-full px-3 py-2 text-sm bg-white border border-[#E5DFD5] rounded-md"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#57534E] mb-1">Occasion</label>
                <input
                  type="text"
                  value={eventOccasion}
                  onChange={(e) => setEventOccasion(e.target.value)}
                  placeholder="Annual Day / Drama"
                  className="w-full px-3 py-2 text-sm bg-white border border-[#E5DFD5] rounded-md"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium text-[#57534E] mb-1">
                  Advance Paid (₹)
                </label>
                <input
                  type="number"
                  min={0}
                  max={totalRent}
                  value={advancePaid}
                  onChange={(e) => setAdvancePaid(e.target.value)}
                  className="w-full px-3 py-2 text-sm bg-white border border-[#E5DFD5] rounded-md font-mono tabular-nums"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#57534E] mb-1">
                  Payment Mode
                </label>
                <select
                  value={paymentMode}
                  onChange={(e) => setPaymentMode(e.target.value as PaymentEntry['mode'])}
                  className="w-full px-3 py-2 text-sm bg-white border border-[#E5DFD5] rounded-md"
                >
                  <option value="UPI">UPI</option>
                  <option value="Cash">Cash</option>
                  <option value="Card">Card</option>
                  <option value="Bank Transfer">Bank Transfer</option>
                </select>
              </div>
            </div>

            <button
              type="submit"
              className="w-full py-3 px-4 bg-[#9F1239] hover:bg-[#881337] text-white text-sm font-semibold rounded-md transition-colors cursor-pointer"
            >
              Confirm Booking and Sync to CRM
            </button>
          </form>
        )}
      </SlideDrawer>

      {/* Built-in Size Guide Drawer for inner routes */}
      <SlideDrawer
        open={internalSizeGuideOpen}
        onClose={() => setInternalSizeGuideOpen(false)}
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
    </div>
  );
}
