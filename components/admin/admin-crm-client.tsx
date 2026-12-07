'use client';

import React, { useMemo, useState } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { AnimatePresence, motion } from 'motion/react';
import {
  BarChart3,
  Bell,
  ChevronDown,
  ClipboardList,
  IndianRupee,
  LayoutDashboard,
  Megaphone,
  Menu,
  MessageSquare,
  Minus,
  Package,
  Plus,
  RotateCcw,
  Search,
  Store,
  Truck,
  Users,
  X,
} from 'lucide-react';
import { COSTUME_CATEGORIES, useRentalStore } from '../rental-provider';
import { AnimatedDropdown } from '../ui-controls';
import { WhatsAppComposerDrawer } from './whatsapp-composer-drawer';
import {
  AddCustomerDrawer,
  CollectPaymentDrawer,
  CostumeFormDrawer,
  CustomerDetailDrawer,
  MarkReturnedDrawer,
  NewBookingDrawer,
} from './crm-action-drawers';
import { WhatsAppSettingsView } from './whatsapp-settings-view';
import { AdminKpiGrid, AdminStatisticsCharts, type AdminMetrics } from './admin-analytics-section';
import {
  AdminPromotionsView,
  AdminReportsView,
  AdminShippingTaxView,
} from './admin-extra-modules';
import type { Customer, InventoryItem, RentalOrder, WhatsAppTemplateKey } from '@/lib/types';
import { formatDateShort, formatINR } from '@/lib/whatsapp';

type AdminSection =
  | 'overview'
  | 'rentals'
  | 'inventory'
  | 'customers'
  | 'reports'
  | 'promotions'
  | 'shipping'
  | 'whatsapp';

interface SidebarGroup {
  id: AdminSection;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
  children?: { label: string; action: () => void }[];
}

const SECTION_META: Record<AdminSection, { title: string; breadcrumb: string; subtitle: string }> = {
  overview: {
    title: 'Dashboard Overview',
    breadcrumb: 'Dashboard',
    subtitle: 'Live rental earnings, booking analytics, overdue alerts, and real-time costume stock.',
  },
  rentals: {
    title: 'Orders and Rentals Ledger',
    breadcrumb: 'Orders / Rentals',
    subtitle: 'Manage active bookings, advance payments, pending dues, and return inspections.',
  },
  inventory: {
    title: 'Catalog and Stock Manager',
    breadcrumb: 'Catalog / Inventory',
    subtitle: 'Control live unit stock, daily rental tariffs, deposits, and real-model catalog entries.',
  },
  customers: {
    title: 'Customers and Schools Directory',
    breadcrumb: 'Users / Customers',
    subtitle: 'Verified profiles for schools, dance academies, wedding families, and theatre troupes.',
  },
  reports: {
    title: 'Reports, Earnings and GST Tax',
    breadcrumb: 'Reports / Earnings',
    subtitle: 'Category revenue breakdown, GST invoice ledger, and CSV ledger export.',
  },
  promotions: {
    title: 'Promotions and Discount Codes',
    breadcrumb: 'Promotions / Offers',
    subtitle: 'Configure school bulk codes, wedding offers, and multi-day vacation discounts.',
  },
  shipping: {
    title: 'Delivery, Pickup and Security Rules',
    breadcrumb: 'Shipping / Tax',
    subtitle: 'Set doorstep delivery thresholds, late-return penalties, alteration SLA, and GSTIN.',
  },
  whatsapp: {
    title: 'WhatsApp Alerts and Cloud API',
    breadcrumb: 'WhatsApp / API',
    subtitle: 'Pre-filled WhatsApp Web templates, automated reminder scripts, and Cloud API setup.',
  },
};

function statusTextClass(status: RentalOrder['status']): string {
  switch (status) {
    case 'Overdue':
      return 'text-red-700 font-semibold';
    case 'Out on Rent':
      return 'text-[#1565C0] font-semibold';
    case 'Reserved':
      return 'text-amber-700 font-medium';
    case 'Returned':
      return 'text-emerald-700 font-medium';
  }
}

export default function AdminCrmClient() {
  const {
    inventory,
    customers,
    orders,
    getAllocatedStock,
    getAvailableStock,
    getCustomerById,
    updateOrderStatus,
    adjustInventoryStock,
    resetDemoData,
  } = useRentalStore();

  const [section, setSection] = useState<AdminSection>('overview');
  const [expandedGroup, setExpandedGroup] = useState<string | null>('rentals');
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);
  const [alertsOpen, setAlertsOpen] = useState(false);

  // Filters
  const [rentalSearch, setRentalSearch] = useState('');
  const [rentalStatusFilter, setRentalStatusFilter] = useState('all');
  const [rentalPaymentFilter, setRentalPaymentFilter] = useState('all');

  const [invSearch, setInvSearch] = useState('');
  const [invCategoryFilter, setInvCategoryFilter] = useState('all');

  const [custSearch, setCustSearch] = useState('');
  const [custTypeFilter, setCustTypeFilter] = useState('all');

  // Operational Action Drawers
  const [newBookingOpen, setNewBookingOpen] = useState(false);
  const [payingOrder, setPayingOrder] = useState<RentalOrder | null>(null);
  const [returningOrder, setReturningOrder] = useState<RentalOrder | null>(null);
  const [costumeDrawerOpen, setCostumeDrawerOpen] = useState(false);
  const [editingCostume, setEditingCostume] = useState<InventoryItem | null>(null);
  const [viewingCustomer, setViewingCustomer] = useState<Customer | null>(null);
  const [addCustomerOpen, setAddCustomerOpen] = useState(false);

  const [waState, setWaState] = useState<{
    open: boolean;
    customer: Customer | null;
    order: RentalOrder | null;
    template: WhatsAppTemplateKey;
  }>({
    open: false,
    customer: null,
    order: null,
    template: 'booking',
  });

  const openWhatsApp = (
    customer: Customer | undefined,
    order?: RentalOrder,
    template: WhatsAppTemplateKey = 'booking'
  ) => {
    if (!customer) return;
    setWaState({
      open: true,
      customer,
      order: order ?? null,
      template,
    });
  };

  // Aggregated Live Metrics
  const metrics: AdminMetrics = useMemo(() => {
    const activeOrders = orders.filter((o) => o.status !== 'Returned');
    const returnedOrders = orders.filter((o) => o.status === 'Returned');
    const overdueOrders = orders.filter((o) => o.status === 'Overdue');
    const totalRevenue = orders.reduce((sum, o) => sum + o.totalRent, 0);
    const totalCollected = orders.reduce((sum, o) => sum + o.advancePaid, 0);
    const totalPendingBalance = orders.reduce(
      (sum, o) => sum + Math.max(0, o.totalRent - o.advancePaid),
      0
    );
    const pendingOrdersCount = orders.filter((o) => o.totalRent - o.advancePaid > 0).length;
    const totalStock = inventory.reduce((sum, i) => sum + i.totalStock, 0);
    const totalOut = inventory.reduce((sum, i) => sum + getAllocatedStock(i.id), 0);
    const totalAvailable = Math.max(0, totalStock - totalOut);
    const schoolCustomersCount = customers.filter((c) => c.type !== 'Individual / Parent').length;

    return {
      totalOrders: orders.length,
      activeCount: activeOrders.length,
      returnedCount: returnedOrders.length,
      overdueCount: overdueOrders.length,
      totalRevenue,
      totalCollected,
      totalPendingBalance,
      pendingOrdersCount,
      totalCustomers: customers.length,
      schoolCustomersCount,
      totalStock,
      totalOut,
      totalAvailable,
    };
  }, [orders, inventory, customers, getAllocatedStock]);

  // Filtered Lists
  const filteredOrders = useMemo(() => {
    const q = rentalSearch.trim().toLowerCase();
    return orders.filter((ord) => {
      if (rentalStatusFilter !== 'all' && ord.status !== rentalStatusFilter) return false;
      const balance = Math.max(0, ord.totalRent - ord.advancePaid);
      if (rentalPaymentFilter === 'pending' && balance <= 0) return false;
      if (rentalPaymentFilter === 'settled' && balance > 0) return false;
      if (q) {
        const cust = getCustomerById(ord.customerId);
        const hay = `${ord.bookingCode} ${cust?.name ?? ''} ${cust?.organization ?? ''} ${
          cust?.phone ?? ''
        } ${ord.items.map((i) => `${i.costumeName} ${i.sku}`).join(' ')}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [orders, rentalSearch, rentalStatusFilter, rentalPaymentFilter, getCustomerById]);

  const filteredInventory = useMemo(() => {
    const q = invSearch.trim().toLowerCase();
    return inventory.filter((item) => {
      if (invCategoryFilter !== 'all' && item.category !== invCategoryFilter) return false;
      if (q) {
        const hay = `${item.name} ${item.sku} ${item.category} ${item.occasion}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [inventory, invSearch, invCategoryFilter]);

  const filteredCustomers = useMemo(() => {
    const q = custSearch.trim().toLowerCase();
    return customers.filter((c) => {
      if (custTypeFilter !== 'all' && c.type !== custTypeFilter) return false;
      if (q) {
        const hay = `${c.name} ${c.phone} ${c.organization} ${c.cityArea}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [customers, custSearch, custTypeFilter]);

  const attentionOrders = useMemo(
    () =>
      orders.filter(
        (o) => o.status === 'Overdue' || (o.status !== 'Returned' && o.totalRent - o.advancePaid > 0)
      ),
    [orders]
  );

  const lowStockItems = useMemo(
    () =>
      inventory
        .map((item) => ({
          item,
          allocated: getAllocatedStock(item.id),
          available: getAvailableStock(item.id),
        }))
        .sort((a, b) => a.available - b.available)
        .slice(0, 6),
    [inventory, getAllocatedStock, getAvailableStock]
  );

  const goToSection = (target: AdminSection) => {
    setSection(target);
    setMobileSidebarOpen(false);
    setAlertsOpen(false);
  };

  // Enterprise Expandable Sidebar Navigation (Inspired by Yo!Rent Fashion Admin)
  const sidebarGroups: SidebarGroup[] = [
    {
      id: 'overview',
      label: 'Dashboard',
      icon: LayoutDashboard,
    },
    {
      id: 'inventory',
      label: 'Catalog',
      icon: Package,
      children: [
        {
          label: 'All Costumes',
          action: () => {
            setInvCategoryFilter('all');
            goToSection('inventory');
          },
        },
        {
          label: 'Wedding and Festive',
          action: () => {
            setInvCategoryFilter('Wedding Bridal');
            goToSection('inventory');
          },
        },
        {
          label: 'Add New Costume',
          action: () => {
            setEditingCostume(null);
            setCostumeDrawerOpen(true);
            setMobileSidebarOpen(false);
          },
        },
      ],
    },
    {
      id: 'rentals',
      label: 'Orders',
      icon: ClipboardList,
      children: [
        {
          label: 'All Rental Orders',
          action: () => {
            setRentalStatusFilter('all');
            setRentalPaymentFilter('all');
            goToSection('rentals');
          },
        },
        {
          label: 'Out on Rent',
          action: () => {
            setRentalStatusFilter('Out on Rent');
            setRentalPaymentFilter('all');
            goToSection('rentals');
          },
        },
        {
          label: `Overdue Returns (${metrics.overdueCount})`,
          action: () => {
            setRentalStatusFilter('Overdue');
            setRentalPaymentFilter('all');
            goToSection('rentals');
          },
        },
        {
          label: 'Pending Balance Dues',
          action: () => {
            setRentalStatusFilter('all');
            setRentalPaymentFilter('pending');
            goToSection('rentals');
          },
        },
      ],
    },
    {
      id: 'customers',
      label: 'Users and Schools',
      icon: Users,
      children: [
        {
          label: 'All Customers',
          action: () => {
            setCustTypeFilter('all');
            goToSection('customers');
          },
        },
        {
          label: 'Schools and Institutions',
          action: () => {
            setCustTypeFilter('School / Institution');
            goToSection('customers');
          },
        },
        {
          label: 'Dance and Theatre',
          action: () => {
            setCustTypeFilter('Dance Academy / Theatre');
            goToSection('customers');
          },
        },
        {
          label: 'Add Customer',
          action: () => {
            setAddCustomerOpen(true);
            setMobileSidebarOpen(false);
          },
        },
      ],
    },
    {
      id: 'promotions',
      label: 'Promotions',
      icon: Megaphone,
    },
    {
      id: 'reports',
      label: 'Reports and Tax',
      icon: BarChart3,
    },
    {
      id: 'shipping',
      label: 'Shipping and Rules',
      icon: Truck,
    },
    {
      id: 'whatsapp',
      label: 'WhatsApp API',
      icon: MessageSquare,
    },
  ];

  const renderSidebar = (
    <div className="flex flex-col h-full bg-gradient-to-b from-[#1361BA] via-[#1972D2] to-[#1E81E3] text-white select-none">
      {/* Mobile Sidebar Header */}
      <div className="lg:hidden h-16 px-5 flex items-center justify-between border-b border-white/15 shrink-0">
        <span className="font-serif text-lg font-semibold tracking-tight text-white">
          Rangmanch Admin
        </span>
        <button
          type="button"
          onClick={() => setMobileSidebarOpen(false)}
          aria-label="Close sidebar"
          className="p-1.5 text-white/80 hover:text-white cursor-pointer"
        >
          <X className="w-5 h-5" />
        </button>
      </div>

      {/* Expandable Sidebar Navigation */}
      <nav aria-label="Admin sections" className="flex-1 px-3 py-4 space-y-1 overflow-y-auto">
        {sidebarGroups.map((group) => {
          const Icon = group.icon;
          const isActive = section === group.id;
          const hasChildren = Boolean(group.children && group.children.length > 0);
          const isOpen = expandedGroup === group.id;

          return (
            <div key={group.id}>
              <button
                type="button"
                onClick={() => {
                  if (hasChildren) {
                    setExpandedGroup(isOpen ? null : group.id);
                    if (section !== group.id) {
                      setSection(group.id);
                    }
                  } else {
                    goToSection(group.id);
                  }
                }}
                className={`w-full px-3.5 py-2.5 rounded-lg flex items-center justify-between gap-2 text-[13.5px] font-medium transition-colors cursor-pointer whitespace-nowrap ${
                  isActive
                    ? 'bg-white/18 text-white shadow-sm'
                    : 'text-white/85 hover:bg-white/10 hover:text-white'
                }`}
              >
                <span className="flex items-center gap-3 min-w-0">
                  <Icon className="w-4 h-4 shrink-0 opacity-95" />
                  <span className="truncate">{group.label}</span>
                </span>
                {hasChildren ? (
                  <ChevronDown
                    className={`w-4 h-4 shrink-0 opacity-80 transition-transform duration-200 ${
                      isOpen ? 'rotate-180' : ''
                    }`}
                  />
                ) : null}
              </button>

              {hasChildren && isOpen && (
                <div className="mt-1 ml-4 pl-4 border-l border-white/20 space-y-0.5 py-1">
                  {group.children!.map((child) => (
                    <button
                      key={child.label}
                      type="button"
                      onClick={child.action}
                      className="w-full text-left px-2.5 py-1.5 rounded-md text-xs text-white/80 hover:text-white hover:bg-white/10 transition-colors cursor-pointer truncate"
                    >
                      {child.label}
                    </button>
                  ))}
                </div>
              )}
            </div>
          );
        })}
      </nav>

      {/* Bottom Utility Actions */}
      <div className="p-3.5 border-t border-white/15 space-y-1.5 shrink-0">
        <Link
          href="/"
          className="w-full px-3 py-2 rounded-lg text-xs font-medium text-white/90 hover:text-white hover:bg-white/12 flex items-center gap-2.5 transition-colors whitespace-nowrap"
        >
          <Store className="w-3.5 h-3.5" />
          Open Customer Storefront
        </Link>
        <button
          type="button"
          onClick={resetDemoData}
          className="w-full px-3 py-2 rounded-lg text-xs font-medium text-white/75 hover:text-white hover:bg-white/10 flex items-center gap-2.5 transition-colors cursor-pointer whitespace-nowrap"
        >
          <RotateCcw className="w-3.5 h-3.5" />
          Reset Demo Data
        </button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-[#F4F7FB] text-slate-900 flex flex-col">
      {/* ==================================================================== */}
      {/* CRISP ENTERPRISE TOP BAR (Full Width, Yo!Rent Style)                 */}
      {/* ==================================================================== */}
      <header className="sticky top-0 z-40 h-16 bg-white border-b border-slate-200/90 px-4 sm:px-6 flex items-center justify-between gap-4">
        <div className="flex items-center gap-4 min-w-0">
          <button
            type="button"
            onClick={() => setMobileSidebarOpen(true)}
            aria-label="Open admin navigation"
            className="lg:hidden p-2 -ml-1 text-slate-700 hover:bg-slate-100 rounded-lg cursor-pointer shrink-0"
          >
            <Menu className="w-5 h-5" />
          </button>

          {/* Brand Lockup matching clean top-left wordmark */}
          <Link
            href="/admin"
            onClick={() => setSection('overview')}
            className="flex items-center gap-2.5 shrink-0 lg:w-[228px]"
          >
            <span className="w-8 h-8 rounded-lg bg-[#1565C0] text-white font-serif font-bold text-base inline-flex items-center justify-center shrink-0">
              R
            </span>
            <span className="font-serif text-[19px] font-bold tracking-tight text-slate-900 whitespace-nowrap">
              Rangmanch<span className="text-[#9F1239]">.</span>
            </span>
          </Link>

          {/* Breadcrumb Trail */}
          <div className="hidden md:flex items-center gap-2 text-sm text-slate-500 border-l border-slate-200 pl-4 min-w-0">
            <span className="whitespace-nowrap">Admin Panel</span>
            <span className="text-slate-300">/</span>
            <span className="font-semibold text-slate-800 truncate">
              {SECTION_META[section].breadcrumb}
            </span>
          </div>
        </div>

        {/* Right Functional Controls */}
        <div className="flex items-center gap-2 sm:gap-3 shrink-0">
          <Link
            href="/"
            title="View Customer Storefront"
            className="p-2 text-slate-600 hover:text-[#1565C0] hover:bg-slate-100 rounded-lg transition-colors"
            aria-label="View Customer Storefront"
          >
            <Store className="w-5 h-5" />
          </Link>

          {/* Live Overdue & Balance Alerts Bell */}
          <div className="relative">
            <button
              type="button"
              onClick={() => setAlertsOpen((v) => !v)}
              aria-label="Open rental alerts"
              className="relative p-2 text-slate-600 hover:text-[#1565C0] hover:bg-slate-100 rounded-lg transition-colors cursor-pointer"
            >
              <Bell className="w-5 h-5" />
              {attentionOrders.length > 0 && (
                <span className="absolute -top-0.5 -right-0.5 min-w-[18px] h-[18px] px-1 rounded-full bg-red-600 text-white font-mono text-[10px] font-bold inline-flex items-center justify-center">
                  {attentionOrders.length}
                </span>
              )}
            </button>

            <AnimatePresence>
              {alertsOpen && (
                <motion.div
                  initial={{ opacity: 0, y: 6 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: 4 }}
                  transition={{ duration: 0.16 }}
                  className="absolute right-0 mt-2 w-80 sm:w-96 bg-white rounded-xl border border-slate-200 shadow-xl overflow-hidden z-50"
                >
                  <div className="px-4 py-3 border-b border-slate-100 flex items-center justify-between">
                    <span className="text-xs font-semibold text-slate-900">
                      Action Queue ({attentionOrders.length})
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        setAlertsOpen(false);
                        setRentalPaymentFilter('pending');
                        setSection('rentals');
                      }}
                      className="text-xs font-semibold text-[#1565C0] hover:underline cursor-pointer"
                    >
                      View All
                    </button>
                  </div>
                  <div className="max-h-72 overflow-y-auto divide-y divide-slate-100">
                    {attentionOrders.length === 0 ? (
                      <p className="p-4 text-xs text-slate-500 text-center">
                        No overdue returns or pending dues.
                      </p>
                    ) : (
                      attentionOrders.slice(0, 5).map((ord) => {
                        const cust = getCustomerById(ord.customerId);
                        const bal = Math.max(0, ord.totalRent - ord.advancePaid);
                        return (
                          <div
                            key={ord.id}
                            className="p-3.5 hover:bg-slate-50 flex items-center justify-between gap-3"
                          >
                            <div className="min-w-0">
                              <p className="text-xs font-semibold text-slate-900 truncate">
                                {cust?.name ?? 'Customer'} · {ord.bookingCode}
                              </p>
                              <p className="text-[11px] text-slate-500 mt-0.5 font-mono tabular-nums">
                                {ord.status} · Due {formatINR(bal)}
                              </p>
                            </div>
                            <button
                              type="button"
                              onClick={() => {
                                setAlertsOpen(false);
                                if (bal > 0) setPayingOrder(ord);
                                else setReturningOrder(ord);
                              }}
                              className="px-2.5 py-1 text-[11px] font-semibold text-[#1565C0] bg-[#EFF6FF] hover:bg-[#DBEAFE] rounded cursor-pointer whitespace-nowrap"
                            >
                              {bal > 0 ? 'Collect' : 'Return'}
                            </button>
                          </div>
                        );
                      })
                    )}
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>

          <button
            type="button"
            onClick={() => setNewBookingOpen(true)}
            className="px-3.5 sm:px-4 py-2 text-xs sm:text-sm font-semibold text-white bg-[#1565C0] hover:bg-[#0D47A1] rounded-lg inline-flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0 cursor-pointer shadow-sm"
          >
            <Plus className="w-4 h-4" />
            New Booking
          </button>
        </div>
      </header>

      {/* ==================================================================== */}
      {/* BODY: COBALT LEFT SIDEBAR + WORKSPACE VIEWPORT                       */}
      {/* ==================================================================== */}
      <div className="flex-1 flex min-h-0">
        {/* Desktop Fixed Royal Blue Sidebar */}
        <aside className="hidden lg:block w-64 shrink-0 sticky top-16 h-[calc(100vh-4rem)] shadow-sm">
          {renderSidebar}
        </aside>

        {/* Mobile Slide-Out Sidebar */}
        <AnimatePresence>
          {mobileSidebarOpen && (
            <div className="fixed inset-0 z-50 lg:hidden flex">
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                onClick={() => setMobileSidebarOpen(false)}
                className="fixed inset-0 bg-slate-900/50"
              />
              <motion.aside
                initial={{ x: '-100%' }}
                animate={{ x: 0 }}
                exit={{ x: '-100%' }}
                transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
                className="relative z-10 w-64 max-w-[82vw] h-full shadow-2xl"
              >
                {renderSidebar}
              </motion.aside>
            </div>
          )}
        </AnimatePresence>

        {/* Main Workspace Canvas */}
        <main className="flex-1 min-w-0 p-4 sm:p-6 lg:p-7 max-w-[1440px] w-full mx-auto space-y-6">
          {/* Contextual Page Heading (Hidden on Overview to match clean Yo!Rent card-first entry, shown on subpages) */}
          {section !== 'overview' && (
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-4 border-b border-slate-200/80">
              <div>
                <h1 className="text-xl sm:text-2xl font-bold text-slate-900 tracking-tight">
                  {SECTION_META[section].title}
                </h1>
                <p className="text-xs sm:text-sm text-slate-500 mt-1">
                  {SECTION_META[section].subtitle}
                </p>
              </div>
              {section === 'inventory' && (
                <button
                  type="button"
                  onClick={() => {
                    setEditingCostume(null);
                    setCostumeDrawerOpen(true);
                  }}
                  className="px-4 py-2 text-xs sm:text-sm font-semibold text-white bg-[#1565C0] hover:bg-[#0D47A1] rounded-lg inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer self-start sm:self-auto"
                >
                  <Plus className="w-4 h-4" />
                  Add Costume
                </button>
              )}
              {section === 'customers' && (
                <button
                  type="button"
                  onClick={() => setAddCustomerOpen(true)}
                  className="px-4 py-2 text-xs sm:text-sm font-semibold text-white bg-[#1565C0] hover:bg-[#0D47A1] rounded-lg inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer self-start sm:self-auto"
                >
                  <Plus className="w-4 h-4" />
                  Add Customer
                </button>
              )}
            </div>
          )}

          <AnimatePresence mode="wait">
            <motion.div
              key={section}
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -4 }}
              transition={{ duration: 0.16, ease: [0.16, 1, 0.3, 1] }}
            >
              {/* ============================================================ */}
              {/* 1. DASHBOARD OVERVIEW (Yo!Rent 6-KPI + Statistics + Traffic) */}
              {/* ============================================================ */}
              {section === 'overview' && (
                <div className="space-y-6">
                  {/* 6-Card 3x2 Enterprise KPI Grid */}
                  <AdminKpiGrid
                    metrics={metrics}
                    onSelectSection={(target, preset) => {
                      if (target === 'rentals') {
                        setRentalStatusFilter('all');
                        setRentalPaymentFilter(preset ?? 'all');
                      }
                      setSection(target);
                    }}
                  />

                  {/* Interactive Recharts Statistics + Booking Traffic Row */}
                  <AdminStatisticsCharts
                    orders={orders}
                    inventory={inventory}
                    customers={customers}
                    getAllocatedStock={getAllocatedStock}
                    getAvailableStock={getAvailableStock}
                  />

                  {/* Operational Row: Action Queue + Stock Watchlist */}
                  <div className="grid grid-cols-1 xl:grid-cols-12 gap-5">
                    {/* Overdue & Pending Balance Queue */}
                    <div className="xl:col-span-7 bg-white rounded-xl border border-slate-200/90 shadow-[0_2px_10px_rgba(15,23,42,0.03)] overflow-hidden">
                      <div className="px-5 py-4 border-b border-slate-200/80 flex flex-wrap items-center justify-between gap-3">
                        <div>
                          <h2 className="text-[15px] font-semibold text-slate-900">
                            Pending Dues and Overdue Returns
                          </h2>
                          <p className="text-xs text-slate-500 mt-0.5">
                            Collect advance balance, mark costumes returned, or trigger WhatsApp alerts.
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() => {
                            setRentalStatusFilter('all');
                            setRentalPaymentFilter('all');
                            setSection('rentals');
                          }}
                          className="text-xs font-semibold text-[#1565C0] hover:underline cursor-pointer whitespace-nowrap"
                        >
                          All Orders →
                        </button>
                      </div>

                      <div className="overflow-x-auto">
                        <table className="w-full min-w-[640px] text-left border-collapse">
                          <thead>
                            <tr className="border-b border-slate-200 bg-slate-50/80 text-[11px] font-semibold text-slate-600">
                              <th className="py-3 px-4">Booking</th>
                              <th className="py-3 px-4">Customer / School</th>
                              <th className="py-3 px-4">Due Date</th>
                              <th className="py-3 px-4 text-right">Balance</th>
                              <th className="py-3 px-4">Status</th>
                              <th className="py-3 px-4 text-right">Actions</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-slate-100 text-xs">
                            {attentionOrders.length === 0 ? (
                              <tr>
                                <td colSpan={6} className="py-10 text-center text-slate-500">
                                  All rentals are settled and returned on schedule.
                                </td>
                              </tr>
                            ) : (
                              attentionOrders.map((ord) => {
                                const cust = getCustomerById(ord.customerId);
                                const bal = Math.max(0, ord.totalRent - ord.advancePaid);
                                return (
                                  <tr key={ord.id} className="hover:bg-slate-50/80 transition-colors">
                                    <td className="py-3 px-4 font-mono tabular-nums font-semibold text-slate-900 whitespace-nowrap">
                                      {ord.bookingCode}
                                    </td>
                                    <td className="py-3 px-4">
                                      <p className="font-medium text-slate-900 whitespace-nowrap">
                                        {cust?.name ?? 'Unknown'}
                                      </p>
                                      <p className="text-[11px] text-slate-500 truncate max-w-[170px]">
                                        {ord.items.map((i) => `${i.quantity}x ${i.costumeName}`).join(', ')}
                                      </p>
                                    </td>
                                    <td className="py-3 px-4 font-mono tabular-nums text-slate-600 whitespace-nowrap">
                                      {formatDateShort(ord.expectedReturnDate)}
                                    </td>
                                    <td className="py-3 px-4 text-right font-mono tabular-nums font-semibold text-amber-700 whitespace-nowrap">
                                      {formatINR(bal)}
                                    </td>
                                    <td className={`py-3 px-4 whitespace-nowrap ${statusTextClass(ord.status)}`}>
                                      {ord.status}
                                    </td>
                                    <td className="py-3 px-4 text-right whitespace-nowrap">
                                      <div className="inline-flex items-center gap-1.5">
                                        {bal > 0 && (
                                          <button
                                            type="button"
                                            onClick={() => setPayingOrder(ord)}
                                            className="px-2 py-1 text-[11px] font-semibold text-[#1565C0] bg-[#EFF6FF] hover:bg-[#DBEAFE] rounded cursor-pointer"
                                          >
                                            Pay
                                          </button>
                                        )}
                                        <button
                                          type="button"
                                          onClick={() => setReturningOrder(ord)}
                                          className="px-2 py-1 text-[11px] font-semibold text-emerald-700 bg-emerald-50 hover:bg-emerald-100 rounded cursor-pointer"
                                        >
                                          Return
                                        </button>
                                        <button
                                          type="button"
                                          onClick={() =>
                                            openWhatsApp(
                                              cust,
                                              ord,
                                              ord.status === 'Overdue' ? 'overdue' : 'balance'
                                            )
                                          }
                                          aria-label={`Send WhatsApp reminder to ${cust?.name}`}
                                          className="p-1 text-emerald-700 hover:bg-emerald-50 rounded cursor-pointer"
                                        >
                                          <MessageSquare className="w-3.5 h-3.5" />
                                        </button>
                                      </div>
                                    </td>
                                  </tr>
                                );
                              })
                            )}
                          </tbody>
                        </table>
                      </div>
                    </div>

                    {/* Low Stock Watchlist */}
                    <div className="xl:col-span-5 bg-white rounded-xl border border-slate-200/90 shadow-[0_2px_10px_rgba(15,23,42,0.03)] overflow-hidden">
                      <div className="px-5 py-4 border-b border-slate-200/80 flex items-center justify-between">
                        <div>
                          <h2 className="text-[15px] font-semibold text-slate-900">
                            Stock Watchlist
                          </h2>
                          <p className="text-xs text-slate-500 mt-0.5">
                            Lowest available costume sets right now.
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() => setSection('inventory')}
                          className="text-xs font-semibold text-[#1565C0] hover:underline cursor-pointer whitespace-nowrap"
                        >
                          Manage Catalog →
                        </button>
                      </div>

                      <div className="divide-y divide-slate-100">
                        {lowStockItems.map(({ item, allocated, available }) => (
                          <div
                            key={item.id}
                            className="px-5 py-3 flex items-center justify-between gap-3 hover:bg-slate-50/70 transition-colors"
                          >
                            <div className="flex items-center gap-3 min-w-0">
                              <div className="relative w-9 h-11 rounded-md overflow-hidden bg-slate-100 shrink-0 border border-slate-200">
                                {item.imageUrl && (
                                  <Image
                                    src={item.imageUrl}
                                    alt={item.name}
                                    fill
                                    sizes="40px"
                                    referrerPolicy="no-referrer"
                                    className="object-cover object-top"
                                  />
                                )}
                              </div>
                              <div className="min-w-0">
                                <p className="text-xs font-semibold text-slate-900 truncate">
                                  {item.name}
                                </p>
                                <p className="text-[11px] text-slate-500 font-mono tabular-nums">
                                  {item.sku} · {allocated} out
                                </p>
                              </div>
                            </div>
                            <div className="text-right shrink-0">
                              <p
                                className={`font-mono tabular-nums text-xs font-bold ${
                                  available === 0
                                    ? 'text-red-700'
                                    : available <= 3
                                    ? 'text-amber-700'
                                    : 'text-emerald-700'
                                }`}
                              >
                                {available} / {item.totalStock}
                              </p>
                              <p className="text-[10px] text-slate-500">
                                {available === 0 ? 'Out of Stock' : available <= 3 ? 'Low Stock' : 'Ready'}
                              </p>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {/* ============================================================ */}
              {/* 2. RENTALS AND RETURNS LEDGER                                */}
              {/* ============================================================ */}
              {section === 'rentals' && (
                <div className="space-y-5">
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-3.5 items-end">
                    <div className="lg:col-span-5">
                      <label className="block text-xs font-medium text-slate-600 mb-1.5">
                        Search Rentals
                      </label>
                      <div className="relative">
                        <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                        <input
                          type="text"
                          value={rentalSearch}
                          onChange={(e) => setRentalSearch(e.target.value)}
                          placeholder="Booking code, customer, school, phone, costume..."
                          className="w-full h-[42px] pl-10 pr-3.5 bg-white border border-slate-200 focus:border-[#1565C0] focus:outline-none rounded-lg text-sm"
                        />
                      </div>
                    </div>
                    <div className="lg:col-span-3">
                      <AnimatedDropdown
                        label="Return Status"
                        value={rentalStatusFilter}
                        onChange={setRentalStatusFilter}
                        options={[
                          { value: 'all', label: 'All Statuses', meta: String(orders.length) },
                          { value: 'Out on Rent', label: 'Out on Rent' },
                          { value: 'Overdue', label: 'Overdue' },
                          { value: 'Reserved', label: 'Reserved' },
                          { value: 'Returned', label: 'Returned' },
                        ]}
                      />
                    </div>
                    <div className="lg:col-span-4">
                      <AnimatedDropdown
                        label="Payment Status"
                        value={rentalPaymentFilter}
                        onChange={setRentalPaymentFilter}
                        options={[
                          { value: 'all', label: 'All Payment States' },
                          { value: 'pending', label: 'Balance Pending (> ₹0)' },
                          { value: 'settled', label: 'Fully Settled (₹0 Due)' },
                        ]}
                      />
                    </div>
                  </div>

                  <div className="bg-white border border-slate-200 rounded-xl overflow-hidden shadow-[0_2px_10px_rgba(15,23,42,0.03)]">
                    <div className="overflow-x-auto">
                      <table className="w-full min-w-[1040px] text-left border-collapse">
                        <thead>
                          <tr className="border-b border-slate-200 bg-slate-50 text-xs font-semibold text-slate-600">
                            <th className="py-3.5 px-4">Booking Dates</th>
                            <th className="py-3.5 px-4">Customer / School</th>
                            <th className="py-3.5 px-4">Costume and Qty</th>
                            <th className="py-3.5 px-4 text-right">Total Rent</th>
                            <th className="py-3.5 px-4 text-right">Advance Paid</th>
                            <th className="py-3.5 px-4 text-right">Balance Due</th>
                            <th className="py-3.5 px-4">Return Status</th>
                            <th className="py-3.5 px-4 text-right">Actions</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100 text-sm">
                          {filteredOrders.length === 0 ? (
                            <tr>
                              <td colSpan={8} className="py-12 text-center text-slate-500">
                                No rental records match your current search or filters.
                              </td>
                            </tr>
                          ) : (
                            filteredOrders.map((ord) => {
                              const cust = getCustomerById(ord.customerId);
                              const balance = Math.max(0, ord.totalRent - ord.advancePaid);
                              return (
                                <tr key={ord.id} className="hover:bg-slate-50/70 transition-colors">
                                  <td className="py-3.5 px-4 whitespace-nowrap">
                                    <p className="font-mono tabular-nums text-xs font-semibold text-slate-900">
                                      {ord.bookingCode}
                                    </p>
                                    <p className="font-mono tabular-nums text-[11px] text-slate-500 mt-0.5">
                                      {formatDateShort(ord.pickupDate)} →{' '}
                                      {formatDateShort(ord.expectedReturnDate)}
                                    </p>
                                  </td>
                                  <td className="py-3.5 px-4">
                                    <button
                                      type="button"
                                      onClick={() => cust && setViewingCustomer(cust)}
                                      className="font-semibold text-slate-900 hover:text-[#1565C0] text-left cursor-pointer whitespace-nowrap"
                                    >
                                      {cust?.name ?? 'Unknown'}
                                    </button>
                                    <p className="text-xs text-slate-500 truncate max-w-[200px]">
                                      {cust?.organization} · {cust?.phone}
                                    </p>
                                  </td>
                                  <td className="py-3.5 px-4">
                                    {ord.items.map((it) => (
                                      <div key={`${it.sku}-${it.size}`}>
                                        <p className="text-xs font-medium text-slate-900">
                                          {it.costumeName}
                                        </p>
                                        <p className="text-[11px] text-slate-500 font-mono tabular-nums mt-0.5">
                                          Qty {it.quantity} · Size {it.size} · {ord.rentalDays}d
                                        </p>
                                      </div>
                                    ))}
                                  </td>
                                  <td className="py-3.5 px-4 text-right font-mono tabular-nums text-xs font-medium text-slate-900 whitespace-nowrap">
                                    {formatINR(ord.totalRent)}
                                  </td>
                                  <td className="py-3.5 px-4 text-right font-mono tabular-nums text-xs font-medium text-emerald-700 whitespace-nowrap">
                                    {formatINR(ord.advancePaid)}
                                  </td>
                                  <td
                                    className={`py-3.5 px-4 text-right font-mono tabular-nums text-xs font-semibold whitespace-nowrap ${
                                      balance > 0 ? 'text-amber-700' : 'text-slate-500'
                                    }`}
                                  >
                                    {formatINR(balance)}
                                  </td>
                                  <td className="py-3.5 px-4 whitespace-nowrap">
                                    <p className={`text-xs ${statusTextClass(ord.status)}`}>
                                      {ord.status}
                                    </p>
                                    {ord.actualReturnDate && (
                                      <p className="text-[11px] font-mono tabular-nums text-slate-500 mt-0.5">
                                        Returned {formatDateShort(ord.actualReturnDate)}
                                      </p>
                                    )}
                                  </td>
                                  <td className="py-3.5 px-4 text-right whitespace-nowrap">
                                    <div className="inline-flex items-center gap-1.5">
                                      {ord.status === 'Reserved' && (
                                        <button
                                          type="button"
                                          onClick={() => updateOrderStatus(ord.id, 'Out on Rent')}
                                          className="px-2.5 py-1 text-xs font-medium text-slate-800 bg-slate-100 hover:bg-slate-200 rounded cursor-pointer"
                                        >
                                          Issue
                                        </button>
                                      )}
                                      {balance > 0 && (
                                        <button
                                          type="button"
                                          onClick={() => setPayingOrder(ord)}
                                          className="px-2.5 py-1 text-xs font-semibold text-[#1565C0] bg-[#EFF6FF] hover:bg-[#DBEAFE] rounded inline-flex items-center gap-1 cursor-pointer"
                                        >
                                          <IndianRupee className="w-3 h-3" />
                                          Pay
                                        </button>
                                      )}
                                      {ord.status !== 'Returned' && (
                                        <button
                                          type="button"
                                          onClick={() => setReturningOrder(ord)}
                                          className="px-2.5 py-1 text-xs font-semibold text-emerald-700 bg-emerald-50 hover:bg-emerald-100 rounded cursor-pointer"
                                        >
                                          Return
                                        </button>
                                      )}
                                      <button
                                        type="button"
                                        onClick={() =>
                                          openWhatsApp(
                                            cust,
                                            ord,
                                            ord.status === 'Overdue'
                                              ? 'overdue'
                                              : balance > 0
                                              ? 'balance'
                                              : 'return'
                                          )
                                        }
                                        aria-label={`Message ${cust?.name} on WhatsApp`}
                                        className="p-1.5 text-emerald-700 hover:bg-emerald-50 rounded transition-colors cursor-pointer"
                                      >
                                        <MessageSquare className="w-4 h-4" />
                                      </button>
                                    </div>
                                  </td>
                                </tr>
                              );
                            })
                          )}
                        </tbody>
                      </table>
                    </div>
                  </div>
                </div>
              )}

              {/* ============================================================ */}
              {/* 3. INVENTORY & STOCK MANAGER (With Real Model Thumbnails)    */}
              {/* ============================================================ */}
              {section === 'inventory' && (
                <div className="space-y-5">
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-3.5 items-end">
                    <div className="lg:col-span-6">
                      <label className="block text-xs font-medium text-slate-600 mb-1.5">
                        Search Catalog
                      </label>
                      <div className="relative">
                        <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                        <input
                          type="text"
                          value={invSearch}
                          onChange={(e) => setInvSearch(e.target.value)}
                          placeholder="Search by costume name, SKU, or occasion..."
                          className="w-full h-[42px] pl-10 pr-3.5 bg-white border border-slate-200 focus:border-[#1565C0] focus:outline-none rounded-lg text-sm"
                        />
                      </div>
                    </div>
                    <div className="lg:col-span-4">
                      <AnimatedDropdown
                        label="Category"
                        value={invCategoryFilter}
                        onChange={setInvCategoryFilter}
                        options={[
                          { value: 'all', label: 'All Categories', meta: String(inventory.length) },
                          ...COSTUME_CATEGORIES.map((c) => ({ value: c, label: c })),
                        ]}
                      />
                    </div>
                  </div>

                  <div className="bg-white border border-slate-200 rounded-xl overflow-hidden shadow-[0_2px_10px_rgba(15,23,42,0.03)]">
                    <div className="overflow-x-auto">
                      <table className="w-full min-w-[980px] text-left border-collapse">
                        <thead>
                          <tr className="border-b border-slate-200 bg-slate-50 text-xs font-semibold text-slate-600">
                            <th className="py-3.5 px-4">Costume</th>
                            <th className="py-3.5 px-4">SKU</th>
                            <th className="py-3.5 px-4 text-right">Rate / Day</th>
                            <th className="py-3.5 px-4 text-right">Deposit</th>
                            <th className="py-3.5 px-4 text-center">Total Stock</th>
                            <th className="py-3.5 px-4 text-right">Out</th>
                            <th className="py-3.5 px-4 text-right">Ready</th>
                            <th className="py-3.5 px-4">Level</th>
                            <th className="py-3.5 px-4 text-right">Edit</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100 text-sm">
                          {filteredInventory.map((item) => {
                            const allocated = getAllocatedStock(item.id);
                            const available = getAvailableStock(item.id);
                            return (
                              <tr key={item.id} className="hover:bg-slate-50/70 transition-colors">
                                <td className="py-3 px-4">
                                  <div className="flex items-center gap-3">
                                    <div className="relative w-10 h-12 rounded-md overflow-hidden bg-slate-100 border border-slate-200 shrink-0">
                                      {item.imageUrl && (
                                        <Image
                                          src={item.imageUrl}
                                          alt={item.name}
                                          fill
                                          sizes="44px"
                                          referrerPolicy="no-referrer"
                                          className="object-cover object-top"
                                        />
                                      )}
                                    </div>
                                    <div>
                                      <p className="font-semibold text-slate-900 text-xs sm:text-sm">
                                        {item.name}
                                      </p>
                                      <p className="text-xs text-slate-500 mt-0.5">
                                        {item.category} · {item.sizeRange}
                                      </p>
                                    </div>
                                  </div>
                                </td>
                                <td className="py-3 px-4 font-mono tabular-nums text-xs text-slate-500 whitespace-nowrap">
                                  {item.sku}
                                </td>
                                <td className="py-3 px-4 text-right font-mono tabular-nums text-xs font-semibold text-slate-900 whitespace-nowrap">
                                  {formatINR(item.dailyRate)}
                                </td>
                                <td className="py-3 px-4 text-right font-mono tabular-nums text-xs text-slate-500 whitespace-nowrap">
                                  {formatINR(item.depositAmount)}
                                </td>
                                <td className="py-3 px-4 whitespace-nowrap text-center">
                                  <div className="inline-flex items-center justify-center border border-slate-200 bg-slate-50 rounded-md">
                                    <button
                                      type="button"
                                      onClick={() => adjustInventoryStock(item.id, -1)}
                                      disabled={item.totalStock <= allocated}
                                      aria-label={`Decrease stock for ${item.name}`}
                                      className="px-2 py-1 text-slate-600 hover:text-slate-900 disabled:opacity-35 cursor-pointer"
                                    >
                                      <Minus className="w-3 h-3" />
                                    </button>
                                    <span className="px-2.5 font-mono tabular-nums text-xs font-semibold text-slate-900">
                                      {item.totalStock}
                                    </span>
                                    <button
                                      type="button"
                                      onClick={() => adjustInventoryStock(item.id, 1)}
                                      aria-label={`Increase stock for ${item.name}`}
                                      className="px-2 py-1 text-slate-600 hover:text-slate-900 cursor-pointer"
                                    >
                                      <Plus className="w-3 h-3" />
                                    </button>
                                  </div>
                                </td>
                                <td className="py-3 px-4 text-right font-mono tabular-nums text-xs text-slate-500 whitespace-nowrap">
                                  {allocated}
                                </td>
                                <td className="py-3 px-4 text-right font-mono tabular-nums text-xs font-bold text-slate-900 whitespace-nowrap">
                                  {available}
                                </td>
                                <td className="py-3 px-4 text-xs whitespace-nowrap">
                                  <span
                                    className={
                                      available === 0
                                        ? 'text-red-700 font-semibold'
                                        : available <= 3
                                        ? 'text-amber-700 font-semibold'
                                        : 'text-emerald-700 font-medium'
                                    }
                                  >
                                    {available === 0
                                      ? 'Out of Stock'
                                      : available <= 3
                                      ? 'Low Stock'
                                      : 'In Stock'}
                                  </span>
                                </td>
                                <td className="py-3 px-4 text-right whitespace-nowrap">
                                  <button
                                    type="button"
                                    onClick={() => {
                                      setEditingCostume(item);
                                      setCostumeDrawerOpen(true);
                                    }}
                                    className="px-3 py-1 text-xs font-semibold text-[#1565C0] bg-[#EFF6FF] hover:bg-[#DBEAFE] rounded cursor-pointer"
                                  >
                                    Edit
                                  </button>
                                </td>
                              </tr>
                            );
                          })}
                        </tbody>
                      </table>
                    </div>
                  </div>
                </div>
              )}

              {/* ============================================================ */}
              {/* 4. CUSTOMERS AND SCHOOLS DIRECTORY                           */}
              {/* ============================================================ */}
              {section === 'customers' && (
                <div className="space-y-5">
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-3.5 items-end">
                    <div className="lg:col-span-6">
                      <label className="block text-xs font-medium text-slate-600 mb-1.5">
                        Search Customers and Schools
                      </label>
                      <div className="relative">
                        <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                        <input
                          type="text"
                          value={custSearch}
                          onChange={(e) => setCustSearch(e.target.value)}
                          placeholder="Name, phone number, school name, or area..."
                          className="w-full h-[42px] pl-10 pr-3.5 bg-white border border-slate-200 focus:border-[#1565C0] focus:outline-none rounded-lg text-sm"
                        />
                      </div>
                    </div>
                    <div className="lg:col-span-4">
                      <AnimatedDropdown
                        label="Account Type"
                        value={custTypeFilter}
                        onChange={setCustTypeFilter}
                        options={[
                          { value: 'all', label: 'All Account Types', meta: String(customers.length) },
                          { value: 'School / Institution', label: 'School / Institution' },
                          { value: 'Dance Academy / Theatre', label: 'Dance Academy / Theatre' },
                          { value: 'Individual / Parent', label: 'Individual / Parent' },
                        ]}
                      />
                    </div>
                  </div>

                  <div className="bg-white border border-slate-200 rounded-xl overflow-hidden shadow-[0_2px_10px_rgba(15,23,42,0.03)]">
                    <div className="overflow-x-auto">
                      <table className="w-full min-w-[960px] text-left border-collapse">
                        <thead>
                          <tr className="border-b border-slate-200 bg-slate-50 text-xs font-semibold text-slate-600">
                            <th className="py-3.5 px-4">Customer Name</th>
                            <th className="py-3.5 px-4">School / Organization</th>
                            <th className="py-3.5 px-4">WhatsApp Phone</th>
                            <th className="py-3.5 px-4">Verified ID</th>
                            <th className="py-3.5 px-4 text-right">Rentals</th>
                            <th className="py-3.5 px-4 text-right">Total Billed</th>
                            <th className="py-3.5 px-4 text-right">Pending Due</th>
                            <th className="py-3.5 px-4 text-right">Actions</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100 text-sm">
                          {filteredCustomers.map((c) => {
                            const custOrders = orders.filter((o) => o.customerId === c.id);
                            const billed = custOrders.reduce((s, o) => s + o.totalRent, 0);
                            const due = custOrders.reduce(
                              (s, o) => s + Math.max(0, o.totalRent - o.advancePaid),
                              0
                            );
                            return (
                              <tr key={c.id} className="hover:bg-slate-50/70 transition-colors">
                                <td className="py-3.5 px-4 whitespace-nowrap">
                                  <p className="font-semibold text-slate-900">{c.name}</p>
                                  <p className="text-xs text-slate-500 mt-0.5">{c.cityArea}</p>
                                </td>
                                <td className="py-3.5 px-4">
                                  <p className="text-xs font-medium text-slate-900">{c.organization}</p>
                                  <p className="text-[11px] text-slate-500 mt-0.5">{c.type}</p>
                                </td>
                                <td className="py-3.5 px-4 font-mono tabular-nums text-xs text-slate-800 whitespace-nowrap">
                                  +91 {c.phone}
                                </td>
                                <td className="py-3.5 px-4 text-xs text-slate-500 whitespace-nowrap">
                                  {c.idProofType} · ****{c.idProofLast4}
                                </td>
                                <td className="py-3.5 px-4 text-right font-mono tabular-nums text-xs font-medium">
                                  {custOrders.length}
                                </td>
                                <td className="py-3.5 px-4 text-right font-mono tabular-nums text-xs font-medium whitespace-nowrap">
                                  {formatINR(billed)}
                                </td>
                                <td
                                  className={`py-3.5 px-4 text-right font-mono tabular-nums text-xs font-semibold whitespace-nowrap ${
                                    due > 0 ? 'text-amber-700' : 'text-emerald-700'
                                  }`}
                                >
                                  {formatINR(due)}
                                </td>
                                <td className="py-3.5 px-4 text-right whitespace-nowrap">
                                  <div className="inline-flex items-center gap-2">
                                    <button
                                      type="button"
                                      onClick={() => setViewingCustomer(c)}
                                      className="px-2.5 py-1 text-xs font-semibold text-[#1565C0] bg-[#EFF6FF] hover:bg-[#DBEAFE] rounded cursor-pointer"
                                    >
                                      Ledger
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() =>
                                        openWhatsApp(c, custOrders[0], due > 0 ? 'balance' : 'booking')
                                      }
                                      aria-label={`Message ${c.name} on WhatsApp`}
                                      className="p-1.5 text-emerald-700 hover:bg-emerald-50 rounded transition-colors cursor-pointer"
                                    >
                                      <MessageSquare className="w-4 h-4" />
                                    </button>
                                  </div>
                                </td>
                              </tr>
                            );
                          })}
                        </tbody>
                      </table>
                    </div>
                  </div>
                </div>
              )}

              {/* ============================================================ */}
              {/* 5. REPORTS, EARNINGS AND GST LEDGER                          */}
              {/* ============================================================ */}
              {section === 'reports' && (
                <AdminReportsView
                  orders={orders}
                  inventory={inventory}
                  getCustomerById={getCustomerById}
                />
              )}

              {/* ============================================================ */}
              {/* 6. PROMOTIONS AND MULTI-DAY DISCOUNTS                        */}
              {/* ============================================================ */}
              {section === 'promotions' && <AdminPromotionsView />}

              {/* ============================================================ */}
              {/* 7. SHIPPING, PICKUP AND SECURITY RULES                       */}
              {/* ============================================================ */}
              {section === 'shipping' && <AdminShippingTaxView />}

              {/* ============================================================ */}
              {/* 8. WHATSAPP API CONFIGURATION                                */}
              {/* ============================================================ */}
              {section === 'whatsapp' && <WhatsAppSettingsView />}
            </motion.div>
          </AnimatePresence>
        </main>
      </div>

      {/* Interactive Operational Drawers */}
      <NewBookingDrawer open={newBookingOpen} onClose={() => setNewBookingOpen(false)} />

      <CollectPaymentDrawer
        order={payingOrder}
        customer={payingOrder ? getCustomerById(payingOrder.customerId) ?? null : null}
        onClose={() => setPayingOrder(null)}
      />

      <MarkReturnedDrawer
        order={returningOrder}
        customer={returningOrder ? getCustomerById(returningOrder.customerId) ?? null : null}
        onClose={() => setReturningOrder(null)}
      />

      <CostumeFormDrawer
        open={costumeDrawerOpen}
        editingItem={editingCostume}
        onClose={() => {
          setCostumeDrawerOpen(false);
          setEditingCostume(null);
        }}
      />

      <CustomerDetailDrawer
        customer={viewingCustomer}
        onClose={() => setViewingCustomer(null)}
        onOpenWhatsApp={(cust, ord) => {
          setViewingCustomer(null);
          openWhatsApp(cust, ord, ord?.status === 'Overdue' ? 'overdue' : 'balance');
        }}
      />

      <AddCustomerDrawer open={addCustomerOpen} onClose={() => setAddCustomerOpen(false)} />

      <WhatsAppComposerDrawer
        open={waState.open}
        onClose={() => setWaState((prev) => ({ ...prev, open: false }))}
        customer={waState.customer}
        order={waState.order}
        defaultTemplate={waState.template}
      />
    </div>
  );
}
