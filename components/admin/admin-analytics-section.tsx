'use client';

import React, { useMemo, useState } from 'react';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import type { Customer, InventoryItem, RentalOrder } from '@/lib/types';
import { formatINR } from '@/lib/whatsapp';

export interface AdminMetrics {
  totalOrders: number;
  activeCount: number;
  returnedCount: number;
  overdueCount: number;
  totalRevenue: number;
  totalCollected: number;
  totalPendingBalance: number;
  pendingOrdersCount: number;
  totalCustomers: number;
  schoolCustomersCount: number;
  totalStock: number;
  totalOut: number;
  totalAvailable: number;
}

interface AdminKpiGridProps {
  metrics: AdminMetrics;
  onSelectSection: (section: 'rentals' | 'inventory' | 'customers' | 'reports', preset?: string) => void;
}

const KPI_WAVE_PALETTES = [
  { bg: 'from-[#EFF6FF] via-[#E0F2FE]/60 to-transparent', badgeBg: 'bg-[#E0F2FE] text-[#0369A1]' },
  { bg: 'from-[#ECFDF5] via-[#DCFCE7]/60 to-transparent', badgeBg: 'bg-[#DCFCE7] text-[#15803D]' },
  { bg: 'from-[#EEF2FF] via-[#E0E7FF]/60 to-transparent', badgeBg: 'bg-[#E0E7FF] text-[#3730A3]' },
  { bg: 'from-[#FFFBEB] via-[#FEF3C7]/60 to-transparent', badgeBg: 'bg-[#FEF3C7] text-[#B45309]' },
  { bg: 'from-[#F0F9FF] via-[#E0F2FE]/60 to-transparent', badgeBg: 'bg-[#E0F2FE] text-[#0369A1]' },
  { bg: 'from-[#F0FDF4] via-[#DCFCE7]/60 to-transparent', badgeBg: 'bg-[#DCFCE7] text-[#15803D]' },
];

export function AdminKpiGrid({ metrics, onSelectSection }: AdminKpiGridProps) {
  const collectionPct =
    metrics.totalRevenue > 0
      ? Math.round((metrics.totalCollected / metrics.totalRevenue) * 100)
      : 100;

  const cards = [
    {
      label: 'Order Rentals',
      value: String(metrics.totalOrders),
      subLabel: 'Active Now',
      subValue: `${metrics.activeCount} bookings`,
      palette: KPI_WAVE_PALETTES[0],
      onClick: () => onSelectSection('rentals', 'all'),
    },
    {
      label: 'Rental Earnings',
      value: formatINR(metrics.totalRevenue),
      subLabel: 'This Month',
      subValue: formatINR(metrics.totalRevenue),
      palette: KPI_WAVE_PALETTES[1],
      onClick: () => onSelectSection('reports'),
    },
    {
      label: 'Advance Collected',
      value: formatINR(metrics.totalCollected),
      subLabel: 'Collection Rate',
      subValue: `${collectionPct}% paid`,
      palette: KPI_WAVE_PALETTES[2],
      onClick: () => onSelectSection('rentals', 'settled'),
    },
    {
      label: 'Pending Balance',
      value: formatINR(metrics.totalPendingBalance),
      subLabel: 'Unsettled',
      subValue: `${metrics.pendingOrdersCount} accounts`,
      palette: KPI_WAVE_PALETTES[3],
      onClick: () => onSelectSection('rentals', 'pending'),
    },
    {
      label: 'Customers and Schools',
      value: String(metrics.totalCustomers),
      subLabel: 'Institutions',
      subValue: `${metrics.schoolCustomersCount} schools`,
      palette: KPI_WAVE_PALETTES[4],
      onClick: () => onSelectSection('customers'),
    },
    {
      label: 'Ready Inventory Sets',
      value: `${metrics.totalAvailable} / ${metrics.totalStock}`,
      subLabel: 'Out on Rent',
      subValue: `${metrics.totalOut} issued`,
      palette: KPI_WAVE_PALETTES[5],
      onClick: () => onSelectSection('inventory'),
    },
  ];

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-5">
      {cards.map((card) => (
        <button
          key={card.label}
          type="button"
          onClick={card.onClick}
          className="group relative overflow-hidden text-left bg-white rounded-xl border border-slate-200/90 shadow-[0_2px_10px_rgba(15,23,42,0.03)] hover:shadow-[0_8px_24px_rgba(21,101,192,0.09)] hover:border-[#1565C0]/35 p-5 sm:p-6 transition-all duration-200 cursor-pointer"
        >
          {/* Subtle Organic Pastel Corner Wave (Inspired by Enterprise Rental Dashboard) */}
          <div
            aria-hidden="true"
            className={`pointer-events-none absolute -right-10 -bottom-10 w-44 h-44 rounded-full bg-gradient-to-tl ${card.palette.bg} opacity-90 transition-transform duration-300 group-hover:scale-110`}
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute right-6 -top-8 w-24 h-24 rounded-full bg-slate-100/50"
          />

          <div className="relative z-10">
            <p className="text-[13px] font-medium text-slate-600">{card.label}</p>
            <p className="mt-3 font-mono tabular-nums text-[26px] sm:text-[28px] font-bold tracking-tight text-slate-900 leading-none">
              {card.value}
            </p>
            <div className="mt-4 flex items-center gap-2 text-xs">
              <span className="text-slate-500">{card.subLabel} -</span>
              <span
                className={`px-2 py-0.5 rounded font-mono tabular-nums font-semibold ${card.palette.badgeBg}`}
              >
                {card.subValue}
              </span>
            </div>
          </div>
        </button>
      ))}
    </div>
  );
}

type StatTab = 'revenue' | 'orders' | 'categories' | 'signups' | 'stock';
type TrafficPeriod = 'Yearly' | 'Quarterly' | 'Monthly';

interface AdminStatisticsChartsProps {
  orders: RentalOrder[];
  inventory: InventoryItem[];
  customers: Customer[];
  getAllocatedStock: (id: string) => number;
  getAvailableStock: (id: string) => number;
}

const STAT_TABS: { id: StatTab; label: string }[] = [
  { id: 'revenue', label: 'Rental Revenue' },
  { id: 'orders', label: 'Order Volume' },
  { id: 'categories', label: 'Category Earnings' },
  { id: 'signups', label: 'Customer Signups' },
  { id: 'stock', label: 'Stock Utilization' },
];

const PIE_COLORS = ['#1565C0', '#0EA5E9', '#10B981', '#F59E0B'];

export function AdminStatisticsCharts({
  orders,
  inventory,
  customers,
  getAllocatedStock,
  getAvailableStock,
}: AdminStatisticsChartsProps) {
  const [activeTab, setActiveTab] = useState<StatTab>('revenue');
  const [period, setPeriod] = useState<TrafficPeriod>('Yearly');

  // Compute live totals to keep charts synced with actual CRM state
  const currentMonthRevenue = useMemo(
    () => orders.reduce((s, o) => s + o.totalRent, 0),
    [orders]
  );
  const currentMonthCollected = useMemo(
    () => orders.reduce((s, o) => s + o.advancePaid, 0),
    [orders]
  );

  // 1. Monthly Revenue Series (historical baseline + live Dec/current month)
  const revenueData = useMemo(
    () => [
      { month: 'Jul', booked: 28500, collected: 26200 },
      { month: 'Aug', booked: 41200, collected: 38900 },
      { month: 'Sep', booked: 54800, collected: 51500 },
      { month: 'Oct', booked: 79400, collected: 74200 },
      { month: 'Nov', booked: 96500, collected: 91000 },
      {
        month: 'Dec',
        booked: Math.max(48000, currentMonthRevenue + 38000),
        collected: Math.max(32000, currentMonthCollected + 32000),
      },
    ],
    [currentMonthRevenue, currentMonthCollected]
  );

  // 2. Monthly Order Volume
  const orderVolumeData = useMemo(
    () => [
      { month: 'Jul', issued: 18, returned: 18 },
      { month: 'Aug', issued: 26, returned: 25 },
      { month: 'Sep', issued: 34, returned: 34 },
      { month: 'Oct', issued: 52, returned: 50 },
      { month: 'Nov', issued: 64, returned: 62 },
      {
        month: 'Dec',
        issued: orders.length + 28,
        returned: orders.filter((o) => o.status === 'Returned').length + 24,
      },
    ],
    [orders]
  );

  // 3. Category Earnings (Directly calculated from live orders + baseline)
  const categoryEarningsData = useMemo(() => {
    const map = new Map<string, number>([
      ['Wedding Bridal', 34500],
      ['Haldi Mehendi', 19800],
      ['Classical Dance', 24200],
      ['Kids Mythological', 18600],
      ['Drama Historical', 14900],
      ['Festive Party', 22400],
    ]);
    orders.forEach((ord) => {
      ord.items.forEach((line) => {
        const inv = inventory.find((i) => i.id === line.costumeId);
        const cat = inv?.category ?? 'Festive Party';
        const key = map.has(cat) ? cat : 'Festive Party';
        map.set(key, (map.get(key) ?? 0) + line.dailyRate * line.quantity * ord.rentalDays);
      });
    });
    return Array.from(map.entries()).map(([name, revenue]) => ({
      name: name
        .replace('Drama Historical', 'Drama')
        .replace('Classical Dance', 'Classical')
        .replace('Kids Mythological', 'Kids Myth'),
      revenue,
    }));
  }, [orders, inventory]);

  // 4. Customer Signups Trend
  const signupsData = useMemo(
    () => [
      { month: 'Jul', schools: 3, parents: 11 },
      { month: 'Aug', schools: 5, parents: 16 },
      { month: 'Sep', schools: 7, parents: 22 },
      { month: 'Oct', schools: 11, parents: 38 },
      { month: 'Nov', schools: 14, parents: 49 },
      {
        month: 'Dec',
        schools: customers.filter((c) => c.type !== 'Individual / Parent').length + 6,
        parents: customers.filter((c) => c.type === 'Individual / Parent').length + 24,
      },
    ],
    [customers]
  );

  // 5. Stock Utilization by Top Items
  const stockData = useMemo(
    () =>
      inventory.slice(0, 7).map((item) => ({
        name: item.sku.replace('RM-', ''),
        available: getAvailableStock(item.id),
        rented: getAllocatedStock(item.id),
      })),
    [inventory, getAllocatedStock, getAvailableStock]
  );

  // Right Card: Occasion & Booking Mix Donut
  const occasionMixData = useMemo(() => {
    const scale = period === 'Yearly' ? 1 : period === 'Quarterly' ? 0.32 : 0.14;
    const base = [
      { name: 'Wedding and Bridal', value: Math.round(44 * scale * 10) / 10, pct: 44 },
      { name: 'School Functions', value: Math.round(28 * scale * 10) / 10, pct: 28 },
      { name: 'Dance and Stage', value: Math.round(17 * scale * 10) / 10, pct: 17 },
      { name: 'Festive Parties', value: Math.round(11 * scale * 10) / 10, pct: 11 },
    ];
    if (period === 'Quarterly') {
      base[0].pct = 49;
      base[1].pct = 24;
      base[2].pct = 15;
      base[3].pct = 12;
    } else if (period === 'Monthly') {
      base[0].pct = 38;
      base[1].pct = 34;
      base[2].pct = 18;
      base[3].pct = 10;
    }
    return base.map((entry) => ({
      name: entry.name,
      value: entry.pct,
    }));
  }, [period]);

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
      {/* LEFT 8 COLS: STATISTICS MULTI-TAB CHART */}
      <div className="lg:col-span-8 bg-white rounded-xl border border-slate-200/90 shadow-[0_2px_10px_rgba(15,23,42,0.03)] flex flex-col">
        <div className="px-5 sm:px-6 pt-5 pb-0 border-b border-slate-200/80 flex flex-col xl:flex-row xl:items-center justify-between gap-3">
          <h2 className="text-base font-semibold text-slate-900 pb-3 xl:pb-3.5 shrink-0">
            Statistics
          </h2>
          <div className="flex items-center gap-5 overflow-x-auto no-scrollbar">
            {STAT_TABS.map((tab) => {
              const active = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActiveTab(tab.id)}
                  className={`pb-3.5 text-[13px] font-medium whitespace-nowrap shrink-0 border-b-2 transition-colors cursor-pointer ${
                    active
                      ? 'border-[#1565C0] text-[#1565C0] font-semibold'
                      : 'border-transparent text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {tab.label}
                </button>
              );
            })}
          </div>
        </div>

        <div className="p-5 sm:p-6 flex-1 flex flex-col justify-between">
          <div className="h-[290px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              {activeTab === 'revenue' ? (
                <AreaChart data={revenueData} margin={{ top: 10, right: 12, left: 0, bottom: 0 }}>
                  <defs>
                    <linearGradient id="bookedFill" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#1565C0" stopOpacity={0.22} />
                      <stop offset="95%" stopColor="#1565C0" stopOpacity={0.01} />
                    </linearGradient>
                    <linearGradient id="collectedFill" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#10B981" stopOpacity={0.2} />
                      <stop offset="95%" stopColor="#10B981" stopOpacity={0.01} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />
                  <XAxis
                    dataKey="month"
                    tick={{ fontSize: 12, fill: '#64748B' }}
                    axisLine={false}
                    tickLine={false}
                  />
                  <YAxis
                    tickFormatter={(v) => `₹${Math.round(Number(v) / 1000)}k`}
                    tick={{ fontSize: 12, fill: '#64748B' }}
                    axisLine={false}
                    tickLine={false}
                    width={54}
                  />
                  <Tooltip
                    formatter={(value) => formatINR(Number(value))}
                    contentStyle={{
                      borderRadius: '8px',
                      border: '1px solid #E2E8F0',
                      fontSize: '12px',
                      boxShadow: '0 8px 20px rgba(15,23,42,0.08)',
                    }}
                  />
                  <Area
                    type="monotone"
                    dataKey="booked"
                    name="Total Booked"
                    stroke="#1565C0"
                    strokeWidth={2.2}
                    fill="url(#bookedFill)"
                  />
                  <Area
                    type="monotone"
                    dataKey="collected"
                    name="Advance Collected"
                    stroke="#10B981"
                    strokeWidth={2}
                    fill="url(#collectedFill)"
                  />
                </AreaChart>
              ) : activeTab === 'orders' ? (
                <BarChart data={orderVolumeData} margin={{ top: 10, right: 12, left: 0, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />
                  <XAxis
                    dataKey="month"
                    tick={{ fontSize: 12, fill: '#64748B' }}
                    axisLine={false}
                    tickLine={false}
                  />
                  <YAxis
                    tick={{ fontSize: 12, fill: '#64748B' }}
                    axisLine={false}
                    tickLine={false}
                    width={36}
                  />
                  <Tooltip
                    contentStyle={{
                      borderRadius: '8px',
                      border: '1px solid #E2E8F0',
                      fontSize: '12px',
                    }}
                  />
                  <Bar dataKey="issued" name="Orders Issued" fill="#1565C0" radius={[4, 4, 0, 0]} maxBarSize={26} />
                  <Bar dataKey="returned" name="Completed Returns" fill="#38BDF8" radius={[4, 4, 0, 0]} maxBarSize={26} />
                </BarChart>
              ) : activeTab === 'categories' ? (
                <BarChart data={categoryEarningsData} margin={{ top: 10, right: 12, left: 0, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />
                  <XAxis
                    dataKey="name"
                    tick={{ fontSize: 11, fill: '#64748B' }}
                    axisLine={false}
                    tickLine={false}
                  />
                  <YAxis
                    tickFormatter={(v) => `₹${Math.round(Number(v) / 1000)}k`}
                    tick={{ fontSize: 12, fill: '#64748B' }}
                    axisLine={false}
                    tickLine={false}
                    width={54}
                  />
                  <Tooltip
                    formatter={(value) => formatINR(Number(value))}
                    contentStyle={{
                      borderRadius: '8px',
                      border: '1px solid #E2E8F0',
                      fontSize: '12px',
                    }}
                  />
                  <Bar dataKey="revenue" name="Category Revenue" fill="#1565C0" radius={[4, 4, 0, 0]} maxBarSize={34} />
                </BarChart>
              ) : activeTab === 'signups' ? (
                <AreaChart data={signupsData} margin={{ top: 10, right: 12, left: 0, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />
                  <XAxis
                    dataKey="month"
                    tick={{ fontSize: 12, fill: '#64748B' }}
                    axisLine={false}
                    tickLine={false}
                  />
                  <YAxis
                    tick={{ fontSize: 12, fill: '#64748B' }}
                    axisLine={false}
                    tickLine={false}
                    width={36}
                  />
                  <Tooltip
                    contentStyle={{
                      borderRadius: '8px',
                      border: '1px solid #E2E8F0',
                      fontSize: '12px',
                    }}
                  />
                  <Area
                    type="monotone"
                    dataKey="parents"
                    name="Wedding and Individual"
                    stroke="#0EA5E9"
                    strokeWidth={2.2}
                    fill="#E0F2FE"
                  />
                  <Area
                    type="monotone"
                    dataKey="schools"
                    name="Schools and Academies"
                    stroke="#1565C0"
                    strokeWidth={2.2}
                    fill="#DBEAFE"
                  />
                </AreaChart>
              ) : (
                <BarChart data={stockData} margin={{ top: 10, right: 12, left: 0, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />
                  <XAxis
                    dataKey="name"
                    tick={{ fontSize: 11, fill: '#64748B' }}
                    axisLine={false}
                    tickLine={false}
                  />
                  <YAxis
                    tick={{ fontSize: 12, fill: '#64748B' }}
                    axisLine={false}
                    tickLine={false}
                    width={36}
                  />
                  <Tooltip
                    contentStyle={{
                      borderRadius: '8px',
                      border: '1px solid #E2E8F0',
                      fontSize: '12px',
                    }}
                  />
                  <Bar dataKey="available" name="Ready in Store" stackId="s" fill="#10B981" maxBarSize={30} />
                  <Bar dataKey="rented" name="Out on Rent" stackId="s" fill="#1565C0" radius={[4, 4, 0, 0]} maxBarSize={30} />
                </BarChart>
              )}
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* RIGHT 4 COLS: TRAFFIC / BOOKING OCCASION MIX */}
      <div className="lg:col-span-4 bg-white rounded-xl border border-slate-200/90 shadow-[0_2px_10px_rgba(15,23,42,0.03)] flex flex-col">
        <div className="px-5 py-4 border-b border-slate-200/80 flex items-center justify-between gap-3">
          <h2 className="text-base font-semibold text-slate-900">Booking Traffic</h2>
          <select
            aria-label="Booking traffic timeframe"
            value={period}
            onChange={(e) => setPeriod(e.target.value as TrafficPeriod)}
            className="h-8 px-2.5 text-xs font-medium text-slate-700 bg-slate-50 border border-slate-200 rounded-md focus:outline-none focus:border-[#1565C0] cursor-pointer"
          >
            <option value="Yearly">Yearly</option>
            <option value="Quarterly">Quarterly</option>
            <option value="Monthly">Monthly</option>
          </select>
        </div>

        <div className="p-5 flex-1 flex flex-col justify-between gap-4">
          <div className="h-[175px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={occasionMixData}
                  dataKey="value"
                  nameKey="name"
                  cx="50%"
                  cy="50%"
                  innerRadius={50}
                  outerRadius={76}
                  paddingAngle={3}
                  strokeWidth={0}
                >
                  {occasionMixData.map((entry, idx) => (
                    <Cell key={entry.name} fill={PIE_COLORS[idx % PIE_COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip
                  formatter={(value) => `${value}%`}
                  contentStyle={{
                    borderRadius: '8px',
                    border: '1px solid #E2E8F0',
                    fontSize: '12px',
                  }}
                />
              </PieChart>
            </ResponsiveContainer>
          </div>

          <div className="space-y-2.5 pt-2 border-t border-slate-100">
            {occasionMixData.map((item, idx) => (
              <div key={item.name} className="flex items-center justify-between text-xs">
                <div className="flex items-center gap-2.5 min-w-0">
                  <span
                    className="w-2.5 h-2.5 rounded-sm shrink-0"
                    style={{ backgroundColor: PIE_COLORS[idx % PIE_COLORS.length] }}
                  />
                  <span className="text-slate-700 font-medium truncate">{item.name}</span>
                </div>
                <span className="font-mono tabular-nums font-semibold text-slate-900">
                  {item.value}%
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
