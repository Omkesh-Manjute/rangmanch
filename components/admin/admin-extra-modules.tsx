'use client';

import React, { useMemo, useState } from 'react';
import { Check, Download, Plus, Trash2 } from 'lucide-react';
import type { Customer, InventoryItem, RentalOrder } from '@/lib/types';
import { formatDateShort, formatINR } from '@/lib/whatsapp';

/* ============================================================================
 * 1. REPORTS, EARNINGS & GST TAX LEDGER VIEW
 * ============================================================================ */
interface AdminReportsViewProps {
  orders: RentalOrder[];
  inventory: InventoryItem[];
  getCustomerById: (id: string) => Customer | undefined;
}

export function AdminReportsView({ orders, inventory, getCustomerById }: AdminReportsViewProps) {
  const [gstRate, setGstRate] = useState(12);

  const summary = useMemo(() => {
    const grossRent = orders.reduce((s, o) => s + o.totalRent, 0);
    const collected = orders.reduce((s, o) => s + o.advancePaid, 0);
    const pending = Math.max(0, grossRent - collected);
    const totalDeposits = orders.reduce((s, o) => s + o.securityDeposit, 0);
    const taxableBase = Math.round(grossRent / (1 + gstRate / 100));
    const gstAmount = grossRent - taxableBase;
    return { grossRent, collected, pending, totalDeposits, taxableBase, gstAmount };
  }, [orders, gstRate]);

  const categoryBreakdown = useMemo(() => {
    const map = new Map<string, { category: string; orders: number; units: number; revenue: number }>();
    orders.forEach((ord) => {
      ord.items.forEach((line) => {
        const inv = inventory.find((i) => i.id === line.costumeId);
        const cat = inv?.category ?? 'Other';
        const cur = map.get(cat) ?? { category: cat, orders: 0, units: 0, revenue: 0 };
        cur.orders += 1;
        cur.units += line.quantity;
        cur.revenue += line.dailyRate * line.quantity * ord.rentalDays;
        map.set(cat, cur);
      });
    });
    return Array.from(map.values()).sort((a, b) => b.revenue - a.revenue);
  }, [orders, inventory]);

  const handleExportCsv = () => {
    const headers = [
      'Booking Code',
      'Customer',
      'Organization',
      'Pickup Date',
      'Return Due',
      'Status',
      'Total Rent (INR)',
      'Advance Paid (INR)',
      'Balance Due (INR)',
      'Security Deposit (INR)',
    ];
    const rows = orders.map((o) => {
      const c = getCustomerById(o.customerId);
      const bal = Math.max(0, o.totalRent - o.advancePaid);
      return [
        o.bookingCode,
        `"${(c?.name ?? 'Unknown').replace(/"/g, '""')}"`,
        `"${(c?.organization ?? '').replace(/"/g, '""')}"`,
        o.pickupDate,
        o.expectedReturnDate,
        o.status,
        o.totalRent,
        o.advancePaid,
        bal,
        o.securityDeposit,
      ].join(',');
    });
    const csv = [headers.join(','), ...rows].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `rangmanch-rental-report-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-6">
      {/* Top Action Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <label htmlFor="gst-rate-select" className="text-xs font-medium text-slate-600">
            GST Rental Slab
          </label>
          <select
            id="gst-rate-select"
            value={gstRate}
            onChange={(e) => setGstRate(Number(e.target.value))}
            className="h-9 px-3 text-xs font-medium bg-white border border-slate-200 rounded-md text-slate-800 focus:outline-none focus:border-[#1565C0] cursor-pointer"
          >
            <option value={5}>5% GST (Apparel Economy)</option>
            <option value={12}>12% GST (Standard Costume Rental)</option>
            <option value={18}>18% GST (Commercial Event Services)</option>
          </select>
        </div>

        <button
          type="button"
          onClick={handleExportCsv}
          className="px-4 py-2 text-xs font-semibold text-white bg-[#1565C0] hover:bg-[#0D47A1] rounded-lg inline-flex items-center gap-2 transition-colors cursor-pointer whitespace-nowrap"
        >
          <Download className="w-4 h-4" />
          Export Ledger CSV
        </button>
      </div>

      {/* 4 Financial Summary Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <div className="bg-white rounded-xl border border-slate-200 p-5">
          <p className="text-xs font-medium text-slate-500">Gross Rental Billing</p>
          <p className="mt-2 font-mono tabular-nums text-2xl font-bold text-slate-900">
            {formatINR(summary.grossRent)}
          </p>
          <p className="mt-1 text-xs text-slate-500">Across {orders.length} bookings</p>
        </div>
        <div className="bg-white rounded-xl border border-slate-200 p-5">
          <p className="text-xs font-medium text-slate-500">Taxable Value (Excl. GST)</p>
          <p className="mt-2 font-mono tabular-nums text-2xl font-bold text-slate-900">
            {formatINR(summary.taxableBase)}
          </p>
          <p className="mt-1 text-xs text-[#1565C0] font-mono tabular-nums">
            GST ({gstRate}%): {formatINR(summary.gstAmount)}
          </p>
        </div>
        <div className="bg-white rounded-xl border border-slate-200 p-5">
          <p className="text-xs font-medium text-slate-500">Cash and UPI Collected</p>
          <p className="mt-2 font-mono tabular-nums text-2xl font-bold text-emerald-700">
            {formatINR(summary.collected)}
          </p>
          <p className="mt-1 text-xs text-amber-700 font-mono tabular-nums">
            Pending: {formatINR(summary.pending)}
          </p>
        </div>
        <div className="bg-white rounded-xl border border-slate-200 p-5">
          <p className="text-xs font-medium text-slate-500">Refundable Security Held</p>
          <p className="mt-2 font-mono tabular-nums text-2xl font-bold text-slate-900">
            {formatINR(summary.totalDeposits)}
          </p>
          <p className="mt-1 text-xs text-slate-500">Returned upon inspection</p>
        </div>
      </div>

      {/* Category Revenue Table */}
      <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-200">
          <h3 className="text-sm font-semibold text-slate-900">Category Revenue Performance</h3>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[600px] text-left border-collapse">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 text-xs font-semibold text-slate-600">
                <th className="py-3 px-5">Category</th>
                <th className="py-3 px-5 text-right">Line Bookings</th>
                <th className="py-3 px-5 text-right">Total Sets Rented</th>
                <th className="py-3 px-5 text-right">Revenue</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-sm">
              {categoryBreakdown.map((row) => (
                <tr key={row.category} className="hover:bg-slate-50/70">
                  <td className="py-3 px-5 font-medium text-slate-900">{row.category}</td>
                  <td className="py-3 px-5 text-right font-mono tabular-nums text-slate-600">
                    {row.orders}
                  </td>
                  <td className="py-3 px-5 text-right font-mono tabular-nums text-slate-600">
                    {row.units}
                  </td>
                  <td className="py-3 px-5 text-right font-mono tabular-nums font-semibold text-slate-900">
                    {formatINR(row.revenue)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* GST Invoice Summary Table */}
      <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-200">
          <h3 className="text-sm font-semibold text-slate-900">
            Invoice and GST Tax Ledger (CGST {gstRate / 2}% + SGST {gstRate / 2}%)
          </h3>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[780px] text-left border-collapse">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 text-xs font-semibold text-slate-600">
                <th className="py-3 px-5">Invoice Ref</th>
                <th className="py-3 px-5">Customer</th>
                <th className="py-3 px-5">Date</th>
                <th className="py-3 px-5 text-right">Taxable</th>
                <th className="py-3 px-5 text-right">CGST</th>
                <th className="py-3 px-5 text-right">SGST</th>
                <th className="py-3 px-5 text-right">Invoice Total</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-xs">
              {orders.map((ord) => {
                const cust = getCustomerById(ord.customerId);
                const base = Math.round(ord.totalRent / (1 + gstRate / 100));
                const tax = ord.totalRent - base;
                const halfTax = Math.round(tax / 2);
                return (
                  <tr key={ord.id} className="hover:bg-slate-50/70">
                    <td className="py-3 px-5 font-mono tabular-nums font-semibold text-slate-900">
                      INV-{ord.bookingCode}
                    </td>
                    <td className="py-3 px-5 font-medium text-slate-800">
                      {cust?.name ?? 'Customer'}
                    </td>
                    <td className="py-3 px-5 font-mono tabular-nums text-slate-500">
                      {formatDateShort(ord.pickupDate)}
                    </td>
                    <td className="py-3 px-5 text-right font-mono tabular-nums text-slate-700">
                      {formatINR(base)}
                    </td>
                    <td className="py-3 px-5 text-right font-mono tabular-nums text-slate-600">
                      {formatINR(halfTax)}
                    </td>
                    <td className="py-3 px-5 text-right font-mono tabular-nums text-slate-600">
                      {formatINR(tax - halfTax)}
                    </td>
                    <td className="py-3 px-5 text-right font-mono tabular-nums font-semibold text-slate-900">
                      {formatINR(ord.totalRent)}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

/* ============================================================================
 * 2. PROMOTIONS & MULTI-DAY DISCOUNTS MANAGER
 * ============================================================================ */
interface PromoOffer {
  id: string;
  code: string;
  title: string;
  discountType: 'percent' | 'flat';
  value: number;
  minOrder: number;
  active: boolean;
  usageCount: number;
}

const PROMO_STORAGE_KEY = 'rangmanch_admin_promos_v1';

const DEFAULT_PROMOS: PromoOffer[] = [
  {
    id: 'pr-1',
    code: 'SCHOOL15',
    title: 'School Annual Day Bulk Booking (10+ Sets)',
    discountType: 'percent',
    value: 15,
    minOrder: 3000,
    active: true,
    usageCount: 19,
  },
  {
    id: 'pr-2',
    code: 'WEDDING10',
    title: 'Marriage and Reception Family Pack',
    discountType: 'percent',
    value: 10,
    minOrder: 5000,
    active: true,
    usageCount: 12,
  },
  {
    id: 'pr-3',
    code: 'VACATION15',
    title: '7-Day Destination Wedding Vacation Rate',
    discountType: 'percent',
    value: 15,
    minOrder: 4000,
    active: true,
    usageCount: 8,
  },
  {
    id: 'pr-4',
    code: 'FESTIVE500',
    title: 'Navratri and Diwali Flat Discount',
    discountType: 'flat',
    value: 500,
    minOrder: 2500,
    active: false,
    usageCount: 6,
  },
];

export function AdminPromotionsView() {
  const [promos, setPromos] = useState<PromoOffer[]>(() => {
    if (typeof window === 'undefined') return DEFAULT_PROMOS;
    try {
      const saved = window.localStorage.getItem(PROMO_STORAGE_KEY);
      if (saved) return JSON.parse(saved) as PromoOffer[];
    } catch {
      // ignore
    }
    return DEFAULT_PROMOS;
  });
  const [code, setCode] = useState('');
  const [title, setTitle] = useState('');
  const [discountType, setDiscountType] = useState<'percent' | 'flat'>('percent');
  const [value, setValue] = useState('10');
  const [minOrder, setMinOrder] = useState('2000');

  const persist = (next: PromoOffer[]) => {
    setPromos(next);
    try {
      window.localStorage.setItem(PROMO_STORAGE_KEY, JSON.stringify(next));
    } catch {
      // ignore
    }
  };

  const handleAddPromo = (e: React.FormEvent) => {
    e.preventDefault();
    if (!code.trim() || !title.trim()) return;
    const item: PromoOffer = {
      id: `pr-${Date.now()}`,
      code: code.trim().toUpperCase(),
      title: title.trim(),
      discountType,
      value: Math.max(1, Number(value) || 10),
      minOrder: Math.max(0, Number(minOrder) || 0),
      active: true,
      usageCount: 0,
    };
    persist([item, ...promos]);
    setCode('');
    setTitle('');
    setValue('10');
    setMinOrder('2000');
  };

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Create Offer Form */}
        <form
          onSubmit={handleAddPromo}
          className="lg:col-span-4 bg-white rounded-xl border border-slate-200 p-5 space-y-4"
        >
          <div>
            <h3 className="text-sm font-semibold text-slate-900">Create Promo Offer</h3>
            <p className="text-xs text-slate-500 mt-0.5">
              Offer seasonal codes for schools, weddings, and festive events.
            </p>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">Coupon Code</label>
            <input
              type="text"
              required
              value={code}
              onChange={(e) => setCode(e.target.value)}
              placeholder="e.g. HALDI20"
              className="w-full h-10 px-3 bg-white border border-slate-200 rounded-lg text-sm uppercase font-mono focus:outline-none focus:border-[#1565C0]"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">Offer Title</label>
            <input
              type="text"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Haldi Mehendi Group Offer"
              className="w-full h-10 px-3 bg-white border border-slate-200 rounded-lg text-sm focus:outline-none focus:border-[#1565C0]"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Type</label>
              <select
                value={discountType}
                onChange={(e) => setDiscountType(e.target.value as 'percent' | 'flat')}
                className="w-full h-10 px-3 bg-white border border-slate-200 rounded-lg text-sm focus:outline-none focus:border-[#1565C0]"
              >
                <option value="percent">Percent (%)</option>
                <option value="flat">Flat (₹)</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Value</label>
              <input
                type="number"
                min={1}
                required
                value={value}
                onChange={(e) => setValue(e.target.value)}
                className="w-full h-10 px-3 bg-white border border-slate-200 rounded-lg text-sm font-mono focus:outline-none focus:border-[#1565C0]"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">
              Minimum Order (₹)
            </label>
            <input
              type="number"
              min={0}
              value={minOrder}
              onChange={(e) => setMinOrder(e.target.value)}
              className="w-full h-10 px-3 bg-white border border-slate-200 rounded-lg text-sm font-mono focus:outline-none focus:border-[#1565C0]"
            />
          </div>

          <button
            type="submit"
            className="w-full h-10 text-xs font-semibold text-white bg-[#1565C0] hover:bg-[#0D47A1] rounded-lg inline-flex items-center justify-center gap-1.5 cursor-pointer transition-colors"
          >
            <Plus className="w-4 h-4" />
            Save Promotion
          </button>
        </form>

        {/* Active Promos Table */}
        <div className="lg:col-span-8 bg-white rounded-xl border border-slate-200 overflow-hidden">
          <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between">
            <h3 className="text-sm font-semibold text-slate-900">
              Active Campaigns and Multi-Day Discounts ({promos.length})
            </h3>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full min-w-[600px] text-left border-collapse">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-xs font-semibold text-slate-600">
                  <th className="py-3 px-4">Code</th>
                  <th className="py-3 px-4">Campaign</th>
                  <th className="py-3 px-4 text-right">Benefit</th>
                  <th className="py-3 px-4 text-right">Used</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-4 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-xs">
                {promos.map((p) => (
                  <tr key={p.id} className="hover:bg-slate-50/70">
                    <td className="py-3.5 px-4 font-mono font-bold text-[#1565C0] whitespace-nowrap">
                      {p.code}
                    </td>
                    <td className="py-3.5 px-4">
                      <p className="font-medium text-slate-900">{p.title}</p>
                      <p className="text-[11px] text-slate-500 mt-0.5 font-mono tabular-nums">
                        Min order {formatINR(p.minOrder)}
                      </p>
                    </td>
                    <td className="py-3.5 px-4 text-right font-mono tabular-nums font-semibold text-slate-900 whitespace-nowrap">
                      {p.discountType === 'percent' ? `${p.value}% OFF` : `${formatINR(p.value)} OFF`}
                    </td>
                    <td className="py-3.5 px-4 text-right font-mono tabular-nums text-slate-600">
                      {p.usageCount}
                    </td>
                    <td className="py-3.5 px-4 whitespace-nowrap">
                      <button
                        type="button"
                        onClick={() =>
                          persist(
                            promos.map((item) =>
                              item.id === p.id ? { ...item, active: !item.active } : item
                            )
                          )
                        }
                        className={`text-xs font-semibold cursor-pointer ${
                          p.active ? 'text-emerald-700' : 'text-slate-400'
                        }`}
                      >
                        {p.active ? 'Active' : 'Paused'}
                      </button>
                    </td>
                    <td className="py-3.5 px-4 text-right whitespace-nowrap">
                      <button
                        type="button"
                        aria-label={`Delete ${p.code}`}
                        onClick={() => persist(promos.filter((item) => item.id !== p.id))}
                        className="p-1.5 text-slate-400 hover:text-red-600 rounded cursor-pointer"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
}

/* ============================================================================
 * 3. SHIPPING, PICKUP ZONES & SECURITY DEPOSIT SETTINGS
 * ============================================================================ */
const OPS_STORAGE_KEY = 'rangmanch_admin_ops_v1';

interface OpsConfig {
  freeDeliveryThreshold: number;
  localDeliveryFee: number;
  expressSameDayFee: number;
  lateReturnDailyFee: number;
  defaultDepositPercent: number;
  alterationHours: number;
  gstNumber: string;
  pickupAddress: string;
}

const DEFAULT_OPS: OpsConfig = {
  freeDeliveryThreshold: 2000,
  localDeliveryFee: 150,
  expressSameDayFee: 350,
  lateReturnDailyFee: 250,
  defaultDepositPercent: 50,
  alterationHours: 24,
  gstNumber: '27AABCR4821M1Z4',
  pickupAddress: 'Rangmanch Costume House, Linking Road, Pune 411004',
};

export function AdminShippingTaxView() {
  const [config, setConfig] = useState<OpsConfig>(() => {
    if (typeof window === 'undefined') return DEFAULT_OPS;
    try {
      const saved = window.localStorage.getItem(OPS_STORAGE_KEY);
      if (saved) return JSON.parse(saved) as OpsConfig;
    } catch {
      // ignore
    }
    return DEFAULT_OPS;
  });
  const [savedNotice, setSavedNotice] = useState(false);

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    try {
      window.localStorage.setItem(OPS_STORAGE_KEY, JSON.stringify(config));
    } catch {
      // ignore
    }
    setSavedNotice(true);
    setTimeout(() => setSavedNotice(false), 2500);
  };

  return (
    <form
      onSubmit={handleSave}
      className="bg-white rounded-xl border border-slate-200 p-6 max-w-4xl space-y-6"
    >
      <div className="border-b border-slate-100 pb-4">
        <h3 className="text-base font-semibold text-slate-900">
          Delivery, Return Security, and Tax Configuration
        </h3>
        <p className="text-xs text-slate-500 mt-1">
          Configure doorstep delivery thresholds, late-return penalties, alteration timelines, and GST details.
        </p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
        <div>
          <label className="block text-xs font-medium text-slate-700 mb-1.5">
            Free Local Delivery Above (₹)
          </label>
          <input
            type="number"
            value={config.freeDeliveryThreshold}
            onChange={(e) =>
              setConfig({ ...config, freeDeliveryThreshold: Number(e.target.value) })
            }
            className="w-full h-10 px-3 bg-white border border-slate-200 rounded-lg text-sm font-mono tabular-nums focus:outline-none focus:border-[#1565C0]"
          />
        </div>
        <div>
          <label className="block text-xs font-medium text-slate-700 mb-1.5">
            Standard Local Delivery Fee (₹)
          </label>
          <input
            type="number"
            value={config.localDeliveryFee}
            onChange={(e) => setConfig({ ...config, localDeliveryFee: Number(e.target.value) })}
            className="w-full h-10 px-3 bg-white border border-slate-200 rounded-lg text-sm font-mono tabular-nums focus:outline-none focus:border-[#1565C0]"
          />
        </div>
        <div>
          <label className="block text-xs font-medium text-slate-700 mb-1.5">
            Same-Day Express Dispatch (₹)
          </label>
          <input
            type="number"
            value={config.expressSameDayFee}
            onChange={(e) => setConfig({ ...config, expressSameDayFee: Number(e.target.value) })}
            className="w-full h-10 px-3 bg-white border border-slate-200 rounded-lg text-sm font-mono tabular-nums focus:outline-none focus:border-[#1565C0]"
          />
        </div>
        <div>
          <label className="block text-xs font-medium text-slate-700 mb-1.5">
            Late Return Penalty / Day (₹)
          </label>
          <input
            type="number"
            value={config.lateReturnDailyFee}
            onChange={(e) => setConfig({ ...config, lateReturnDailyFee: Number(e.target.value) })}
            className="w-full h-10 px-3 bg-white border border-slate-200 rounded-lg text-sm font-mono tabular-nums focus:outline-none focus:border-[#1565C0]"
          />
        </div>
        <div>
          <label className="block text-xs font-medium text-slate-700 mb-1.5">
            Default Security Deposit (%)
          </label>
          <input
            type="number"
            value={config.defaultDepositPercent}
            onChange={(e) =>
              setConfig({ ...config, defaultDepositPercent: Number(e.target.value) })
            }
            className="w-full h-10 px-3 bg-white border border-slate-200 rounded-lg text-sm font-mono tabular-nums focus:outline-none focus:border-[#1565C0]"
          />
        </div>
        <div>
          <label className="block text-xs font-medium text-slate-700 mb-1.5">
            Custom Alteration SLA (Hours)
          </label>
          <input
            type="number"
            value={config.alterationHours}
            onChange={(e) => setConfig({ ...config, alterationHours: Number(e.target.value) })}
            className="w-full h-10 px-3 bg-white border border-slate-200 rounded-lg text-sm font-mono tabular-nums focus:outline-none focus:border-[#1565C0]"
          />
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-5 pt-2">
        <div>
          <label className="block text-xs font-medium text-slate-700 mb-1.5">
            Business GSTIN
          </label>
          <input
            type="text"
            value={config.gstNumber}
            onChange={(e) => setConfig({ ...config, gstNumber: e.target.value })}
            className="w-full h-10 px-3 bg-white border border-slate-200 rounded-lg text-sm font-mono focus:outline-none focus:border-[#1565C0]"
          />
        </div>
        <div>
          <label className="block text-xs font-medium text-slate-700 mb-1.5">
            Boutique Pickup Counter Address
          </label>
          <input
            type="text"
            value={config.pickupAddress}
            onChange={(e) => setConfig({ ...config, pickupAddress: e.target.value })}
            className="w-full h-10 px-3 bg-white border border-slate-200 rounded-lg text-sm focus:outline-none focus:border-[#1565C0]"
          />
        </div>
      </div>

      <div className="flex items-center justify-between pt-3 border-t border-slate-100">
        <span className="text-xs font-medium text-emerald-700">
          {savedNotice ? 'Settings saved to boutique operations.' : ''}
        </span>
        <button
          type="submit"
          className="px-5 py-2.5 text-xs font-semibold text-white bg-[#1565C0] hover:bg-[#0D47A1] rounded-lg inline-flex items-center gap-1.5 cursor-pointer transition-colors"
        >
          <Check className="w-4 h-4" />
          Save Settings
        </button>
      </div>
    </form>
  );
}
