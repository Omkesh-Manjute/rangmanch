'use client';

import React, { useState } from 'react';
import { Check, Copy, ExternalLink, MessageSquare } from 'lucide-react';
import { useRentalStore } from '../rental-provider';
import { AnimatedDropdown, SlideDrawer } from '../ui-controls';
import type { Customer, RentalOrder, WhatsAppTemplateKey } from '@/lib/types';
import { buildWhatsAppUrl, formatINR, renderWhatsAppTemplate } from '@/lib/whatsapp';

interface WhatsAppComposerDrawerProps {
  open: boolean;
  onClose: () => void;
  customer: Customer | null;
  order?: RentalOrder | null;
  defaultTemplate?: WhatsAppTemplateKey;
}

function WhatsAppComposerBody({
  customer,
  order,
  defaultTemplate,
  onClose,
}: {
  customer: Customer;
  order?: RentalOrder | null;
  defaultTemplate: WhatsAppTemplateKey;
  onClose: () => void;
}) {
  const { whatsAppConfig, logWhatsAppMessage, pushToast } = useRentalStore();

  const initialKey: WhatsAppTemplateKey =
    order?.status === 'Overdue'
      ? 'overdue'
      : order && order.totalRent - order.advancePaid > 0 && defaultTemplate === 'booking'
      ? 'balance'
      : defaultTemplate;

  const [templateKey, setTemplateKey] = useState<WhatsAppTemplateKey>(initialKey);
  const [messageText, setMessageText] = useState(() =>
    renderWhatsAppTemplate(initialKey, whatsAppConfig, customer, order ?? undefined)
  );
  const [copied, setCopied] = useState(false);

  const handleTemplateChange = (nextKey: string) => {
    const typed = nextKey as WhatsAppTemplateKey;
    setTemplateKey(typed);
    setMessageText(renderWhatsAppTemplate(typed, whatsAppConfig, customer, order ?? undefined));
  };

  const waHref = buildWhatsAppUrl(customer.phone, messageText);
  const balanceDue = order ? Math.max(0, order.totalRent - order.advancePaid) : 0;

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(messageText);
      setCopied(true);
      pushToast('Message Copied', 'Ready to paste into WhatsApp.');
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      pushToast('Copy Unavailable', 'Please select and copy the message text manually.', 'warning');
    }
  };

  const handleDispatchLog = (channel: 'WhatsApp Web' | 'Cloud API (Queued)') => {
    logWhatsAppMessage({
      customerId: customer.id,
      customerName: customer.name,
      phone: customer.phone,
      bookingCode: order?.bookingCode,
      templateKey,
      messagePreview: messageText,
      channel,
    });
    pushToast(
      channel === 'WhatsApp Web' ? 'WhatsApp Link Launched' : 'Message Logged for Cloud API',
      `Recorded in CRM outreach log for ${customer.name}.`
    );
  };

  return (
    <div className="space-y-5">
      <div className="bg-white border border-[#E5DFD5] rounded-md p-4 space-y-2.5 text-sm">
        <div className="flex items-center justify-between">
          <span className="text-xs text-[#57534E]">Customer / Organization</span>
          <span className="font-medium text-[#1C1917] text-right">
            {customer.organization || customer.type}
          </span>
        </div>
        {order && (
          <>
            <div className="flex items-center justify-between">
              <span className="text-xs text-[#57534E]">Booking Reference</span>
              <span className="font-mono tabular-nums font-semibold text-[#1C1917]">
                {order.bookingCode}
              </span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-xs text-[#57534E]">Pending Balance</span>
              <span
                className={`font-mono tabular-nums font-semibold ${
                  balanceDue > 0 ? 'text-[#B45309]' : 'text-[#15803D]'
                }`}
              >
                {formatINR(balanceDue)}
              </span>
            </div>
          </>
        )}
      </div>

      <AnimatedDropdown
        label="Message Template"
        value={templateKey}
        onChange={handleTemplateChange}
        options={[
          { value: 'booking', label: 'Booking Confirmation and Summary' },
          { value: 'balance', label: 'Pending Balance Reminder' },
          { value: 'return', label: 'Upcoming Return Reminder' },
          { value: 'overdue', label: 'Overdue Costume Follow-Up' },
        ]}
      />

      <div>
        <label htmlFor="wa-composer-text" className="block text-xs font-medium text-[#57534E] mb-1.5">
          Message Preview (Editable before sending)
        </label>
        <textarea
          id="wa-composer-text"
          rows={6}
          value={messageText}
          onChange={(e) => setMessageText(e.target.value)}
          className="w-full p-3.5 bg-white border border-[#E5DFD5] focus:border-[#9F1239] focus:outline-none rounded-md text-sm leading-relaxed text-[#1C1917]"
        />
        <p className="mt-1.5 text-xs text-[#57534E]">
          Active Channel:{' '}
          <span className="font-medium text-[#1C1917]">
            {whatsAppConfig.mode === 'web_direct'
              ? 'WhatsApp Web Direct (wa.me link)'
              : 'WhatsApp Cloud API (Preview Mode + Web Fallback)'}
          </span>
        </p>
      </div>

      <div className="space-y-2.5 pt-2">
        <a
          href={waHref}
          target="_blank"
          rel="noopener noreferrer"
          onClick={() => handleDispatchLog('WhatsApp Web')}
          className="w-full py-3 px-4 bg-[#15803D] hover:bg-[#166534] text-white text-sm font-medium rounded-md flex items-center justify-center gap-2 transition-colors"
        >
          <MessageSquare className="w-4 h-4" />
          Open Pre-Filled WhatsApp Chat
          <ExternalLink className="w-3.5 h-3.5" />
        </a>

        <div className="grid grid-cols-2 gap-3">
          <button
            type="button"
            onClick={handleCopy}
            className="py-2.5 px-4 bg-white border border-[#E5DFD5] hover:bg-[#F2EFE9] text-[#1C1917] text-sm font-medium rounded-md flex items-center justify-center gap-2 transition-colors cursor-pointer"
          >
            {copied ? <Check className="w-4 h-4 text-[#15803D]" /> : <Copy className="w-4 h-4" />}
            {copied ? 'Copied' : 'Copy Text'}
          </button>
          <button
            type="button"
            onClick={() => {
              handleDispatchLog('Cloud API (Queued)');
              onClose();
            }}
            className="py-2.5 px-4 bg-[#1C1917] hover:bg-[#292524] text-white text-sm font-medium rounded-md transition-colors cursor-pointer"
          >
            Log Only
          </button>
        </div>
      </div>
    </div>
  );
}

export function WhatsAppComposerDrawer({
  open,
  onClose,
  customer,
  order,
  defaultTemplate = 'booking',
}: WhatsAppComposerDrawerProps) {
  return (
    <SlideDrawer
      open={open && Boolean(customer)}
      onClose={onClose}
      title="WhatsApp Customer Message"
      subtitle={customer ? `Recipient: ${customer.name} · +91 ${customer.phone}` : undefined}
      widthClass="max-w-lg"
    >
      {customer && (
        <WhatsAppComposerBody
          key={`${customer.id}-${order?.id ?? 'none'}-${defaultTemplate}`}
          customer={customer}
          order={order}
          defaultTemplate={defaultTemplate}
          onClose={onClose}
        />
      )}
    </SlideDrawer>
  );
}
