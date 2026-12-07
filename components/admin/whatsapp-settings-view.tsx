'use client';

import React, { useState } from 'react';
import { ExternalLink, MessageSquare, Save } from 'lucide-react';
import { useRentalStore } from '../rental-provider';
import type { WhatsAppTemplateKey } from '@/lib/types';
import { buildWhatsAppUrl, renderWhatsAppTemplate } from '@/lib/whatsapp';

const TEMPLATE_META: { key: WhatsAppTemplateKey; label: string }[] = [
  { key: 'booking', label: 'Booking Confirmation' },
  { key: 'balance', label: 'Balance Due' },
  { key: 'return', label: 'Return Reminder' },
  { key: 'overdue', label: 'Overdue Alert' },
];

const VARIABLES = [
  '{customer_name}',
  '{booking_code}',
  '{costume_name}',
  '{pickup_date}',
  '{return_date}',
  '{total_rent}',
  '{advance_paid}',
  '{balance_due}',
];

export function WhatsAppSettingsView() {
  const { whatsAppConfig, whatsAppLogs, customers, orders, updateWhatsAppConfig } = useRentalStore();

  const [mode, setMode] = useState(whatsAppConfig.mode);
  const [shopName, setShopName] = useState(whatsAppConfig.shopName);
  const [shopPhone, setShopPhone] = useState(whatsAppConfig.shopPhone);
  const [phoneNumberId, setPhoneNumberId] = useState(whatsAppConfig.phoneNumberId);
  const [businessAccountId, setBusinessAccountId] = useState(whatsAppConfig.businessAccountId);
  const [accessToken, setAccessToken] = useState(whatsAppConfig.accessTokenPlaceholder);
  const [autoBooking, setAutoBooking] = useState(whatsAppConfig.autoBookingConfirm);
  const [autoPickup, setAutoPickup] = useState(whatsAppConfig.autoPickupReminder);
  const [autoBalance, setAutoBalance] = useState(whatsAppConfig.autoBalanceAlert);
  const [autoOverdue, setAutoOverdue] = useState(whatsAppConfig.autoOverdueAlert);

  const [activeTab, setActiveTab] = useState<WhatsAppTemplateKey>('booking');
  const [templates, setTemplates] = useState(whatsAppConfig.templates);

  const sampleOrder = orders[0];
  const sampleCustomer =
    customers.find((c) => c.id === sampleOrder?.customerId) ?? customers[0];

  const handleSaveConfig = (e: React.FormEvent) => {
    e.preventDefault();
    updateWhatsAppConfig({
      mode,
      shopName: shopName.trim() || 'Rangmanch Costume House',
      shopPhone: shopPhone.trim(),
      phoneNumberId: phoneNumberId.trim(),
      businessAccountId: businessAccountId.trim(),
      accessTokenPlaceholder: accessToken.trim(),
      autoBookingConfirm: autoBooking,
      autoPickupReminder: autoPickup,
      autoBalanceAlert: autoBalance,
      autoOverdueAlert: autoOverdue,
      templates,
    });
  };

  const insertVariable = (token: string) => {
    setTemplates((prev) => ({
      ...prev,
      [activeTab]: `${prev[activeTab]} ${token}`,
    }));
  };

  const renderedPreview = sampleCustomer
    ? renderWhatsAppTemplate(
        activeTab,
        { ...whatsAppConfig, shopName, templates },
        sampleCustomer,
        sampleOrder
      )
    : templates[activeTab];

  return (
    <div className="space-y-8">
      {/* Channel Mode & API Readiness Form */}
      <form onSubmit={handleSaveConfig} className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
        <div className="xl:col-span-6 bg-white border border-[#E5DFD5] rounded-md p-6 space-y-5">
          <div>
            <h2 className="font-serif text-xl font-semibold text-[#1C1917]">
              WhatsApp Integration Settings
            </h2>
            <p className="text-sm text-[#57534E] mt-1">
              Send pre-filled WhatsApp Web reminders today, or configure Meta WhatsApp Cloud API
              credentials when you are ready for automated server dispatch.
            </p>
          </div>

          <div>
            <span className="block text-xs font-medium text-[#57534E] mb-2">Delivery Channel</span>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={() => setMode('web_direct')}
                className={`p-3.5 text-left rounded-md border transition-colors cursor-pointer ${
                  mode === 'web_direct'
                    ? 'bg-[#FAF8F5] border-[#9F1239] text-[#1C1917]'
                    : 'bg-white border-[#E5DFD5] text-[#57534E] hover:border-[#1C1917]/40'
                }`}
              >
                <p className="text-sm font-semibold text-[#1C1917]">WhatsApp Web Direct</p>
                <p className="text-xs text-[#57534E] mt-0.5">
                  Instant pre-filled wa.me links. Zero API cost.
                </p>
              </button>
              <button
                type="button"
                onClick={() => setMode('cloud_api')}
                className={`p-3.5 text-left rounded-md border transition-colors cursor-pointer ${
                  mode === 'cloud_api'
                    ? 'bg-[#FAF8F5] border-[#9F1239] text-[#1C1917]'
                    : 'bg-white border-[#E5DFD5] text-[#57534E] hover:border-[#1C1917]/40'
                }`}
              >
                <p className="text-sm font-semibold text-[#1C1917]">WhatsApp Cloud API</p>
                <p className="text-xs text-[#57534E] mt-0.5">
                  Ready for Meta Business API token and webhook.
                </p>
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-[#57534E] mb-1.5">
                Shop Sender Name
              </label>
              <input
                type="text"
                value={shopName}
                onChange={(e) => setShopName(e.target.value)}
                className="w-full h-[40px] px-3 bg-[#FAF8F5] border border-[#E5DFD5] rounded-md text-sm focus:border-[#9F1239] focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#57534E] mb-1.5">
                Shop Desk WhatsApp Number
              </label>
              <input
                type="tel"
                value={shopPhone}
                onChange={(e) => setShopPhone(e.target.value)}
                placeholder="919820012345"
                className="w-full h-[40px] px-3 bg-[#FAF8F5] border border-[#E5DFD5] rounded-md text-sm font-mono tabular-nums focus:border-[#9F1239] focus:outline-none"
              />
            </div>
          </div>

          <div className="pt-4 border-t border-[#F2EFE9] space-y-3.5">
            <p className="text-xs font-semibold text-[#1C1917]">
              Meta Cloud API Credentials (Connect Later)
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              <div>
                <label className="block text-xs font-medium text-[#57534E] mb-1">
                  Phone Number ID
                </label>
                <input
                  type="text"
                  value={phoneNumberId}
                  onChange={(e) => setPhoneNumberId(e.target.value)}
                  placeholder="e.g. 109842315620194"
                  className="w-full h-[40px] px-3 bg-[#FAF8F5] border border-[#E5DFD5] rounded-md text-sm font-mono focus:border-[#9F1239] focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#57534E] mb-1">
                  WhatsApp Business Account ID
                </label>
                <input
                  type="text"
                  value={businessAccountId}
                  onChange={(e) => setBusinessAccountId(e.target.value)}
                  placeholder="e.g. 104291003948120"
                  className="w-full h-[40px] px-3 bg-[#FAF8F5] border border-[#E5DFD5] rounded-md text-sm font-mono focus:border-[#9F1239] focus:outline-none"
                />
              </div>
            </div>
            <div>
              <label className="block text-xs font-medium text-[#57534E] mb-1">
                System Access Token (MVP local placeholder — store in server env in production)
              </label>
              <input
                type="password"
                value={accessToken}
                onChange={(e) => setAccessToken(e.target.value)}
                placeholder="EAAGm0PX4ZCps..."
                className="w-full h-[40px] px-3 bg-[#FAF8F5] border border-[#E5DFD5] rounded-md text-sm font-mono focus:border-[#9F1239] focus:outline-none"
              />
            </div>
          </div>

          <div className="pt-4 border-t border-[#F2EFE9] space-y-2.5">
            <p className="text-xs font-semibold text-[#1C1917]">Automated Trigger Preferences</p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-sm">
              {[
                { label: 'Booking confirmation receipt', val: autoBooking, set: setAutoBooking },
                { label: 'Pickup reminder (1 day prior)', val: autoPickup, set: setAutoPickup },
                { label: 'Pending balance due alert', val: autoBalance, set: setAutoBalance },
                { label: 'Overdue costume return alert', val: autoOverdue, set: setAutoOverdue },
              ].map((item) => (
                <label
                  key={item.label}
                  className="flex items-center gap-2.5 text-xs text-[#1C1917] cursor-pointer"
                >
                  <input
                    type="checkbox"
                    checked={item.val}
                    onChange={(e) => item.set(e.target.checked)}
                    className="accent-[#9F1239]"
                  />
                  <span>{item.label}</span>
                </label>
              ))}
            </div>
          </div>

          <div className="pt-2">
            <button
              type="submit"
              className="px-5 py-2.5 bg-[#9F1239] hover:bg-[#881337] text-white text-sm font-medium rounded-md inline-flex items-center gap-2 transition-colors cursor-pointer"
            >
              <Save className="w-4 h-4" />
              Save Configuration and Templates
            </button>
          </div>
        </div>

        {/* Live Template Studio */}
        <div className="xl:col-span-6 bg-white border border-[#E5DFD5] rounded-md p-6 space-y-5">
          <div>
            <h2 className="font-serif text-xl font-semibold text-[#1C1917]">
              Message Templates and Live Preview
            </h2>
            <p className="text-sm text-[#57534E] mt-1">
              Customize reminders with live booking placeholders. Changes apply immediately to every
              WhatsApp button across the CRM.
            </p>
          </div>

          {/* Segmented Template Tabs */}
          <div className="flex flex-wrap gap-1.5 p-1 bg-[#F2EFE9] rounded-md">
            {TEMPLATE_META.map((t) => (
              <button
                key={t.key}
                type="button"
                onClick={() => setActiveTab(t.key)}
                className={`px-3 py-1.5 text-xs font-medium rounded-sm transition-colors cursor-pointer whitespace-nowrap ${
                  activeTab === t.key
                    ? 'bg-white text-[#1C1917] shadow-xs'
                    : 'text-[#57534E] hover:text-[#1C1917]'
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>

          <div>
            <label className="block text-xs font-medium text-[#57534E] mb-1.5">
              Template Body
            </label>
            <textarea
              rows={5}
              value={templates[activeTab]}
              onChange={(e) =>
                setTemplates((prev) => ({ ...prev, [activeTab]: e.target.value }))
              }
              className="w-full p-3.5 bg-[#FAF8F5] border border-[#E5DFD5] focus:border-[#9F1239] focus:outline-none rounded-md text-sm leading-relaxed text-[#1C1917]"
            />
            <div className="mt-2.5 flex flex-wrap gap-1.5">
              {VARIABLES.map((v) => (
                <button
                  key={v}
                  type="button"
                  onClick={() => insertVariable(v)}
                  className="px-2 py-1 text-[11px] font-mono bg-[#F2EFE9] hover:bg-[#E5DFD5] text-[#1C1917] rounded-sm transition-colors cursor-pointer"
                >
                  + {v}
                </button>
              ))}
            </div>
          </div>

          {/* Live Rendered Message Box */}
          <div className="bg-[#FAF8F5] border border-[#E5DFD5] rounded-md p-4 space-y-2.5">
            <div className="flex items-center justify-between text-xs text-[#57534E]">
              <span>
                Live Preview ({sampleCustomer?.name ?? 'Sample Customer'} ·{' '}
                {sampleOrder?.bookingCode ?? 'RCH-2401'})
              </span>
              {sampleCustomer && (
                <a
                  href={buildWhatsAppUrl(sampleCustomer.phone, renderedPreview)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 font-medium text-[#15803D] hover:underline"
                >
                  <MessageSquare className="w-3.5 h-3.5" />
                  Test in WhatsApp
                  <ExternalLink className="w-3 h-3" />
                </a>
              )}
            </div>
            <p className="text-sm text-[#1C1917] leading-relaxed whitespace-pre-wrap">
              {renderedPreview}
            </p>
          </div>
        </div>
      </form>

      {/* Outbound Activity Table */}
      <div className="bg-white border border-[#E5DFD5] rounded-md overflow-hidden">
        <div className="px-6 py-4 border-b border-[#E5DFD5] flex items-center justify-between">
          <div>
            <h3 className="font-serif text-lg font-semibold text-[#1C1917]">
              Recent WhatsApp Activity Log
            </h3>
            <p className="text-xs text-[#57534E] mt-0.5">
              Every customer reminder opened or logged from the CRM is tracked here.
            </p>
          </div>
          <span className="font-mono tabular-nums text-xs text-[#57534E]">
            {whatsAppLogs.length} entries
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full min-w-[780px] text-left border-collapse">
            <thead>
              <tr className="border-b border-[#E5DFD5] bg-[#FAF8F5] text-xs font-medium text-[#57534E]">
                <th className="py-3 px-4">Timestamp</th>
                <th className="py-3 px-4">Customer</th>
                <th className="py-3 px-4">Booking</th>
                <th className="py-3 px-4">Template</th>
                <th className="py-3 px-4">Channel</th>
                <th className="py-3 px-4">Message Excerpt</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#F2EFE9] text-sm">
              {whatsAppLogs.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-10 text-center text-[#57534E]">
                    No WhatsApp messages logged yet.
                  </td>
                </tr>
              ) : (
                whatsAppLogs.map((log) => (
                  <tr key={log.id} className="hover:bg-[#FAF8F5] transition-colors">
                    <td className="py-3 px-4 font-mono tabular-nums text-xs text-[#57534E] whitespace-nowrap">
                      {log.sentAt}
                    </td>
                    <td className="py-3 px-4 whitespace-nowrap">
                      <p className="font-medium text-[#1C1917]">{log.customerName}</p>
                      <p className="text-xs font-mono tabular-nums text-[#57534E]">
                        +91 {log.phone}
                      </p>
                    </td>
                    <td className="py-3 px-4 font-mono tabular-nums text-xs text-[#1C1917] whitespace-nowrap">
                      {log.bookingCode ?? 'Direct'}
                    </td>
                    <td className="py-3 px-4 text-xs text-[#1C1917] capitalize whitespace-nowrap">
                      {log.templateKey}
                    </td>
                    <td className="py-3 px-4 text-xs text-[#15803D] font-medium whitespace-nowrap">
                      {log.channel}
                    </td>
                    <td className="py-3 px-4 text-xs text-[#57534E] max-w-md truncate">
                      {log.messagePreview}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
