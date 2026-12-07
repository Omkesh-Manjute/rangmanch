'use client';

import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import {
  INITIAL_CUSTOMERS,
  INITIAL_INVENTORY,
  INITIAL_ORDERS,
  INITIAL_WHATSAPP_CONFIG,
  INITIAL_WHATSAPP_LOGS,
} from '@/lib/seed-data';
import type {
  AudienceType,
  BagItem,
  CostumeCategory,
  Customer,
  CustomerType,
  InventoryItem,
  PaymentEntry,
  RentalOrder,
  RentalOrderItem,
  RentalStatus,
  ReturnCondition,
  SizeGroup,
  ToastMessage,
  WhatsAppConfig,
  WhatsAppLogEntry,
} from '@/lib/types';

const STORAGE_KEY = 'rangmanch_crm_mvp_v6';
const LEGACY_STORAGE_KEYS = [
  'rangmanch_crm_mvp_v5',
  'rangmanch_crm_mvp_v4',
  'rangmanch_crm_mvp_v3',
  'rangmanch_crm_mvp_v2',
  'rangmanch_crm_mvp_v1',
];

const RETIRED_MANNEQUIN_IDS = new Set(['inv-5', 'inv-7', 'inv-8', 'inv-13', 'inv-14', 'inv-15']);

function normalizeCategory(cat: string): CostumeCategory {
  const cleaned = cat.replace(/\s*&\s*/g, ' ').trim();
  if (cleaned === 'Wedding Bridal') return 'Wedding Bridal';
  if (cleaned === 'Wedding Guest') return 'Wedding Guest';
  if (cleaned === 'Haldi Mehendi') return 'Haldi Mehendi';
  if (cleaned === 'Festive Party') return 'Festive Party';
  if (cleaned === 'Kids Mythological') return 'Kids Mythological';
  if (cleaned === 'School Annual Day') return 'School Annual Day';
  if (cleaned === 'Classical Dance') return 'Classical Dance';
  if (cleaned === 'Folk Regional') return 'Folk Regional';
  if (cleaned === 'Drama Historical') return 'Drama Historical';
  if (cleaned === 'Sarees Ethnic') return 'Sarees Ethnic';
  return 'Wedding Guest';
}

function normalizeAudience(aud?: string): AudienceType {
  if (aud === 'Kids') return 'Kids';
  if (aud === 'Adults') return 'Adults';
  return 'Kids and Adults';
}

interface PersistedState {
  inventory: InventoryItem[];
  customers: Customer[];
  orders: RentalOrder[];
  whatsAppConfig: WhatsAppConfig;
  whatsAppLogs: WhatsAppLogEntry[];
}

export interface CreateBookingInput {
  existingCustomerId?: string;
  newCustomer?: {
    name: string;
    phone: string;
    type: CustomerType;
    organization: string;
    idProofType: Customer['idProofType'];
    idProofLast4: string;
    cityArea: string;
    notes?: string;
  };
  costumeId: string;
  size: string;
  quantity: number;
  pickupDate: string;
  expectedReturnDate: string;
  advancePaid: number;
  paymentMode: PaymentEntry['mode'];
  eventOccasion: string;
  initialStatus?: 'Reserved' | 'Out on Rent';
}

export interface BagCheckoutInput {
  newCustomer: {
    name: string;
    phone: string;
    type: CustomerType;
    organization: string;
    idProofType: Customer['idProofType'];
    idProofLast4: string;
    cityArea: string;
  };
  pickupDate: string;
  expectedReturnDate: string;
  advancePaid: number;
  paymentMode: PaymentEntry['mode'];
  eventOccasion: string;
}

interface RentalContextValue {
  inventory: InventoryItem[];
  customers: Customer[];
  orders: RentalOrder[];
  whatsAppConfig: WhatsAppConfig;
  whatsAppLogs: WhatsAppLogEntry[];
  toasts: ToastMessage[];
  hydrated: boolean;
  bag: BagItem[];
  bagOpen: boolean;
  setBagOpen: (open: boolean) => void;
  addToBag: (costumeId: string, size: string, quantity?: number, openDrawer?: boolean) => void;
  addManyToBag: (items: { costumeId: string; size: string; quantity?: number }[], label?: string) => void;
  updateBagQty: (key: string, delta: number) => void;
  removeFromBag: (key: string) => void;
  clearBag: () => void;
  checkoutBag: (input: BagCheckoutInput) => {
    ok: boolean;
    error?: string;
    order?: RentalOrder;
    customer?: Customer;
  };
  getAllocatedStock: (costumeId: string) => number;
  getAvailableStock: (costumeId: string) => number;
  getCustomerById: (customerId: string) => Customer | undefined;
  createBooking: (input: CreateBookingInput) => { ok: boolean; error?: string; order?: RentalOrder; customer?: Customer };
  recordPayment: (orderId: string, amount: number, mode: PaymentEntry['mode'], note: string) => void;
  markOrderReturned: (
    orderId: string,
    condition: ReturnCondition,
    notes: string,
    settleRemaining?: boolean,
    paymentMode?: PaymentEntry['mode']
  ) => void;
  updateOrderStatus: (orderId: string, status: RentalStatus) => void;
  adjustInventoryStock: (costumeId: string, delta: number) => void;
  addInventoryItem: (item: Omit<InventoryItem, 'id'>) => InventoryItem;
  updateInventoryItem: (id: string, patch: Partial<InventoryItem>) => void;
  addCustomer: (customer: Omit<Customer, 'id' | 'createdAt'>) => Customer;
  updateCustomer: (id: string, patch: Partial<Customer>) => void;
  updateWhatsAppConfig: (patch: Partial<WhatsAppConfig>) => void;
  logWhatsAppMessage: (entry: Omit<WhatsAppLogEntry, 'id' | 'sentAt'>) => void;
  pushToast: (title: string, description?: string, tone?: ToastMessage['tone']) => void;
  dismissToast: (id: string) => void;
  resetDemoData: () => void;
}

const RentalContext = createContext<RentalContextValue | null>(null);

function calcDaysBetween(start: string, end: string): number {
  const s = new Date(start + 'T00:00:00').getTime();
  const e = new Date(end + 'T00:00:00').getTime();
  if (Number.isNaN(s) || Number.isNaN(e)) return 1;
  const diff = Math.round((e - s) / (1000 * 60 * 60 * 24));
  return Math.max(1, diff);
}

function todayISO(): string {
  const d = new Date();
  const yyyy = d.getFullYear();
  const mm = String(d.getMonth() + 1).padStart(2, '0');
  const dd = String(d.getDate()).padStart(2, '0');
  return `${yyyy}-${mm}-${dd}`;
}

export function RentalProvider({ children }: { children: React.ReactNode }) {
  const [inventory, setInventory] = useState<InventoryItem[]>(INITIAL_INVENTORY);
  const [customers, setCustomers] = useState<Customer[]>(INITIAL_CUSTOMERS);
  const [orders, setOrders] = useState<RentalOrder[]>(INITIAL_ORDERS);
  const [whatsAppConfig, setWhatsAppConfig] = useState<WhatsAppConfig>(INITIAL_WHATSAPP_CONFIG);
  const [whatsAppLogs, setWhatsAppLogs] = useState<WhatsAppLogEntry[]>(INITIAL_WHATSAPP_LOGS);
  const [toasts, setToasts] = useState<ToastMessage[]>([]);
  const [hydrated, setHydrated] = useState(false);
  const [bag, setBag] = useState<BagItem[]>([]);
  const [bagOpen, setBagOpen] = useState(false);

  useEffect(() => {
    let active = true;
    Promise.resolve().then(() => {
      if (!active) return;
      try {
        const raw =
          window.localStorage.getItem(STORAGE_KEY) ??
          LEGACY_STORAGE_KEYS.map((k) => window.localStorage.getItem(k)).find(Boolean) ??
          null;
        if (raw) {
          const parsed = JSON.parse(raw) as Partial<PersistedState>;
          if (Array.isArray(parsed.inventory) && parsed.inventory.length > 0) {
            const seedById = new Map(INITIAL_INVENTORY.map((item) => [item.id, item]));
            const hydratedInv = parsed.inventory
              .filter((item) => !RETIRED_MANNEQUIN_IDS.has(item.id))
              .map((item) => {
                const seed = seedById.get(item.id);
                return {
                  ...item,
                  name: seed ? seed.name : item.name.replace(/\s*&\s*/g, ' and '),
                  category: seed ? seed.category : normalizeCategory(item.category),
                  audience: normalizeAudience(item.audience ?? seed?.audience),
                  sizeRange: seed ? seed.sizeRange : item.sizeRange.replace(/\s*&\s*/g, ' and '),
                  occasion: seed ? seed.occasion : item.occasion.replace(/\s*&\s*/g, ' and '),
                  occasions: seed?.occasions ?? item.occasions,
                  includes: seed ? seed.includes : item.includes.replace(/\s*&\s*/g, ' and '),
                  sizeGroups: item.sizeGroups ?? seed?.sizeGroups ?? (['Free Size'] as SizeGroup[]),
                  imageUrl:
                    seed?.imageUrl &&
                    (!item.imageUrl || item.imageUrl.startsWith('/images/costume_'))
                      ? seed.imageUrl
                      : item.imageUrl ?? seed?.imageUrl,
                };
              });
            const existingIds = new Set(hydratedInv.map((i) => i.id));
            const missingSeeds = INITIAL_INVENTORY.filter((s) => !existingIds.has(s.id));
            setInventory([...missingSeeds, ...hydratedInv]);
          }
          if (Array.isArray(parsed.customers)) {
            setCustomers(parsed.customers);
          }
          if (Array.isArray(parsed.orders)) {
            setOrders(parsed.orders);
          }
          if (parsed.whatsAppConfig) {
            setWhatsAppConfig({
              ...INITIAL_WHATSAPP_CONFIG,
              ...parsed.whatsAppConfig,
              templates: {
                ...INITIAL_WHATSAPP_CONFIG.templates,
                ...(parsed.whatsAppConfig.templates ?? {}),
              },
            });
          }
          if (Array.isArray(parsed.whatsAppLogs)) {
            setWhatsAppLogs(parsed.whatsAppLogs);
          }
        }
      } catch {
        // Fall back silently to clean seed data if storage is unavailable
      } finally {
        if (active) setHydrated(true);
      }
    });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (!hydrated) return;
    try {
      const payload: PersistedState = {
        inventory,
        customers,
        orders,
        whatsAppConfig,
        whatsAppLogs,
      };
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(payload));
    } catch {
      // Ignore quota errors in restricted sandboxes
    }
  }, [hydrated, inventory, customers, orders, whatsAppConfig, whatsAppLogs]);

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const pushToast = useCallback(
    (title: string, description?: string, tone: ToastMessage['tone'] = 'success') => {
      const id = `toast-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
      setToasts((prev) => [...prev.slice(-2), { id, title, description, tone }]);
      window.setTimeout(() => {
        setToasts((prev) => prev.filter((t) => t.id !== id));
      }, 4200);
    },
    []
  );

  const allocatedByCostume = useMemo(() => {
    const map = new Map<string, number>();
    for (const order of orders) {
      if (order.status === 'Returned') continue;
      for (const item of order.items) {
        map.set(item.costumeId, (map.get(item.costumeId) ?? 0) + item.quantity);
      }
    }
    return map;
  }, [orders]);

  const getAllocatedStock = useCallback(
    (costumeId: string) => allocatedByCostume.get(costumeId) ?? 0,
    [allocatedByCostume]
  );

  const getAvailableStock = useCallback(
    (costumeId: string) => {
      const item = inventory.find((i) => i.id === costumeId);
      if (!item) return 0;
      return Math.max(0, item.totalStock - (allocatedByCostume.get(costumeId) ?? 0));
    },
    [inventory, allocatedByCostume]
  );

  const getCustomerById = useCallback(
    (customerId: string) => customers.find((c) => c.id === customerId),
    [customers]
  );

  const createBooking = useCallback(
    (input: CreateBookingInput) => {
      const costume = inventory.find((i) => i.id === input.costumeId);
      if (!costume) {
        return { ok: false, error: 'Selected costume was not found in inventory.' };
      }
      const available = getAvailableStock(costume.id);
      if (input.quantity < 1 || input.quantity > available) {
        return {
          ok: false,
          error: `Only ${available} unit${available === 1 ? '' : 's'} currently available for ${costume.name}.`,
        };
      }

      let customer: Customer | undefined;
      if (input.existingCustomerId) {
        customer = customers.find((c) => c.id === input.existingCustomerId);
      }
      if (!customer && input.newCustomer) {
        const cleanPhone = input.newCustomer.phone.replace(/\D/g, '').slice(-10);
        const existingByPhone = customers.find(
          (c) => c.phone.replace(/\D/g, '').slice(-10) === cleanPhone && cleanPhone.length === 10
        );
        if (existingByPhone) {
          customer = existingByPhone;
        } else {
          customer = {
            id: `cust-${Date.now()}`,
            name: input.newCustomer.name.trim(),
            phone: cleanPhone || input.newCustomer.phone.trim(),
            type: input.newCustomer.type,
            organization: input.newCustomer.organization.trim() || 'Individual Booking',
            idProofType: input.newCustomer.idProofType,
            idProofLast4: input.newCustomer.idProofLast4.trim() || '0000',
            cityArea: input.newCustomer.cityArea.trim() || 'Local',
            notes: input.newCustomer.notes?.trim() || '',
            createdAt: todayISO(),
          };
          setCustomers((prev) => [customer!, ...prev]);
        }
      }

      if (!customer) {
        return { ok: false, error: 'Please select an existing customer or enter customer details.' };
      }

      const rentalDays = calcDaysBetween(input.pickupDate, input.expectedReturnDate);
      const totalRent = costume.dailyRate * input.quantity * rentalDays;
      const securityDeposit = costume.depositAmount * input.quantity;
      const clampedAdvance = Math.max(0, Math.min(input.advancePaid, totalRent));

      const nextNum = 2401 + orders.length;
      const bookingCode = `RCH-${nextNum}`;

      const paymentHistory: PaymentEntry[] =
        clampedAdvance > 0
          ? [
              {
                id: `pay-${Date.now()}`,
                date: todayISO(),
                amount: clampedAdvance,
                mode: input.paymentMode,
                note: 'Advance received at booking',
              },
            ]
          : [];

      const newOrder: RentalOrder = {
        id: `ord-${Date.now()}`,
        bookingCode,
        customerId: customer.id,
        items: [
          {
            costumeId: costume.id,
            costumeName: costume.name,
            sku: costume.sku,
            size: input.size || costume.sizes[0] || 'Standard',
            quantity: input.quantity,
            dailyRate: costume.dailyRate,
          },
        ],
        pickupDate: input.pickupDate,
        expectedReturnDate: input.expectedReturnDate,
        rentalDays,
        totalRent,
        securityDeposit,
        advancePaid: clampedAdvance,
        status: input.initialStatus ?? 'Reserved',
        eventOccasion: input.eventOccasion.trim() || costume.occasion,
        paymentHistory,
        createdAt: todayISO(),
      };

      setOrders((prev) => [newOrder, ...prev]);
      pushToast(
        `Booking ${bookingCode} Created`,
        `${input.quantity}× ${costume.name} allocated to ${customer.name}.`
      );
      return { ok: true, order: newOrder, customer };
    },
    [inventory, customers, orders.length, getAvailableStock, pushToast]
  );

  const recordPayment = useCallback(
    (orderId: string, amount: number, mode: PaymentEntry['mode'], note: string) => {
      if (amount <= 0) return;
      setOrders((prev) =>
        prev.map((order) => {
          if (order.id !== orderId) return order;
          const remaining = Math.max(0, order.totalRent - order.advancePaid);
          const applied = Math.min(amount, remaining);
          if (applied <= 0) return order;
          return {
            ...order,
            advancePaid: order.advancePaid + applied,
            paymentHistory: [
              ...order.paymentHistory,
              {
                id: `pay-${Date.now()}`,
                date: todayISO(),
                amount: applied,
                mode,
                note: note.trim() || 'Balance payment collected',
              },
            ],
          };
        })
      );
      pushToast('Payment Recorded', `₹${amount.toLocaleString('en-IN')} added to rental ledger.`);
    },
    [pushToast]
  );

  const markOrderReturned = useCallback(
    (
      orderId: string,
      condition: ReturnCondition,
      notes: string,
      settleRemaining = false,
      paymentMode: PaymentEntry['mode'] = 'UPI'
    ) => {
      let targetCode = '';
      setOrders((prev) =>
        prev.map((order) => {
          if (order.id !== orderId) return order;
          targetCode = order.bookingCode;
          const remaining = Math.max(0, order.totalRent - order.advancePaid);
          const nextPayments =
            settleRemaining && remaining > 0
              ? [
                  ...order.paymentHistory,
                  {
                    id: `pay-${Date.now()}`,
                    date: todayISO(),
                    amount: remaining,
                    mode: paymentMode,
                    note: 'Final balance settled on costume return',
                  },
                ]
              : order.paymentHistory;

          return {
            ...order,
            status: 'Returned',
            actualReturnDate: todayISO(),
            returnCondition: condition,
            returnNotes: notes.trim(),
            advancePaid: settleRemaining ? order.totalRent : order.advancePaid,
            paymentHistory: nextPayments,
          };
        })
      );
      pushToast(
        `${targetCode || 'Order'} Marked Returned`,
        'Costume units have been restored to live available stock.'
      );
    },
    [pushToast]
  );

  const updateOrderStatus = useCallback(
    (orderId: string, status: RentalStatus) => {
      setOrders((prev) =>
        prev.map((order) =>
          order.id === orderId
            ? {
                ...order,
                status,
                actualReturnDate: status === 'Returned' ? todayISO() : order.actualReturnDate,
              }
            : order
        )
      );
      pushToast('Order Status Updated', `Rental transitioned to ${status}.`);
    },
    [pushToast]
  );

  const adjustInventoryStock = useCallback(
    (costumeId: string, delta: number) => {
      const allocated = allocatedByCostume.get(costumeId) ?? 0;
      setInventory((prev) =>
        prev.map((item) => {
          if (item.id !== costumeId) return item;
          const nextTotal = Math.max(allocated, item.totalStock + delta);
          return { ...item, totalStock: nextTotal };
        })
      );
    },
    [allocatedByCostume]
  );

  const addInventoryItem = useCallback(
    (item: Omit<InventoryItem, 'id'>) => {
      const created: InventoryItem = {
        ...item,
        id: `inv-${Date.now()}`,
      };
      setInventory((prev) => [created, ...prev]);
      pushToast('Costume Added to Catalog', `${created.name} (${created.sku}) is now live.`);
      return created;
    },
    [pushToast]
  );

  const updateInventoryItem = useCallback(
    (id: string, patch: Partial<InventoryItem>) => {
      setInventory((prev) => prev.map((item) => (item.id === id ? { ...item, ...patch } : item)));
      pushToast('Inventory Updated', 'Costume specifications and stock levels saved.');
    },
    [pushToast]
  );

  const addCustomer = useCallback(
    (customer: Omit<Customer, 'id' | 'createdAt'>) => {
      const created: Customer = {
        ...customer,
        id: `cust-${Date.now()}`,
        createdAt: todayISO(),
      };
      setCustomers((prev) => [created, ...prev]);
      pushToast('Customer Saved', `${created.name} added to CRM directory.`);
      return created;
    },
    [pushToast]
  );

  const updateCustomer = useCallback(
    (id: string, patch: Partial<Customer>) => {
      setCustomers((prev) => prev.map((c) => (c.id === id ? { ...c, ...patch } : c)));
      pushToast('Customer Profile Updated', 'Contact and organization details saved.');
    },
    [pushToast]
  );

  const updateWhatsAppConfig = useCallback(
    (patch: Partial<WhatsAppConfig>) => {
      setWhatsAppConfig((prev) => ({
        ...prev,
        ...patch,
        templates: patch.templates ? { ...prev.templates, ...patch.templates } : prev.templates,
      }));
      pushToast('WhatsApp Settings Saved', 'Templates and API preferences updated.');
    },
    [pushToast]
  );

  const logWhatsAppMessage = useCallback(
    (entry: Omit<WhatsAppLogEntry, 'id' | 'sentAt'>) => {
      const now = new Date();
      const sentAt = `${todayISO()} ${String(now.getHours()).padStart(2, '0')}:${String(
        now.getMinutes()
      ).padStart(2, '0')}`;
      setWhatsAppLogs((prev) => [
        {
          ...entry,
          id: `wa-${Date.now()}`,
          sentAt,
        },
        ...prev,
      ]);
    },
    []
  );

  const resetDemoData = useCallback(() => {
    setInventory(INITIAL_INVENTORY);
    setCustomers(INITIAL_CUSTOMERS);
    setOrders(INITIAL_ORDERS);
    setWhatsAppConfig(INITIAL_WHATSAPP_CONFIG);
    setWhatsAppLogs(INITIAL_WHATSAPP_LOGS);
    try {
      window.localStorage.removeItem(STORAGE_KEY);
    } catch {
      // ignore
    }
    pushToast('Sample Data Restored', 'All demo costumes, customers, and rentals have been reset.');
  }, [pushToast]);

  const addToBag = useCallback(
    (costumeId: string, size: string, quantity = 1, openDrawer = true) => {
      const costume = inventory.find((i) => i.id === costumeId);
      if (!costume) return;
      const available = getAvailableStock(costumeId);
      if (available <= 0) {
        pushToast('Currently Out of Stock', `${costume.name} has no available sets today.`, 'warning');
        return;
      }
      const chosenSize = size || costume.sizes[0] || 'Standard';
      const key = `${costumeId}::${chosenSize}`;
      setBag((prev) => {
        const existing = prev.find((b) => b.key === key);
        if (existing) {
          const nextQty = Math.min(available, existing.quantity + quantity);
          return prev.map((b) => (b.key === key ? { ...b, quantity: nextQty } : b));
        }
        return [...prev, { key, costumeId, size: chosenSize, quantity: Math.min(available, quantity) }];
      });
      pushToast('Added to Rental Bag', `${costume.name} (${chosenSize})`);
      if (openDrawer) setBagOpen(true);
    },
    [inventory, getAvailableStock, pushToast]
  );

  const addManyToBag = useCallback(
    (items: { costumeId: string; size: string; quantity?: number }[], label?: string) => {
      let addedCount = 0;
      setBag((prev) => {
        const next = [...prev];
        for (const entry of items) {
          const costume = inventory.find((i) => i.id === entry.costumeId);
          if (!costume) continue;
          const avail = getAvailableStock(entry.costumeId);
          if (avail <= 0) continue;
          const sz = entry.size || costume.sizes[0] || 'Standard';
          const key = `${entry.costumeId}::${sz}`;
          const qty = entry.quantity ?? 1;
          const idx = next.findIndex((b) => b.key === key);
          if (idx >= 0) {
            next[idx] = { ...next[idx], quantity: Math.min(avail, next[idx].quantity + qty) };
          } else {
            next.push({ key, costumeId: entry.costumeId, size: sz, quantity: Math.min(avail, qty) });
          }
          addedCount += 1;
        }
        return next;
      });
      if (addedCount > 0) {
        pushToast(
          label ? `${label} Added to Bag` : 'Full Look Added to Bag',
          `${addedCount} coordinated costume${addedCount === 1 ? '' : 's'} ready for rental checkout.`
        );
        setBagOpen(true);
      }
    },
    [inventory, getAvailableStock, pushToast]
  );

  const updateBagQty = useCallback(
    (key: string, delta: number) => {
      setBag((prev) =>
        prev
          .map((item) => {
            if (item.key !== key) return item;
            const avail = getAvailableStock(item.costumeId);
            const nextQty = Math.min(Math.max(0, item.quantity + delta), Math.max(1, avail));
            return { ...item, quantity: nextQty };
          })
          .filter((item) => item.quantity > 0)
      );
    },
    [getAvailableStock]
  );

  const removeFromBag = useCallback((key: string) => {
    setBag((prev) => prev.filter((item) => item.key !== key));
  }, []);

  const clearBag = useCallback(() => {
    setBag([]);
  }, []);

  const checkoutBag = useCallback(
    (input: BagCheckoutInput) => {
      if (bag.length === 0) {
        return { ok: false, error: 'Your rental bag is empty.' };
      }

      const orderItems: RentalOrderItem[] = [];
      let totalDeposit = 0;

      for (const bagItem of bag) {
        const costume = inventory.find((i) => i.id === bagItem.costumeId);
        if (!costume) {
          return { ok: false, error: 'One of the costumes in your bag is no longer available.' };
        }
        const avail = getAvailableStock(costume.id);
        if (bagItem.quantity > avail) {
          return {
            ok: false,
            error: `Only ${avail} unit${avail === 1 ? '' : 's'} left for ${costume.name}.`,
          };
        }
        orderItems.push({
          costumeId: costume.id,
          costumeName: costume.name,
          sku: costume.sku,
          size: bagItem.size,
          quantity: bagItem.quantity,
          dailyRate: costume.dailyRate,
        });
        totalDeposit += costume.depositAmount * bagItem.quantity;
      }

      const cleanPhone = input.newCustomer.phone.replace(/\D/g, '').slice(-10);
      let customer = customers.find(
        (c) => c.phone.replace(/\D/g, '').slice(-10) === cleanPhone && cleanPhone.length === 10
      );
      if (!customer) {
        customer = {
          id: `cust-${Date.now()}`,
          name: input.newCustomer.name.trim(),
          phone: cleanPhone || input.newCustomer.phone.trim(),
          type: input.newCustomer.type,
          organization: input.newCustomer.organization.trim() || 'Individual Booking',
          idProofType: input.newCustomer.idProofType,
          idProofLast4: input.newCustomer.idProofLast4.trim() || '0000',
          cityArea: input.newCustomer.cityArea.trim() || 'Local',
          notes: '',
          createdAt: todayISO(),
        };
        setCustomers((prev) => [customer!, ...prev]);
      }

      const rentalDays = calcDaysBetween(input.pickupDate, input.expectedReturnDate);
      const totalRent = orderItems.reduce(
        (sum, line) => sum + line.dailyRate * line.quantity * rentalDays,
        0
      );
      const clampedAdvance = Math.max(0, Math.min(input.advancePaid, totalRent));
      const nextNum = 2401 + orders.length;
      const bookingCode = `RCH-${nextNum}`;

      const paymentHistory: PaymentEntry[] =
        clampedAdvance > 0
          ? [
              {
                id: `pay-${Date.now()}`,
                date: todayISO(),
                amount: clampedAdvance,
                mode: input.paymentMode,
                note: 'Advance received at rental bag checkout',
              },
            ]
          : [];

      const newOrder: RentalOrder = {
        id: `ord-${Date.now()}`,
        bookingCode,
        customerId: customer.id,
        items: orderItems,
        pickupDate: input.pickupDate,
        expectedReturnDate: input.expectedReturnDate,
        rentalDays,
        totalRent,
        securityDeposit: totalDeposit,
        advancePaid: clampedAdvance,
        status: 'Reserved',
        eventOccasion: input.eventOccasion.trim() || 'Stage and School Function',
        paymentHistory,
        createdAt: todayISO(),
      };

      setOrders((prev) => [newOrder, ...prev]);
      setBag([]);
      pushToast(
        `Booking ${bookingCode} Confirmed`,
        `${orderItems.length} costume style${orderItems.length === 1 ? '' : 's'} reserved for ${customer.name}.`
      );
      return { ok: true, order: newOrder, customer };
    },
    [bag, inventory, customers, orders.length, getAvailableStock, pushToast]
  );

  const value: RentalContextValue = {
    inventory,
    customers,
    orders,
    whatsAppConfig,
    whatsAppLogs,
    toasts,
    hydrated,
    bag,
    bagOpen,
    setBagOpen,
    addToBag,
    addManyToBag,
    updateBagQty,
    removeFromBag,
    clearBag,
    checkoutBag,
    getAllocatedStock,
    getAvailableStock,
    getCustomerById,
    createBooking,
    recordPayment,
    markOrderReturned,
    updateOrderStatus,
    adjustInventoryStock,
    addInventoryItem,
    updateInventoryItem,
    addCustomer,
    updateCustomer,
    updateWhatsAppConfig,
    logWhatsAppMessage,
    pushToast,
    dismissToast,
    resetDemoData,
  };

  return <RentalContext.Provider value={value}>{children}</RentalContext.Provider>;
}

export function useRentalStore() {
  const ctx = useContext(RentalContext);
  if (!ctx) {
    throw new Error('useRentalStore must be used inside RentalProvider');
  }
  return ctx;
}

export const COSTUME_CATEGORIES: CostumeCategory[] = [
  'Wedding Bridal',
  'Wedding Guest',
  'Haldi Mehendi',
  'Festive Party',
  'Sarees Ethnic',
  'Kids Mythological',
  'School Annual Day',
  'Classical Dance',
  'Drama Historical',
  'Folk Regional',
];

export const SIZE_GROUPS: SizeGroup[] = [
  'Kids 3–6 yrs',
  'Kids 7–10 yrs',
  'Kids 11–14 yrs',
  'Adults S–M',
  'Adults L–XL',
  'Free Size',
];
