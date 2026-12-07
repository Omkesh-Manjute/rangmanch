'use client';

import React, { useMemo, useState } from 'react';
import { Check, MessageSquare } from 'lucide-react';
import { COSTUME_CATEGORIES, SIZE_GROUPS, useRentalStore } from '../rental-provider';
import { AnimatedDropdown, SlideDrawer } from '../ui-controls';
import type {
  AudienceType,
  CostumeCategory,
  Customer,
  CustomerType,
  InventoryItem,
  PaymentEntry,
  RentalOrder,
  ReturnCondition,
  SizeGroup,
} from '@/lib/types';
import { formatDateShort, formatINR } from '@/lib/whatsapp';

function todayPlus(days: number): string {
  const d = new Date();
  d.setDate(d.getDate() + days);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(
    d.getDate()
  ).padStart(2, '0')}`;
}

/* -------------------------------------------------------------------------- */
/* 1. NEW RENTAL BOOKING DRAWER                                               */
/* -------------------------------------------------------------------------- */

function NewBookingForm({ onClose }: { onClose: () => void }) {
  const { inventory, customers, getAvailableStock, createBooking } = useRentalStore();
  const initialCostume = inventory.find((i) => getAvailableStock(i.id) > 0) ?? inventory[0];

  const [customerMode, setCustomerMode] = useState<'existing' | 'new'>('existing');
  const [selectedCustomerId, setSelectedCustomerId] = useState(customers[0]?.id ?? '');
  const [newName, setNewName] = useState('');
  const [newPhone, setNewPhone] = useState('');
  const [newType, setNewType] = useState<CustomerType>('Individual / Parent');
  const [newOrg, setNewOrg] = useState('');
  const [newIdType, setNewIdType] = useState<Customer['idProofType']>('Aadhaar Card');
  const [newIdLast4, setNewIdLast4] = useState('');
  const [newCity, setNewCity] = useState('');

  const [costumeId, setCostumeId] = useState(initialCostume?.id ?? '');
  const [size, setSize] = useState(initialCostume?.sizes[0] ?? 'Standard');
  const [quantity, setQuantity] = useState(1);
  const [pickupDate, setPickupDate] = useState(() => todayPlus(0));
  const [returnDate, setReturnDate] = useState(() => todayPlus(2));
  const [initialStatus, setInitialStatus] = useState<'Out on Rent' | 'Reserved'>('Out on Rent');
  const [advancePaid, setAdvancePaid] = useState(String(initialCostume?.dailyRate ?? 0));
  const [paymentMode, setPaymentMode] = useState<PaymentEntry['mode']>('UPI');
  const [eventOccasion, setEventOccasion] = useState(initialCostume?.occasion ?? '');
  const [error, setError] = useState('');

  const selectedCostume = inventory.find((i) => i.id === costumeId);
  const availableQty = selectedCostume ? getAvailableStock(selectedCostume.id) : 0;

  const rentalDays = useMemo(() => {
    const s = new Date(pickupDate + 'T00:00:00').getTime();
    const e = new Date(returnDate + 'T00:00:00').getTime();
    if (Number.isNaN(s) || Number.isNaN(e)) return 1;
    return Math.max(1, Math.round((e - s) / (1000 * 60 * 60 * 24)));
  }, [pickupDate, returnDate]);

  const totalRent = selectedCostume ? selectedCostume.dailyRate * quantity * rentalDays : 0;
  const securityDeposit = selectedCostume ? selectedCostume.depositAmount * quantity : 0;
  const balanceDue = Math.max(0, totalRent - (Number(advancePaid) || 0));

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    if (!selectedCostume) {
      setError('Select a costume from inventory.');
      return;
    }
    if (customerMode === 'new' && (!newName.trim() || newPhone.replace(/\D/g, '').length < 10)) {
      setError('Enter full name and a valid 10-digit WhatsApp mobile number.');
      return;
    }

    const res = createBooking({
      existingCustomerId: customerMode === 'existing' ? selectedCustomerId : undefined,
      newCustomer:
        customerMode === 'new'
          ? {
              name: newName,
              phone: newPhone,
              type: newType,
              organization: newOrg || 'Walk-in Customer',
              idProofType: newIdType,
              idProofLast4: newIdLast4 || '0000',
              cityArea: newCity || 'Pune',
            }
          : undefined,
      costumeId: selectedCostume.id,
      size: size || selectedCostume.sizes[0] || 'Standard',
      quantity,
      pickupDate,
      expectedReturnDate: returnDate,
      advancePaid: Number(advancePaid) || 0,
      paymentMode,
      eventOccasion,
      initialStatus,
    });

    if (!res.ok) {
      setError(res.error ?? 'Could not save booking.');
      return;
    }
    onClose();
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-5">
      <div>
        <span className="block text-xs font-medium text-[#57534E] mb-2">Customer Record</span>
        <div className="inline-flex p-1 bg-[#F2EFE9] border border-[#E5DFD5] rounded-md gap-1">
          <button
            type="button"
            onClick={() => setCustomerMode('existing')}
            className={`px-3.5 py-1.5 text-xs font-medium rounded-sm transition-colors cursor-pointer whitespace-nowrap ${
              customerMode === 'existing'
                ? 'bg-white text-[#1C1917] shadow-xs'
                : 'text-[#57534E] hover:text-[#1C1917]'
            }`}
          >
            Existing Customer
          </button>
          <button
            type="button"
            onClick={() => setCustomerMode('new')}
            className={`px-3.5 py-1.5 text-xs font-medium rounded-sm transition-colors cursor-pointer whitespace-nowrap ${
              customerMode === 'new'
                ? 'bg-white text-[#1C1917] shadow-xs'
                : 'text-[#57534E] hover:text-[#1C1917]'
            }`}
          >
            Add New Customer
          </button>
        </div>
      </div>

      {customerMode === 'existing' ? (
        <AnimatedDropdown
          label="Select Customer / School"
          value={selectedCustomerId}
          onChange={setSelectedCustomerId}
          options={customers.map((c) => ({
            value: c.id,
            label: `${c.name} (${c.organization})`,
            meta: c.phone,
          }))}
        />
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 p-4 bg-white border border-[#E5DFD5] rounded-md">
          <div>
            <label className="block text-xs font-medium text-[#57534E] mb-1">Full Name *</label>
            <input
              type="text"
              value={newName}
              onChange={(e) => setNewName(e.target.value)}
              placeholder="Customer / Teacher name"
              className="w-full h-[40px] px-3 bg-[#FAF8F5] border border-[#E5DFD5] rounded-md text-sm focus:border-[#9F1239] focus:outline-none"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-[#57534E] mb-1">WhatsApp Phone *</label>
            <input
              type="tel"
              value={newPhone}
              onChange={(e) => setNewPhone(e.target.value)}
              placeholder="10-digit mobile"
              className="w-full h-[40px] px-3 bg-[#FAF8F5] border border-[#E5DFD5] rounded-md text-sm font-mono tabular-nums focus:border-[#9F1239] focus:outline-none"
            />
          </div>
          <AnimatedDropdown
            label="Category"
            value={newType}
            onChange={(v) => setNewType(v as CustomerType)}
            options={[
              { value: 'Individual / Parent', label: 'Individual / Parent' },
              { value: 'School / Institution', label: 'School / Institution' },
              { value: 'Dance Academy / Theatre', label: 'Dance Academy / Theatre' },
            ]}
          />
          <div>
            <label className="block text-xs font-medium text-[#57534E] mb-1">School / Organization</label>
            <input
              type="text"
              value={newOrg}
              onChange={(e) => setNewOrg(e.target.value)}
              placeholder="School or academy name"
              className="w-full h-[40px] px-3 bg-[#FAF8F5] border border-[#E5DFD5] rounded-md text-sm focus:border-[#9F1239] focus:outline-none"
            />
          </div>
          <AnimatedDropdown
            label="ID Proof"
            value={newIdType}
            onChange={(v) => setNewIdType(v as Customer['idProofType'])}
            options={[
              { value: 'Aadhaar Card', label: 'Aadhaar Card' },
              { value: 'School ID', label: 'School ID' },
              { value: 'Driving License', label: 'Driving License' },
              { value: 'PAN Card', label: 'PAN Card' },
            ]}
          />
          <div className="grid grid-cols-2 gap-2">
            <div>
              <label className="block text-xs font-medium text-[#57534E] mb-1">Last 4 Digits</label>
              <input
                type="text"
                maxLength={4}
                value={newIdLast4}
                onChange={(e) => setNewIdLast4(e.target.value)}
                placeholder="4821"
                className="w-full h-[40px] px-3 bg-[#FAF8F5] border border-[#E5DFD5] rounded-md text-sm font-mono tabular-nums focus:border-[#9F1239] focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#57534E] mb-1">Area</label>
              <input
                type="text"
                value={newCity}
                onChange={(e) => setNewCity(e.target.value)}
                placeholder="Pune"
                className="w-full h-[40px] px-3 bg-[#FAF8F5] border border-[#E5DFD5] rounded-md text-sm focus:border-[#9F1239] focus:outline-none"
              />
            </div>
          </div>
        </div>
      )}

      <div className="space-y-3.5 pt-3 border-t border-[#E5DFD5]">
        <AnimatedDropdown
          label="Select Costume"
          value={costumeId}
          onChange={(id) => {
            setCostumeId(id);
            const found = inventory.find((i) => i.id === id);
            if (found) {
              setSize(found.sizes[0] ?? 'Standard');
              setQuantity(1);
              setEventOccasion(found.occasion);
            }
          }}
          options={inventory.map((item) => {
            const avail = getAvailableStock(item.id);
            return {
              value: item.id,
              label: item.name,
              meta: `${avail} left · ${formatINR(item.dailyRate)}/d`,
            };
          })}
        />

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
          <AnimatedDropdown
            label="Size"
            value={size}
            onChange={setSize}
            options={(selectedCostume?.sizes ?? ['Standard']).map((s) => ({
              value: s,
              label: s,
            }))}
          />
          <div>
            <label className="block text-xs font-medium text-[#57534E] mb-1.5">
              Quantity (Max {availableQty})
            </label>
            <input
              type="number"
              min={1}
              max={Math.max(1, availableQty)}
              value={quantity}
              onChange={(e) => setQuantity(Math.max(1, Number(e.target.value) || 1))}
              className="w-full h-[42px] px-3 bg-white border border-[#E5DFD5] rounded-md text-sm font-mono tabular-nums focus:border-[#9F1239] focus:outline-none"
            />
          </div>
          <AnimatedDropdown
            label="Initial Status"
            value={initialStatus}
            onChange={(v) => setInitialStatus(v as 'Out on Rent' | 'Reserved')}
            options={[
              { value: 'Out on Rent', label: 'Out on Rent (Handed Over)' },
              { value: 'Reserved', label: 'Reserved (Future Pickup)' },
            ]}
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
          <div>
            <label className="block text-xs font-medium text-[#57534E] mb-1.5">Pickup Date</label>
            <input
              type="date"
              value={pickupDate}
              onChange={(e) => setPickupDate(e.target.value)}
              required
              className="w-full h-[42px] px-3 bg-white border border-[#E5DFD5] rounded-md text-sm font-mono tabular-nums focus:border-[#9F1239] focus:outline-none"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-[#57534E] mb-1.5">Return Due Date</label>
            <input
              type="date"
              value={returnDate}
              min={pickupDate}
              onChange={(e) => setReturnDate(e.target.value)}
              required
              className="w-full h-[42px] px-3 bg-white border border-[#E5DFD5] rounded-md text-sm font-mono tabular-nums focus:border-[#9F1239] focus:outline-none"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-[#57534E] mb-1.5">Event / Function</label>
            <input
              type="text"
              value={eventOccasion}
              onChange={(e) => setEventOccasion(e.target.value)}
              placeholder="Annual Day / Drama"
              className="w-full h-[42px] px-3 bg-white border border-[#E5DFD5] rounded-md text-sm focus:border-[#9F1239] focus:outline-none"
            />
          </div>
        </div>
      </div>

      <div className="bg-white border border-[#E5DFD5] rounded-md p-4 space-y-3">
        <div className="flex items-center justify-between text-sm">
          <span className="text-[#57534E]">
            Total Rent ({quantity} × {rentalDays} day{rentalDays > 1 ? 's' : ''})
          </span>
          <span className="font-mono tabular-nums font-semibold text-[#1C1917]">
            {formatINR(totalRent)}
          </span>
        </div>
        <div className="flex items-center justify-between text-xs text-[#57534E]">
          <span>Refundable Security Deposit</span>
          <span className="font-mono tabular-nums">{formatINR(securityDeposit)}</span>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2 border-t border-[#F2EFE9]">
          <div>
            <label className="block text-xs font-medium text-[#57534E] mb-1">Advance Paid (₹)</label>
            <input
              type="number"
              min={0}
              max={totalRent}
              value={advancePaid}
              onChange={(e) => setAdvancePaid(e.target.value)}
              className="w-full h-[40px] px-3 bg-[#FAF8F5] border border-[#E5DFD5] rounded-md text-sm font-mono tabular-nums focus:border-[#9F1239] focus:outline-none"
            />
          </div>
          <AnimatedDropdown
            label="Payment Mode"
            value={paymentMode}
            onChange={(v) => setPaymentMode(v as PaymentEntry['mode'])}
            options={[
              { value: 'UPI', label: 'UPI' },
              { value: 'Cash', label: 'Cash' },
              { value: 'Card', label: 'Card' },
              { value: 'Bank Transfer', label: 'Bank Transfer' },
            ]}
          />
        </div>
        <div className="flex items-center justify-between text-sm pt-2 border-t border-[#F2EFE9]">
          <span className="font-medium text-[#1C1917]">Remaining Balance Due</span>
          <span className="font-mono tabular-nums font-semibold text-[#9F1239]">
            {formatINR(balanceDue)}
          </span>
        </div>
      </div>

      {error && (
        <p className="text-xs font-medium text-[#B91C1C] bg-[#FEF2F2] border border-[#FECACA] rounded-md px-3.5 py-2.5">
          {error}
        </p>
      )}

      <div className="flex items-center justify-end gap-3 pt-2">
        <button
          type="button"
          onClick={onClose}
          className="px-4 py-2.5 text-sm font-medium text-[#1C1917] bg-white border border-[#E5DFD5] hover:bg-[#F2EFE9] rounded-md transition-colors cursor-pointer"
        >
          Cancel
        </button>
        <button
          type="submit"
          disabled={availableQty === 0}
          className="px-5 py-2.5 text-sm font-medium text-white bg-[#9F1239] hover:bg-[#881337] disabled:bg-[#A8A29E] rounded-md transition-colors cursor-pointer"
        >
          Save Rental Order
        </button>
      </div>
    </form>
  );
}

export function NewBookingDrawer({
  open,
  onClose,
}: {
  open: boolean;
  onClose: () => void;
}) {
  return (
    <SlideDrawer
      open={open}
      onClose={onClose}
      title="New Counter Rental Booking"
      subtitle="Issue costumes immediately or reserve upcoming sets with automatic stock deduction."
      widthClass="max-w-xl"
    >
      {open && <NewBookingForm onClose={onClose} />}
    </SlideDrawer>
  );
}

/* -------------------------------------------------------------------------- */
/* 2. COLLECT BALANCE PAYMENT DRAWER                                          */
/* -------------------------------------------------------------------------- */

function CollectPaymentForm({
  order,
  onClose,
}: {
  order: RentalOrder;
  onClose: () => void;
}) {
  const { recordPayment } = useRentalStore();
  const remaining = Math.max(0, order.totalRent - order.advancePaid);
  const [amount, setAmount] = useState(String(remaining));
  const [mode, setMode] = useState<PaymentEntry['mode']>('UPI');
  const [note, setNote] = useState('');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const numeric = Number(amount) || 0;
    if (numeric <= 0) return;
    recordPayment(order.id, numeric, mode, note);
    onClose();
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-5">
      <div className="bg-white border border-[#E5DFD5] rounded-md p-4 grid grid-cols-3 gap-3 text-sm">
        <div>
          <p className="text-xs text-[#57534E]">Total Rent</p>
          <p className="font-mono tabular-nums font-semibold text-[#1C1917] mt-0.5">
            {formatINR(order.totalRent)}
          </p>
        </div>
        <div>
          <p className="text-xs text-[#57534E]">Paid So Far</p>
          <p className="font-mono tabular-nums font-semibold text-[#15803D] mt-0.5">
            {formatINR(order.advancePaid)}
          </p>
        </div>
        <div>
          <p className="text-xs text-[#57534E]">Balance Due</p>
          <p className="font-mono tabular-nums font-semibold text-[#B45309] mt-0.5">
            {formatINR(remaining)}
          </p>
        </div>
      </div>

      <div className="space-y-3.5">
        <div>
          <label className="block text-xs font-medium text-[#57534E] mb-1.5">
            Amount Receiving Now (₹)
          </label>
          <input
            type="number"
            min={1}
            max={remaining}
            required
            value={amount}
            onChange={(e) => setAmount(e.target.value)}
            className="w-full h-[42px] px-3 bg-white border border-[#E5DFD5] focus:border-[#9F1239] focus:outline-none rounded-md text-sm font-mono tabular-nums"
          />
        </div>

        <AnimatedDropdown
          label="Payment Mode"
          value={mode}
          onChange={(v) => setMode(v as PaymentEntry['mode'])}
          options={[
            { value: 'UPI', label: 'UPI' },
            { value: 'Cash', label: 'Cash' },
            { value: 'Card', label: 'Card' },
            { value: 'Bank Transfer', label: 'Bank Transfer' },
          ]}
        />

        <div>
          <label className="block text-xs font-medium text-[#57534E] mb-1.5">
            Receipt / Reference Note
          </label>
          <input
            type="text"
            value={note}
            onChange={(e) => setNote(e.target.value)}
            placeholder="e.g. UPI ref / counter cash receipt"
            className="w-full h-[42px] px-3 bg-white border border-[#E5DFD5] focus:border-[#9F1239] focus:outline-none rounded-md text-sm"
          />
        </div>
      </div>

      {order.paymentHistory.length > 0 && (
        <div className="pt-3 border-t border-[#E5DFD5]">
          <p className="text-xs font-medium text-[#57534E] mb-2">Previous Payments</p>
          <div className="space-y-2">
            {order.paymentHistory.map((p) => (
              <div
                key={p.id}
                className="bg-white border border-[#E5DFD5] rounded-md px-3.5 py-2.5 flex items-center justify-between text-xs"
              >
                <div>
                  <p className="font-medium text-[#1C1917]">{p.note}</p>
                  <p className="text-[#57534E] mt-0.5">
                    {formatDateShort(p.date)} · {p.mode}
                  </p>
                </div>
                <span className="font-mono tabular-nums font-semibold text-[#15803D]">
                  {formatINR(p.amount)}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}

      <div className="flex items-center justify-end gap-3 pt-2">
        <button
          type="button"
          onClick={onClose}
          className="px-4 py-2.5 text-sm font-medium text-[#1C1917] bg-white border border-[#E5DFD5] hover:bg-[#F2EFE9] rounded-md cursor-pointer"
        >
          Cancel
        </button>
        <button
          type="submit"
          disabled={remaining <= 0}
          className="px-5 py-2.5 text-sm font-medium text-white bg-[#9F1239] hover:bg-[#881337] disabled:bg-[#A8A29E] rounded-md cursor-pointer"
        >
          Record Payment
        </button>
      </div>
    </form>
  );
}

export function CollectPaymentDrawer({
  order,
  customer,
  onClose,
}: {
  order: RentalOrder | null;
  customer: Customer | null;
  onClose: () => void;
}) {
  return (
    <SlideDrawer
      open={Boolean(order)}
      onClose={onClose}
      title={order ? `Collect Balance · ${order.bookingCode}` : 'Collect Balance'}
      subtitle={customer ? `${customer.name} (${customer.organization})` : undefined}
      widthClass="max-w-md"
    >
      {order && (
        <CollectPaymentForm
          key={`${order.id}-${order.advancePaid}`}
          order={order}
          onClose={onClose}
        />
      )}
    </SlideDrawer>
  );
}

/* -------------------------------------------------------------------------- */
/* 3. MARK RETURNED & STOCK RESTORE DRAWER                                    */
/* -------------------------------------------------------------------------- */

function MarkReturnedForm({
  order,
  customer,
  onClose,
}: {
  order: RentalOrder;
  customer: Customer | null;
  onClose: () => void;
}) {
  const { markOrderReturned } = useRentalStore();
  const remaining = Math.max(0, order.totalRent - order.advancePaid);
  const [condition, setCondition] = useState<ReturnCondition>('Good Condition');
  const [notes, setNotes] = useState('');
  const [settleBalance, setSettleBalance] = useState(remaining > 0);
  const [payMode, setPayMode] = useState<PaymentEntry['mode']>('UPI');

  const handleConfirm = (e: React.FormEvent) => {
    e.preventDefault();
    markOrderReturned(order.id, condition, notes, settleBalance, payMode);
    onClose();
  };

  return (
    <form onSubmit={handleConfirm} className="space-y-5">
      <div className="bg-white border border-[#E5DFD5] rounded-md p-4 space-y-2 text-sm">
        <p className="font-medium text-[#1C1917]">{customer?.name}</p>
        {order.items.map((it) => (
          <div key={it.sku} className="flex items-center justify-between text-xs text-[#57534E]">
            <span>
              {it.costumeName} ({it.size})
            </span>
            <span className="font-mono tabular-nums font-semibold text-[#1C1917]">
              {it.quantity} set{it.quantity > 1 ? 's' : ''}
            </span>
          </div>
        ))}
        <div className="pt-2 border-t border-[#F2EFE9] flex items-center justify-between text-xs">
          <span className="text-[#57534E]">Security Deposit Held</span>
          <span className="font-mono tabular-nums font-semibold text-[#1C1917]">
            {formatINR(order.securityDeposit)}
          </span>
        </div>
      </div>

      <AnimatedDropdown
        label="Inspection Condition"
        value={condition}
        onChange={(v) => setCondition(v as ReturnCondition)}
        options={[
          { value: 'Good Condition', label: 'Good Condition (Ready for Steam Press)' },
          { value: 'Needs Dry Cleaning', label: 'Needs Dry Cleaning' },
          { value: 'Minor Repair Needed', label: 'Minor Stitching / Prop Repair Needed' },
        ]}
      />

      <div>
        <label className="block text-xs font-medium text-[#57534E] mb-1.5">
          Accessory and Deposit Settlement Notes
        </label>
        <textarea
          rows={3}
          value={notes}
          onChange={(e) => setNotes(e.target.value)}
          placeholder="e.g. All pagdis, belts, and dupattas counted; deposit refunded."
          className="w-full p-3 bg-white border border-[#E5DFD5] focus:border-[#9F1239] focus:outline-none rounded-md text-sm"
        />
      </div>

      {remaining > 0 && (
        <div className="bg-white border border-[#E5DFD5] rounded-md p-4 space-y-3">
          <label className="flex items-start gap-3 cursor-pointer">
            <input
              type="checkbox"
              checked={settleBalance}
              onChange={(e) => setSettleBalance(e.target.checked)}
              className="mt-1 accent-[#9F1239]"
            />
            <span className="text-sm text-[#1C1917]">
              Mark remaining balance of{' '}
              <span className="font-mono tabular-nums font-semibold text-[#9F1239]">
                {formatINR(remaining)}
              </span>{' '}
              as collected upon return
            </span>
          </label>
          {settleBalance && (
            <AnimatedDropdown
              label="Settlement Mode"
              value={payMode}
              onChange={(v) => setPayMode(v as PaymentEntry['mode'])}
              options={[
                { value: 'UPI', label: 'UPI' },
                { value: 'Cash', label: 'Cash' },
                { value: 'Card', label: 'Card' },
                { value: 'Bank Transfer', label: 'Bank Transfer' },
              ]}
            />
          )}
        </div>
      )}

      <div className="flex items-center justify-end gap-3 pt-2">
        <button
          type="button"
          onClick={onClose}
          className="px-4 py-2.5 text-sm font-medium text-[#1C1917] bg-white border border-[#E5DFD5] hover:bg-[#F2EFE9] rounded-md cursor-pointer"
        >
          Cancel
        </button>
        <button
          type="submit"
          className="px-5 py-2.5 text-sm font-medium text-white bg-[#15803D] hover:bg-[#166534] rounded-md flex items-center gap-2 cursor-pointer"
        >
          <Check className="w-4 h-4" />
          Confirm Return and Restock
        </button>
      </div>
    </form>
  );
}

export function MarkReturnedDrawer({
  order,
  customer,
  onClose,
}: {
  order: RentalOrder | null;
  customer: Customer | null;
  onClose: () => void;
}) {
  return (
    <SlideDrawer
      open={Boolean(order)}
      onClose={onClose}
      title={order ? `Log Return · ${order.bookingCode}` : 'Log Return'}
      subtitle="Verify returned sets and restore units back into available shop inventory."
      widthClass="max-w-md"
    >
      {order && (
        <MarkReturnedForm key={order.id} order={order} customer={customer} onClose={onClose} />
      )}
    </SlideDrawer>
  );
}

/* -------------------------------------------------------------------------- */
/* 4. ADD / EDIT COSTUME INVENTORY DRAWER                                     */
/* -------------------------------------------------------------------------- */

function CostumeFormBody({
  editingItem,
  onClose,
}: {
  editingItem: InventoryItem | null;
  onClose: () => void;
}) {
  const { addInventoryItem, updateInventoryItem, getAllocatedStock } = useRentalStore();
  const [sku, setSku] = useState(
    () => editingItem?.sku ?? `RCH-NW${String(Math.floor(10 + Math.random() * 89))}`
  );
  const [name, setName] = useState(editingItem?.name ?? '');
  const [category, setCategory] = useState<CostumeCategory>(
    editingItem?.category ?? 'Kids Mythological'
  );
  const [audience, setAudience] = useState<AudienceType>(editingItem?.audience ?? 'Kids');
  const [selectedSizeGroups, setSelectedSizeGroups] = useState<SizeGroup[]>(
    editingItem?.sizeGroups ?? ['Kids 3–6 yrs', 'Kids 7–10 yrs', 'Kids 11–14 yrs']
  );
  const [occasion, setOccasion] = useState(
    editingItem?.occasion ?? 'School Annual Day and Stage Shows'
  );
  const [sizeRange, setSizeRange] = useState(
    editingItem?.sizeRange ?? 'Kids 4–14 yrs (Sizes 22–34)'
  );
  const [sizesText, setSizesText] = useState(
    editingItem ? editingItem.sizes.join(', ') : 'Kids 24 (5–6y), Kids 28 (7–9y), Kids 32 (10–12y)'
  );
  const [dailyRate, setDailyRate] = useState(String(editingItem?.dailyRate ?? 360));
  const [depositAmount, setDepositAmount] = useState(String(editingItem?.depositAmount ?? 600));
  const [totalStock, setTotalStock] = useState(String(editingItem?.totalStock ?? 12));
  const [fabricNotes, setFabricNotes] = useState(editingItem?.fabricNotes ?? '');
  const [includes, setIncludes] = useState(editingItem?.includes ?? '');

  const minAllowedStock = editingItem ? getAllocatedStock(editingItem.id) : 1;

  const toggleSizeGroup = (grp: SizeGroup) => {
    setSelectedSizeGroups((prev) =>
      prev.includes(grp) ? (prev.length > 1 ? prev.filter((g) => g !== grp) : prev) : [...prev, grp]
    );
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const parsedSizes = sizesText
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);

    const payload = {
      sku: sku.trim() || 'RCH-NEW',
      name: name.trim(),
      category,
      audience,
      occasion: occasion.trim() || 'Stage and Cultural Functions',
      sizeRange: sizeRange.trim() || 'Standard Sizes',
      sizes: parsedSizes.length > 0 ? parsedSizes : ['Standard'],
      sizeGroups: selectedSizeGroups.length > 0 ? selectedSizeGroups : (['Free Size'] as SizeGroup[]),
      dailyRate: Math.max(50, Number(dailyRate) || 350),
      depositAmount: Math.max(0, Number(depositAmount) || 500),
      totalStock: Math.max(minAllowedStock, Number(totalStock) || 1),
      fabricNotes: fabricNotes.trim() || 'Stage-grade tailored fabric, sanitized after every rental.',
      includes: includes.trim() || 'Complete costume set with matching accessories',
      swatchPalette:
        editingItem?.swatchPalette ?? (['#9F1239', '#1C1917', '#C89D3C'] as [string, string, string]),
      imageUrl: editingItem?.imageUrl,
    };

    if (editingItem) {
      updateInventoryItem(editingItem.id, payload);
    } else {
      addInventoryItem(payload);
    }
    onClose();
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
        <div>
          <label className="block text-xs font-medium text-[#57534E] mb-1.5">SKU Code</label>
          <input
            type="text"
            required
            value={sku}
            onChange={(e) => setSku(e.target.value)}
            className="w-full h-[42px] px-3 bg-white border border-[#E5DFD5] rounded-md text-sm font-mono uppercase focus:border-[#9F1239] focus:outline-none"
          />
        </div>
        <div className="sm:col-span-2">
          <label className="block text-xs font-medium text-[#57534E] mb-1.5">Costume Name *</label>
          <input
            type="text"
            required
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="e.g. Bal Hanuman Silk Costume Set"
            className="w-full h-[42px] px-3 bg-white border border-[#E5DFD5] rounded-md text-sm focus:border-[#9F1239] focus:outline-none"
          />
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
        <AnimatedDropdown
          label="Category"
          value={category}
          onChange={(v) => setCategory(v as CostumeCategory)}
          options={COSTUME_CATEGORIES.map((c) => ({ value: c, label: c }))}
        />
        <AnimatedDropdown
          label="Audience"
          value={audience}
          onChange={(v) => setAudience(v as AudienceType)}
          options={[
            { value: 'Kids', label: 'Kids Only' },
            { value: 'Kids and Adults', label: 'Kids and Adults' },
            { value: 'Adults', label: 'Adults Only' },
          ]}
        />
      </div>

      <div>
        <span className="block text-xs font-medium text-[#57534E] mb-1.5">Supported Size Groups</span>
        <div className="flex flex-wrap gap-1.5">
          {SIZE_GROUPS.map((grp) => {
            const active = selectedSizeGroups.includes(grp);
            return (
              <button
                key={grp}
                type="button"
                onClick={() => toggleSizeGroup(grp)}
                className={`px-2.5 py-1.5 text-xs font-medium rounded-sm border transition-colors cursor-pointer whitespace-nowrap ${
                  active
                    ? 'bg-[#1C1917] text-white border-[#1C1917]'
                    : 'bg-white text-[#57534E] border-[#E5DFD5] hover:border-[#1C1917]'
                }`}
              >
                {grp}
              </button>
            );
          })}
        </div>
      </div>

      <div>
        <label className="block text-xs font-medium text-[#57534E] mb-1.5">Occasion / Use</label>
        <input
          type="text"
          value={occasion}
          onChange={(e) => setOccasion(e.target.value)}
          className="w-full h-[42px] px-3 bg-white border border-[#E5DFD5] rounded-md text-sm focus:border-[#9F1239] focus:outline-none"
        />
      </div>

      <div className="grid grid-cols-3 gap-3">
        <div>
          <label className="block text-xs font-medium text-[#57534E] mb-1.5">Rate / Day (₹)</label>
          <input
            type="number"
            min={50}
            required
            value={dailyRate}
            onChange={(e) => setDailyRate(e.target.value)}
            className="w-full h-[42px] px-3 bg-white border border-[#E5DFD5] rounded-md text-sm font-mono tabular-nums focus:border-[#9F1239] focus:outline-none"
          />
        </div>
        <div>
          <label className="block text-xs font-medium text-[#57534E] mb-1.5">Deposit (₹)</label>
          <input
            type="number"
            min={0}
            required
            value={depositAmount}
            onChange={(e) => setDepositAmount(e.target.value)}
            className="w-full h-[42px] px-3 bg-white border border-[#E5DFD5] rounded-md text-sm font-mono tabular-nums focus:border-[#9F1239] focus:outline-none"
          />
        </div>
        <div>
          <label className="block text-xs font-medium text-[#57534E] mb-1.5">
            Total Stock {minAllowedStock > 1 ? `(Min ${minAllowedStock})` : ''}
          </label>
          <input
            type="number"
            min={minAllowedStock}
            required
            value={totalStock}
            onChange={(e) => setTotalStock(e.target.value)}
            className="w-full h-[42px] px-3 bg-white border border-[#E5DFD5] rounded-md text-sm font-mono tabular-nums focus:border-[#9F1239] focus:outline-none"
          />
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
        <div>
          <label className="block text-xs font-medium text-[#57534E] mb-1.5">Size Range Label</label>
          <input
            type="text"
            value={sizeRange}
            onChange={(e) => setSizeRange(e.target.value)}
            className="w-full h-[42px] px-3 bg-white border border-[#E5DFD5] rounded-md text-sm focus:border-[#9F1239] focus:outline-none"
          />
        </div>
        <div>
          <label className="block text-xs font-medium text-[#57534E] mb-1.5">
            Available Sizes (comma-separated)
          </label>
          <input
            type="text"
            value={sizesText}
            onChange={(e) => setSizesText(e.target.value)}
            className="w-full h-[42px] px-3 bg-white border border-[#E5DFD5] rounded-md text-sm focus:border-[#9F1239] focus:outline-none"
          />
        </div>
      </div>

      <div>
        <label className="block text-xs font-medium text-[#57534E] mb-1.5">Included Pieces and Props</label>
        <input
          type="text"
          value={includes}
          onChange={(e) => setIncludes(e.target.value)}
          placeholder="e.g. Kurta, Dhoti, Pagdi, Waist Belt"
          className="w-full h-[42px] px-3 bg-white border border-[#E5DFD5] rounded-md text-sm focus:border-[#9F1239] focus:outline-none"
        />
      </div>

      <div>
        <label className="block text-xs font-medium text-[#57534E] mb-1.5">Fabric and Care Notes</label>
        <textarea
          rows={3}
          value={fabricNotes}
          onChange={(e) => setFabricNotes(e.target.value)}
          className="w-full p-3 bg-white border border-[#E5DFD5] rounded-md text-sm focus:border-[#9F1239] focus:outline-none"
        />
      </div>

      <div className="flex items-center justify-end gap-3 pt-2">
        <button
          type="button"
          onClick={onClose}
          className="px-4 py-2.5 text-sm font-medium text-[#1C1917] bg-white border border-[#E5DFD5] hover:bg-[#F2EFE9] rounded-md cursor-pointer"
        >
          Cancel
        </button>
        <button
          type="submit"
          className="px-5 py-2.5 text-sm font-medium text-white bg-[#9F1239] hover:bg-[#881337] rounded-md cursor-pointer"
        >
          {editingItem ? 'Save Changes' : 'Add to Catalog'}
        </button>
      </div>
    </form>
  );
}

export function CostumeFormDrawer({
  open,
  editingItem,
  onClose,
}: {
  open: boolean;
  editingItem: InventoryItem | null;
  onClose: () => void;
}) {
  return (
    <SlideDrawer
      open={open}
      onClose={onClose}
      title={editingItem ? `Edit Costume · ${editingItem.sku}` : 'Add New Costume to Inventory'}
      subtitle="Changes immediately sync to both the Admin Inventory and Customer Storefront."
      widthClass="max-w-lg"
    >
      {open && (
        <CostumeFormBody
          key={editingItem?.id ?? 'new-costume'}
          editingItem={editingItem}
          onClose={onClose}
        />
      )}
    </SlideDrawer>
  );
}

/* -------------------------------------------------------------------------- */
/* 5. CUSTOMER LEDGER & ADD CUSTOMER DRAWERS                                  */
/* -------------------------------------------------------------------------- */

export function CustomerDetailDrawer({
  customer,
  onClose,
  onOpenWhatsApp,
}: {
  customer: Customer | null;
  onClose: () => void;
  onOpenWhatsApp: (customer: Customer, order?: RentalOrder) => void;
}) {
  const { orders } = useRentalStore();
  if (!customer) return null;

  const customerOrders = orders.filter((o) => o.customerId === customer.id);
  const totalSpent = customerOrders.reduce((s, o) => s + o.totalRent, 0);
  const totalPending = customerOrders.reduce(
    (s, o) => s + Math.max(0, o.totalRent - o.advancePaid),
    0
  );

  return (
    <SlideDrawer
      open={Boolean(customer)}
      onClose={onClose}
      title={customer.name}
      subtitle={`${customer.organization} · ${customer.type}`}
      widthClass="max-w-xl"
    >
      <div className="space-y-6">
        <div className="bg-white border border-[#E5DFD5] rounded-md p-4 grid grid-cols-2 sm:grid-cols-3 gap-4 text-sm">
          <div>
            <p className="text-xs text-[#57534E]">WhatsApp Mobile</p>
            <p className="font-mono tabular-nums font-semibold text-[#1C1917] mt-0.5">
              +91 {customer.phone}
            </p>
          </div>
          <div>
            <p className="text-xs text-[#57534E]">ID Proof Verified</p>
            <p className="font-medium text-[#1C1917] mt-0.5">
              {customer.idProofType} · ****{customer.idProofLast4}
            </p>
          </div>
          <div>
            <p className="text-xs text-[#57534E]">Location</p>
            <p className="font-medium text-[#1C1917] mt-0.5">{customer.cityArea}</p>
          </div>
        </div>

        <div className="grid grid-cols-3 gap-4 border-y border-[#E5DFD5] py-4">
          <div>
            <p className="text-xs text-[#57534E]">Total Rentals</p>
            <p className="font-mono tabular-nums text-xl font-semibold text-[#1C1917] mt-1">
              {customerOrders.length}
            </p>
          </div>
          <div>
            <p className="text-xs text-[#57534E]">Lifetime Billed</p>
            <p className="font-mono tabular-nums text-xl font-semibold text-[#1C1917] mt-1">
              {formatINR(totalSpent)}
            </p>
          </div>
          <div>
            <p className="text-xs text-[#57534E]">Pending Balance</p>
            <p
              className={`font-mono tabular-nums text-xl font-semibold mt-1 ${
                totalPending > 0 ? 'text-[#B45309]' : 'text-[#15803D]'
              }`}
            >
              {formatINR(totalPending)}
            </p>
          </div>
        </div>

        {customer.notes && (
          <div>
            <p className="text-xs font-medium text-[#57534E] mb-1">CRM Notes</p>
            <p className="text-sm text-[#1C1917] leading-relaxed bg-white border border-[#E5DFD5] rounded-md p-3.5">
              {customer.notes}
            </p>
          </div>
        )}

        <div>
          <div className="flex items-center justify-between mb-3">
            <h3 className="text-sm font-semibold text-[#1C1917]">Rental History and Ledger</h3>
            <button
              type="button"
              onClick={() => onOpenWhatsApp(customer, customerOrders[0])}
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#15803D] hover:text-[#166534] cursor-pointer"
            >
              <MessageSquare className="w-3.5 h-3.5" />
              Message on WhatsApp
            </button>
          </div>

          {customerOrders.length === 0 ? (
            <p className="text-sm text-[#57534E] bg-white border border-[#E5DFD5] rounded-md p-4">
              No rentals recorded for this customer yet.
            </p>
          ) : (
            <div className="space-y-3">
              {customerOrders.map((ord) => {
                const bal = Math.max(0, ord.totalRent - ord.advancePaid);
                return (
                  <div
                    key={ord.id}
                    className="bg-white border border-[#E5DFD5] rounded-md p-4 space-y-2 text-sm"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-mono tabular-nums font-semibold text-[#1C1917]">
                        {ord.bookingCode}
                      </span>
                      <span
                        className={`text-xs font-semibold ${
                          ord.status === 'Overdue'
                            ? 'text-[#B91C1C]'
                            : ord.status === 'Returned'
                            ? 'text-[#15803D]'
                            : ord.status === 'Out on Rent'
                            ? 'text-[#9F1239]'
                            : 'text-[#57534E]'
                        }`}
                      >
                        {ord.status}
                      </span>
                    </div>
                    <p className="text-xs text-[#1C1917]">
                      {ord.items.map((i) => `${i.quantity}× ${i.costumeName} (${i.size})`).join(', ')}
                    </p>
                    <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-[#F2EFE9] text-xs text-[#57534E]">
                      <span className="font-mono tabular-nums">
                        {formatDateShort(ord.pickupDate)} → {formatDateShort(ord.expectedReturnDate)}
                      </span>
                      <span className="font-mono tabular-nums">
                        Paid {formatINR(ord.advancePaid)} / {formatINR(ord.totalRent)}
                        {bal > 0 ? ` · Due ${formatINR(bal)}` : ' · Settled'}
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </SlideDrawer>
  );
}

export function AddCustomerDrawer({
  open,
  onClose,
}: {
  open: boolean;
  onClose: () => void;
}) {
  const { addCustomer } = useRentalStore();
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [type, setType] = useState<CustomerType>('School / Institution');
  const [organization, setOrganization] = useState('');
  const [idProofType, setIdProofType] = useState<Customer['idProofType']>('School ID');
  const [idProofLast4, setIdProofLast4] = useState('');
  const [cityArea, setCityArea] = useState('');
  const [notes, setNotes] = useState('');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || phone.replace(/\D/g, '').length < 10) return;
    addCustomer({
      name: name.trim(),
      phone: phone.replace(/\D/g, '').slice(-10),
      type,
      organization: organization.trim() || type,
      idProofType,
      idProofLast4: idProofLast4.trim() || '0000',
      cityArea: cityArea.trim() || 'Pune',
      notes: notes.trim(),
    });
    setName('');
    setPhone('');
    setOrganization('');
    setIdProofLast4('');
    setCityArea('');
    setNotes('');
    onClose();
  };

  return (
    <SlideDrawer
      open={open}
      onClose={onClose}
      title="Add Customer or School Partner"
      subtitle="Save verified contact and ID proof details for faster counter checkouts."
      widthClass="max-w-md"
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label className="block text-xs font-medium text-[#57534E] mb-1.5">Full Name *</label>
          <input
            type="text"
            required
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="e.g. Mrs. Kavita Joshi"
            className="w-full h-[42px] px-3 bg-white border border-[#E5DFD5] rounded-md text-sm focus:border-[#9F1239] focus:outline-none"
          />
        </div>
        <div>
          <label className="block text-xs font-medium text-[#57534E] mb-1.5">WhatsApp Phone *</label>
          <input
            type="tel"
            required
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            placeholder="10-digit mobile number"
            className="w-full h-[42px] px-3 bg-white border border-[#E5DFD5] rounded-md text-sm font-mono tabular-nums focus:border-[#9F1239] focus:outline-none"
          />
        </div>
        <AnimatedDropdown
          label="Customer Type"
          value={type}
          onChange={(v) => setType(v as CustomerType)}
          options={[
            { value: 'School / Institution', label: 'School / Institution' },
            { value: 'Dance Academy / Theatre', label: 'Dance Academy / Theatre' },
            { value: 'Individual / Parent', label: 'Individual / Parent' },
          ]}
        />
        <div>
          <label className="block text-xs font-medium text-[#57534E] mb-1.5">School / Organization Name</label>
          <input
            type="text"
            value={organization}
            onChange={(e) => setOrganization(e.target.value)}
            placeholder="e.g. Symbiosis Primary School"
            className="w-full h-[42px] px-3 bg-white border border-[#E5DFD5] rounded-md text-sm focus:border-[#9F1239] focus:outline-none"
          />
        </div>
        <div className="grid grid-cols-2 gap-3">
          <AnimatedDropdown
            label="ID Proof Type"
            value={idProofType}
            onChange={(v) => setIdProofType(v as Customer['idProofType'])}
            options={[
              { value: 'School ID', label: 'School ID' },
              { value: 'Aadhaar Card', label: 'Aadhaar Card' },
              { value: 'Driving License', label: 'Driving License' },
              { value: 'PAN Card', label: 'PAN Card' },
            ]}
          />
          <div>
            <label className="block text-xs font-medium text-[#57534E] mb-1.5">Last 4 Digits</label>
            <input
              type="text"
              maxLength={4}
              value={idProofLast4}
              onChange={(e) => setIdProofLast4(e.target.value)}
              placeholder="1234"
              className="w-full h-[42px] px-3 bg-white border border-[#E5DFD5] rounded-md text-sm font-mono tabular-nums focus:border-[#9F1239] focus:outline-none"
            />
          </div>
        </div>
        <div>
          <label className="block text-xs font-medium text-[#57534E] mb-1.5">City / Area</label>
          <input
            type="text"
            value={cityArea}
            onChange={(e) => setCityArea(e.target.value)}
            placeholder="e.g. Deccan, Pune"
            className="w-full h-[42px] px-3 bg-white border border-[#E5DFD5] rounded-md text-sm focus:border-[#9F1239] focus:outline-none"
          />
        </div>
        <div>
          <label className="block text-xs font-medium text-[#57534E] mb-1.5">Notes</label>
          <textarea
            rows={3}
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder="Sizing preferences or pickup notes"
            className="w-full p-3 bg-white border border-[#E5DFD5] rounded-md text-sm focus:border-[#9F1239] focus:outline-none"
          />
        </div>

        <div className="flex items-center justify-end gap-3 pt-2">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2.5 text-sm font-medium text-[#1C1917] bg-white border border-[#E5DFD5] hover:bg-[#F2EFE9] rounded-md cursor-pointer"
          >
            Cancel
          </button>
          <button
            type="submit"
            className="px-5 py-2.5 text-sm font-medium text-white bg-[#9F1239] hover:bg-[#881337] rounded-md cursor-pointer"
          >
            Save Customer
          </button>
        </div>
      </form>
    </SlideDrawer>
  );
}
