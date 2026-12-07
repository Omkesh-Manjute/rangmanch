export type CostumeCategory =
  | 'Wedding Bridal'
  | 'Wedding Guest'
  | 'Haldi Mehendi'
  | 'Festive Party'
  | 'Kids Mythological'
  | 'Classical Dance'
  | 'Folk Regional'
  | 'Drama Historical'
  | 'Sarees Ethnic'
  | 'School Annual Day';

export type OccasionTag =
  | 'Marriage and Reception'
  | 'Wedding Guest'
  | 'Haldi and Mehendi'
  | 'Sangeet and Cocktail'
  | 'Festive Parties'
  | 'Destination Wedding'
  | 'School and Stage Plays';

export type AudienceType = 'Kids' | 'Adults' | 'Kids and Adults';

export type SizeGroup =
  | 'Kids 3–6 yrs'
  | 'Kids 7–10 yrs'
  | 'Kids 11–14 yrs'
  | 'Adults S–M'
  | 'Adults L–XL'
  | 'Free Size';

export interface InventoryItem {
  id: string;
  sku: string;
  name: string;
  category: CostumeCategory;
  audience: AudienceType;
  occasion: string;
  occasions?: OccasionTag[];
  sizeRange: string;
  sizes: string[];
  sizeGroups: SizeGroup[];
  dailyRate: number;
  depositAmount: number;
  totalStock: number;
  fabricNotes: string;
  includes: string;
  imageUrl?: string;
  swatchPalette?: [string, string, string];
  featured?: boolean;
}

export type CustomerType =
  | 'Individual / Parent'
  | 'School / Institution'
  | 'Dance Academy / Theatre';

export interface Customer {
  id: string;
  name: string;
  phone: string;
  type: CustomerType;
  organization: string;
  idProofType: 'Aadhaar Card' | 'School ID' | 'Driving License' | 'PAN Card';
  idProofLast4: string;
  cityArea: string;
  notes: string;
  createdAt: string;
}

export type RentalStatus = 'Reserved' | 'Out on Rent' | 'Overdue' | 'Returned';

export type ReturnCondition = 'Good Condition' | 'Needs Dry Cleaning' | 'Minor Repair Needed';

export interface PaymentEntry {
  id: string;
  date: string;
  amount: number;
  mode: 'UPI' | 'Cash' | 'Card' | 'Bank Transfer';
  note: string;
}

export interface RentalOrderItem {
  costumeId: string;
  costumeName: string;
  sku: string;
  size: string;
  quantity: number;
  dailyRate: number;
}

export interface RentalOrder {
  id: string;
  bookingCode: string;
  customerId: string;
  items: RentalOrderItem[];
  pickupDate: string;
  expectedReturnDate: string;
  actualReturnDate?: string;
  rentalDays: number;
  totalRent: number;
  securityDeposit: number;
  advancePaid: number;
  status: RentalStatus;
  returnCondition?: ReturnCondition;
  returnNotes?: string;
  eventOccasion: string;
  paymentHistory: PaymentEntry[];
  createdAt: string;
}

export type WhatsAppTemplateKey = 'booking' | 'balance' | 'return' | 'overdue';

export interface WhatsAppLogEntry {
  id: string;
  customerId: string;
  customerName: string;
  phone: string;
  bookingCode?: string;
  templateKey: WhatsAppTemplateKey;
  messagePreview: string;
  sentAt: string;
  channel: 'WhatsApp Web' | 'Cloud API (Queued)';
}

export interface WhatsAppConfig {
  mode: 'web_direct' | 'cloud_api';
  shopName: string;
  shopPhone: string;
  phoneNumberId: string;
  businessAccountId: string;
  accessTokenPlaceholder: string;
  autoBookingConfirm: boolean;
  autoPickupReminder: boolean;
  autoBalanceAlert: boolean;
  autoOverdueAlert: boolean;
  templates: Record<WhatsAppTemplateKey, string>;
}

export interface ToastMessage {
  id: string;
  title: string;
  description?: string;
  tone?: 'neutral' | 'success' | 'warning';
}

export interface BagItem {
  key: string;
  costumeId: string;
  size: string;
  quantity: number;
}
