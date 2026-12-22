import React, { useEffect, useMemo, useState } from 'react';
import { ConfettiEffect } from './Confetti';

export interface CheckoutItem {
  id: number;
  name: string;
  price: number;
  qty: number;
  image?: string;
  variant?: string;
  options?: string;
}

interface CheckoutModalProps {
  isOpen: boolean;
  onClose: () => void;
  items: CheckoutItem[];
  defaultTotal?: number;
  onSuccess: (details: { name: string; branch: string; total: number }) => void;
}

type OrderType = 'Parcel' | 'Dine-in';

interface FieldErrors {
  fullName?: string;
  phoneNumber?: string;
  deliveryAddress?: string;
  selectedBranch?: string;
  items?: string;
}

interface NormalizedOrderItem {
  productId: number;
  name: string;
  price: number;
  quantity: number;
  variant: string;
  options: string;
  image: string;
  lineTotal: number;
}

// Google Apps Script (Sheets) Web App endpoint that receives order payloads.
const GOOGLE_SHEETS_ENDPOINT =
  'https://script.google.com/macros/s/AKfycbw7Hmk43FOTj_OrBGjOgUlOi789lOS71S5CPkgWovnCDGGWXfPbOZx2cYRkSgbSW9Ae/exec';

const formatINR = (value: number) => `₹${value.toFixed(2)}`;

const normalizeOrderItems = (items: CheckoutItem[]): NormalizedOrderItem[] => {
  return items
    .filter((item) => item && Number.isFinite(item.id) && Number.isFinite(item.price) && Number.isFinite(item.qty))
    .map((item) => {
      const quantity = Math.max(1, Math.floor(item.qty));
      const price = Number(item.price);
      const name = String(item.name || '').trim();
      return {
        productId: item.id,
        name,
        price,
        quantity,
        variant: item.variant?.trim() || '',
        options: item.options?.trim() || '',
        image: item.image?.trim() || '',
        lineTotal: Number((price * quantity).toFixed(2)),
      };
    })
    .filter((item) => item.name && item.price >= 0 && item.quantity > 0);
};

// Fallback renderer for legacy orders that stored items as a plain string or
// as arrays without the normalized snapshot fields.
const normalizeStoredItems = (raw: unknown): NormalizedOrderItem[] => {
  if (Array.isArray(raw)) {
    const items = raw
      .map((entry, index) => {
        if (typeof entry === 'string') {
          return {
            productId: -(index + 1),
            name: entry,
            price: 0,
            quantity: 1,
            variant: '',
            options: '',
            image: '',
            lineTotal: 0,
          };
        }
        if (!entry || typeof entry !== 'object') return null;
        const e = entry as Record<string, unknown>;
        const price = Number(e.price ?? e.unitPrice ?? 0);
        const quantity = Number(e.quantity ?? e.qty ?? 1);
        return {
          productId: Number(e.productId ?? e.id ?? -(index + 1)),
          name: String(e.name ?? '').trim() || 'Order item',
          price: Number.isFinite(price) ? price : 0,
          quantity: Number.isFinite(quantity) && quantity > 0 ? Math.floor(quantity) : 1,
          variant: String(e.variant ?? ''),
          options: String(e.options ?? ''),
          image: String(e.image ?? ''),
          lineTotal: Number.isFinite(price) && Number.isFinite(quantity)
            ? Number((price * quantity).toFixed(2))
            : 0,
        };
      })
      .filter((item): item is NormalizedOrderItem => item !== null);
    return items;
  }

  if (typeof raw === 'string' && raw.trim()) {
    return raw.split(/,\s*/).filter(Boolean).map((entry, index) => ({
      productId: -(index + 1),
      name: entry.trim(),
      price: 0,
      quantity: 1,
      variant: '',
      options: '',
      image: '',
      lineTotal: 0,
    }));
  }

  return [];
};

const validateItems = (items: NormalizedOrderItem[]): string | null => {
  if (items.length === 0) {
    return 'Your order has no valid items. Please add items to your basket before placing an order.';
  }
  for (const item of items) {
    if (!Number.isFinite(item.productId)) return 'An item is missing a valid product ID.';
    if (!item.name) return 'An item is missing a product name.';
    if (!Number.isFinite(item.price) || item.price < 0) return `Invalid price for "${item.name || 'an item'}".`;
    if (!Number.isFinite(item.quantity) || item.quantity <= 0) return `Invalid quantity for "${item.name || 'an item'}".`;
  }
  return null;
};

export const CheckoutModal: React.FC<CheckoutModalProps> = ({
  isOpen,
  onClose,
  items,
  defaultTotal,
  onSuccess,
}) => {
  const [fullName, setFullName] = useState('');
  const [phoneNumber, setPhoneNumber] = useState('');
  const [deliveryAddress, setDeliveryAddress] = useState('');
  const [orderType, setOrderType] = useState<OrderType>('Parcel');
  const [selectedBranch, setSelectedBranch] = useState('');
  const [orderNotes, setOrderNotes] = useState('');
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});
  const [submitError, setSubmitError] = useState('');
  const [orderConfirmed, setOrderConfirmed] = useState(false);
  const [whatsappUrl, setWhatsappUrl] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [confirmedSnapshot, setConfirmedSnapshot] = useState<{
    name: string;
    branch: string;
    orderType: OrderType;
    items: NormalizedOrderItem[];
    legacyItemsDescription: string;
    total: number;
    notes: string;
  } | null>(null);

  const normalizedItems = useMemo(() => normalizeOrderItems(items), [items]);

  const computedTotal = useMemo(() => {
    if (normalizedItems.length > 0) {
      return Number(normalizedItems.reduce((sum, item) => sum + item.lineTotal, 0).toFixed(2));
    }
    // Fallback only for legacy/explicit preset flows; submission is still blocked when items are invalid.
    return Number((defaultTotal ?? 0).toFixed(2));
  }, [normalizedItems, defaultTotal]);

  useEffect(() => {
    if (isOpen) {
      setSubmitError('');
      setFieldErrors({});
      setOrderConfirmed(false);
      setWhatsappUrl('');
      setIsSubmitting(false);
      setConfirmedSnapshot(null);
    }
  }, [isOpen]);

  if (!isOpen) return null;

  // BUG FIX: order logging is best-effort and non-blocking. Previously the
  // handler `await`ed this fetch with no timeout, so a slow/stalled Apps Script
  // endpoint left the button stuck on "Processing Order..." indefinitely.
  const logOrderToSheets = (payload: Record<string, unknown>) => {
    const controller = new AbortController();
    const timeoutId = window.setTimeout(() => controller.abort(), 8000);

    fetch(GOOGLE_SHEETS_ENDPOINT, {
      method: 'POST',
      mode: 'no-cors',
      // BUG FIX: in `no-cors` mode the browser strips non-safelisted
      // Content-Types such as `application/json`; `text/plain` guarantees the
      // JSON body actually reaches the Apps Script `doPost` handler.
      headers: { 'Content-Type': 'text/plain;charset=utf-8' },
      body: JSON.stringify(payload),
      signal: controller.signal,
    })
      .catch((err) => {
        // Logging must never surface an error or interrupt the customer's order.
        console.error('Failed to log order to Google Sheets:', err);
      })
      .finally(() => window.clearTimeout(timeoutId));
  };

  const resetTransientState = () => {
    setSubmitError('');
    setFieldErrors({});
    setOrderConfirmed(false);
    setWhatsappUrl('');
    setIsSubmitting(false);
    setConfirmedSnapshot(null);
  };

  // BUG FIX: reset before closing so reopening the modal never briefly flashes
  // the previous "Thank You" success screen.
  const closeModal = () => {
    if (isSubmitting) return;
    resetTransientState();
    onClose();
  };

  const validateForm = (): FieldErrors => {
    const errors: FieldErrors = {};
    const name = fullName.trim();
    const phone = phoneNumber.trim();
    const address = deliveryAddress.trim();

    if (!name) errors.fullName = 'Please enter your full name.';
    if (!phone) {
      errors.phoneNumber = 'Please enter your phone number.';
    } else if (phone.replace(/\D/g, '').length < 10) {
      errors.phoneNumber = 'Please enter a valid phone number (at least 10 digits).';
    }
    if (!selectedBranch) errors.selectedBranch = 'Please select a branch.';
    if (orderType === 'Parcel' && !address) {
      errors.deliveryAddress = 'Please enter a delivery address for parcel orders.';
    }

    const itemsError = validateItems(normalizedItems);
    if (itemsError) errors.items = itemsError;

    return errors;
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (isSubmitting) return;

    const errors = validateForm();
    if (Object.keys(errors).length > 0) {
      setFieldErrors(errors);
      setSubmitError(errors.items || 'Please fix the highlighted fields before placing the order.');
      return;
    }

    setFieldErrors({});
    setSubmitError('');
    setIsSubmitting(true);

    const customerName = fullName.trim();
    const customerPhone = phoneNumber.trim();
    const branch = selectedBranch;
    const totalPrice = computedTotal;
    const notes = orderNotes.trim();

    // 1. Route to WhatsApp using selected branch logic
    let whatsappNumber = '';
    const branchLower = branch.toLowerCase();
    if (branchLower === 'mannarkkad') whatsappNumber = '919961563339';
    else if (branchLower === 'kalladikode') whatsappNumber = '919961563338';
    else if (branchLower === 'mundur') whatsappNumber = '919656763337';
    else whatsappNumber = '919961563339';

    // Normalized item snapshot for storage/fulfillment (includes purchase-time details).
    const itemsSnapshot = normalizedItems.map((item) => ({
      productId: item.productId,
      name: item.name,
      price: item.price,
      quantity: item.quantity,
      variant: item.variant,
      options: item.options,
      image: item.image,
      lineTotal: item.lineTotal,
    }));

    // Human-readable summary kept for backward compatibility with existing sheet consumers.
    const itemsDescription = itemsSnapshot
      .map((it) => `${it.name} (x${it.quantity}) - ${formatINR(it.lineTotal)}`)
      .join(', ');

    // Remember the customer's phone for future presets (e.g. custom cake booking).
    try {
      window.localStorage.setItem('choccoWheelCustomerPhone', customerPhone);
    } catch {
      // Storage may be unavailable (private mode); ignore.
    }

    // Client-side validation above guarantees we never submit an order without
    // a complete normalized line-item snapshot. The `order` object is the shape
    // an API/database layer should persist directly.
    const orderPayload = {
      schemaVersion: 2,
      branch: branchLower,
      customerName,
      customerPhone,
      orderType,
      deliveryAddress: orderType === 'Parcel' ? deliveryAddress.trim() : '',
      notes,
      items: itemsSnapshot,
      subtotal: totalPrice,
      fees: 0,
      total: totalPrice,
      currency: 'INR',
      createdAt: new Date().toISOString(),
    };

    // 2. Log order details (non-blocking) to the Google Sheets Web App endpoint.
    // `itemsDescription` is retained for backward compatibility with legacy
    // sheet columns, while `items` is now the normalized snapshot array.
    logOrderToSheets({
      ...orderPayload,
      itemsDescription,
      totalPrice: totalPrice,
      itemCount: itemsSnapshot.reduce((sum, it) => sum + it.quantity, 0),
    });

    // Format item lines for WhatsApp message
    const itemLines = itemsSnapshot
      .map((it) => {
        const variantLabel = it.variant ? ` [${it.variant}]` : '';
        const optionsLabel = it.options ? ` (${it.options})` : '';
        return `• ${it.name}${variantLabel}${optionsLabel} (x${it.quantity}) - ${formatINR(it.lineTotal)}`;
      })
      .join('\n');

    const message =
      `*Chocco Wheel - New Order* 🥐🎂\n` +
      `--------------------------------\n` +
      `*Full Name:* ${customerName}\n` +
      `*Phone Number:* ${customerPhone}\n` +
      `*Order Type:* ${orderType}\n` +
      `*Selected Branch:* ${branch}\n` +
      (orderType === 'Parcel' ? `*Delivery Address:* ${deliveryAddress.trim()}\n` : `*Dine-in Order*\n`) +
      (notes ? `*Notes:* ${notes}\n` : '') +
      `--------------------------------\n` +
      `*Order Items:*\n${itemLines}\n` +
      `--------------------------------\n` +
      `*Total: ${formatINR(totalPrice)}*\n` +
      `--------------------------------\n` +
      `_Thanks for ordering from Chocco Wheel!_`;

    const generatedUrl = `https://api.whatsapp.com/send?phone=${whatsappNumber}&text=${encodeURIComponent(message)}`;
    setWhatsappUrl(generatedUrl);
    setConfirmedSnapshot({
      name: customerName,
      branch,
      orderType,
      items: normalizedItems,
      legacyItemsDescription: itemsDescription,
      total: totalPrice,
      notes,
    });
    setOrderConfirmed(true);
    setIsSubmitting(false);

    onSuccess({
      name: customerName,
      branch,
      total: totalPrice,
    });

    try {
      const waTab = window.open(generatedUrl, '_blank');
      if (waTab) {
        waTab.opener = null; // security: prevent reverse-tabnabbing
      } else {
        window.location.href = generatedUrl;
      }
    } catch (err) {
      console.error('Unable to open WhatsApp automatically:', err);
    }
  };

  const inputBase =
    'w-full px-3.5 py-2.5 rounded-lg border bg-white text-sm text-[#1b1c1a] placeholder:text-[#827377] outline-none transition-all';
  const inputNormal = `${inputBase} border-[#d3c2c7] focus:border-[#8d4d3f] focus:ring-2 focus:ring-[#8d4d3f]/15`;
  const inputError = `${inputBase} border-red-400 focus:border-red-500 focus:ring-2 focus:ring-red-100`;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/60 backdrop-blur-xs transition-opacity overflow-y-auto"
      onClick={(e) => {
        if (e.target === e.currentTarget) closeModal();
      }}
    >
      <div className="relative w-full max-w-[980px] bg-white rounded-2xl shadow-2xl p-5 sm:p-7 my-auto border border-neutral-200 transition-all text-[#1b1c1a]">
        {/* Header */}
        <div className="relative flex items-center justify-center pb-4 border-b border-[#efe9e6]">
          <button
            type="button"
            onClick={closeModal}
            className="absolute left-0 top-0 text-[#1b1c1a] hover:text-[#8d4d3f] p-1.5 rounded-full hover:bg-[#f7f3f1] text-xl font-bold leading-none cursor-pointer focus:outline-none disabled:opacity-50 disabled:cursor-not-allowed"
            aria-label="Close"
            disabled={isSubmitting}
          >
            ✕
          </button>

          <div className="text-center px-10">
            <p className="text-[11px] sm:text-xs font-bold uppercase tracking-[0.18em] text-[#8d4d3f]">
              Secure Checkout
            </p>
            <h2 className="text-2xl sm:text-3xl font-extrabold text-[#1b1c1a] tracking-tight mt-1">
              Checkout Details
            </h2>
          </div>
        </div>

        {/* Confetti Animation when Order is Placed */}
        <ConfettiEffect active={orderConfirmed} />

        {orderConfirmed && confirmedSnapshot ? (
          <div className="py-6 sm:py-8 animate-pop-in relative z-10">
            <div className="max-w-2xl mx-auto text-center space-y-4">
              <div className="relative mx-auto w-20 h-20 flex items-center justify-center">
                <div className="absolute inset-0 rounded-full bg-emerald-200/60 animate-ping opacity-75"></div>
                <div className="relative w-16 h-16 bg-gradient-to-tr from-emerald-500 to-emerald-400 text-white rounded-full flex items-center justify-center shadow-lg shadow-emerald-500/30 animate-pop-in">
                  <span className="material-symbols-outlined text-[38px]">check</span>
                </div>
              </div>

              <div className="space-y-1">
                <span className="text-xs font-bold text-emerald-600 uppercase tracking-widest">
                  Order Received Successfully
                </span>
                <h3 className="text-2xl font-bold text-[#1b1c1a]">Thank You, {confirmedSnapshot.name}!</h3>
                <p className="text-sm text-[#504447] leading-relaxed">
                  Your order is registered for the <strong className="text-[#8d4d3f] font-bold">{confirmedSnapshot.branch}</strong> branch
                  {confirmedSnapshot.orderType === 'Parcel' ? ' for parcel delivery' : ' for dine-in'}.
                </p>
              </div>
            </div>

            <div className="mt-6 grid grid-cols-1 lg:grid-cols-2 gap-5 text-left">
              <div className="rounded-xl border border-[#eadfda] bg-[#fcfaf8] p-4 sm:p-5">
                <h4 className="text-sm font-bold text-[#220412] flex items-center gap-2">
                  <span className="material-symbols-outlined text-[18px] text-[#8d4d3f]">receipt_long</span>
                  Order Items
                </h4>
                <div className="mt-3 space-y-3">
                  {(confirmedSnapshot.items.length > 0
                    ? confirmedSnapshot.items
                    : normalizeStoredItems(confirmedSnapshot.legacyItemsDescription)
                  ).map((item) => (
                    <div key={`${item.productId}-${item.name}`} className="flex items-start justify-between gap-3 text-sm">
                      <div className="min-w-0">
                        <p className="font-medium text-[#1b1c1a] leading-snug">
                          {item.name}
                          {item.variant ? <span className="text-[#827377]"> ({item.variant})</span> : null}
                        </p>
                        <p className="text-xs text-[#827377] mt-0.5">
                          Qty {item.quantity} × {formatINR(item.price)}
                        </p>
                      </div>
                      <p className="font-semibold text-[#220412] shrink-0">{formatINR(item.lineTotal)}</p>
                    </div>
                  ))}
                </div>
                <div className="mt-4 pt-3 border-t border-[#eadfda] flex items-center justify-between">
                  <span className="text-sm font-semibold text-[#504447]">Total</span>
                  <span className="text-lg font-bold text-[#8d4d3f]">{formatINR(confirmedSnapshot.total)}</span>
                </div>
              </div>

              <div className="rounded-xl border border-[#eadfda] bg-white p-4 sm:p-5 space-y-4">
                <div>
                  <h4 className="text-sm font-bold text-[#220412] flex items-center gap-2">
                    <span className="material-symbols-outlined text-[18px] text-[#8d4d3f]">storefront</span>
                    Next Step
                  </h4>
                  <p className="text-sm text-[#504447] mt-2 leading-relaxed">
                    Continue to WhatsApp to send your order message to the {confirmedSnapshot.branch} branch. They will confirm parcel charges, timing, and availability.
                  </p>
                </div>
                {confirmedSnapshot.notes && (
                  <div className="text-sm">
                    <p className="font-semibold text-[#220412]">Notes</p>
                    <p className="text-[#504447] mt-1 whitespace-pre-wrap">{confirmedSnapshot.notes}</p>
                  </div>
                )}
                <div className="pt-1 space-y-2.5">
                  <a
                    href={whatsappUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="w-full inline-flex items-center justify-center gap-2 py-3.5 px-6 rounded-lg bg-[#8d4d3f] text-white hover:bg-[#7a3e30] font-semibold text-base transition-all duration-200 shadow-md hover:shadow-xl hover:scale-[1.01] active:scale-[0.99] animate-pulse-glow"
                  >
                    <span>Continue to WhatsApp</span>
                    <span className="material-symbols-outlined text-[18px]">chat</span>
                  </a>
                  <button
                    type="button"
                    onClick={closeModal}
                    className="w-full py-2.5 px-4 text-sm font-medium text-[#504447] hover:text-[#1b1c1a] transition-colors cursor-pointer"
                  >
                    Close Window
                  </button>
                </div>
              </div>
            </div>
          </div>
        ) : (
          <div className="mt-5 grid grid-cols-1 lg:grid-cols-[minmax(0,1.05fr)_minmax(0,0.95fr)] gap-5 lg:gap-6 items-start">
            {/* Left: form (summary appears first on small screens via order classes) */}
            <form onSubmit={handleSubmit} className="space-y-4 order-2 lg:order-1" noValidate>
              {submitError && (
                <div className="p-3 rounded-lg bg-red-50 border border-red-200 text-red-700 text-xs sm:text-sm font-medium flex items-start gap-2">
                  <span className="material-symbols-outlined text-[18px] text-red-600 mt-0.5">error</span>
                  <span>{submitError}</span>
                </div>
              )}

              {/* Contact */}
              <section className="rounded-xl border border-[#eadfda] bg-[#fcfaf8] p-4 sm:p-5">
                <div className="flex items-center gap-2 mb-3">
                  <span className="w-7 h-7 rounded-full bg-[#3c1828] text-white text-xs font-bold flex items-center justify-center">1</span>
                  <div>
                    <h3 className="text-sm sm:text-base font-bold text-[#220412]">Contact</h3>
                    <p className="text-[11px] sm:text-xs text-[#827377]">We’ll use this to confirm your order.</p>
                  </div>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label htmlFor="checkout-full-name" className="block text-xs font-semibold text-[#504447] mb-1.5">
                      Full Name <span className="text-red-500">*</span>
                    </label>
                    <input
                      id="checkout-full-name"
                      type="text"
                      value={fullName}
                      onChange={(e) => {
                        setFullName(e.target.value);
                        if (fieldErrors.fullName) setFieldErrors((p) => ({ ...p, fullName: undefined }));
                        if (submitError) setSubmitError('');
                      }}
                      placeholder="Your full name"
                      className={fieldErrors.fullName ? inputError : inputNormal}
                      autoComplete="name"
                      aria-invalid={!!fieldErrors.fullName}
                      aria-describedby={fieldErrors.fullName ? 'checkout-full-name-error' : undefined}
                      required
                    />
                    {fieldErrors.fullName && (
                      <p id="checkout-full-name-error" className="mt-1.5 text-xs text-red-600">
                        {fieldErrors.fullName}
                      </p>
                    )}
                  </div>
                  <div>
                    <label htmlFor="checkout-phone" className="block text-xs font-semibold text-[#504447] mb-1.5">
                      Phone Number <span className="text-red-500">*</span>
                    </label>
                    <input
                      id="checkout-phone"
                      type="tel"
                      value={phoneNumber}
                      onChange={(e) => {
                        setPhoneNumber(e.target.value);
                        if (fieldErrors.phoneNumber) setFieldErrors((p) => ({ ...p, phoneNumber: undefined }));
                        if (submitError) setSubmitError('');
                      }}
                      placeholder="10-digit mobile number"
                      className={fieldErrors.phoneNumber ? inputError : inputNormal}
                      autoComplete="tel"
                      inputMode="tel"
                      aria-invalid={!!fieldErrors.phoneNumber}
                      aria-describedby={fieldErrors.phoneNumber ? 'checkout-phone-error' : undefined}
                      required
                    />
                    {fieldErrors.phoneNumber && (
                      <p id="checkout-phone-error" className="mt-1.5 text-xs text-red-600">
                        {fieldErrors.phoneNumber}
                      </p>
                    )}
                  </div>
                </div>
              </section>

              {/* Delivery / Fulfillment */}
              <section className="rounded-xl border border-[#eadfda] bg-[#fcfaf8] p-4 sm:p-5">
                <div className="flex items-center gap-2 mb-3">
                  <span className="w-7 h-7 rounded-full bg-[#3c1828] text-white text-xs font-bold flex items-center justify-center">2</span>
                  <div>
                    <h3 className="text-sm sm:text-base font-bold text-[#220412]">Delivery / Fulfillment</h3>
                    <p className="text-[11px] sm:text-xs text-[#827377]">Choose how you’d like to receive your order.</p>
                  </div>
                </div>

                <div className="space-y-3">
                  <div>
                    <span className="block text-xs font-semibold text-[#504447] mb-2">Order Type <span className="text-red-500">*</span></span>
                    <div className="grid grid-cols-2 gap-2">
                      {(['Parcel', 'Dine-in'] as const).map((type) => {
                        const active = orderType === type;
                        return (
                          <label
                            key={type}
                            className={`flex items-center gap-2.5 px-3 py-2.5 rounded-lg border cursor-pointer transition-colors ${
                              active
                                ? 'border-[#8d4d3f] bg-[#fff7f5] text-[#220412]'
                                : 'border-[#e5deda] bg-white text-[#504447] hover:border-[#d3c2c7]'
                            }`}
                          >
                            <input
                              type="radio"
                              name="orderType"
                              value={type}
                              checked={active}
                              onChange={() => {
                                setOrderType(type);
                                if (type === 'Dine-in') {
                                  setFieldErrors((p) => ({ ...p, deliveryAddress: undefined }));
                                }
                                if (submitError) setSubmitError('');
                              }}
                              className="w-4 h-4 text-[#8d4d3f] focus:ring-[#8d4d3f] accent-[#8d4d3f] cursor-pointer"
                            />
                            <span className="text-sm font-medium">{type}</span>
                          </label>
                        );
                      })}
                    </div>
                  </div>

                  <div>
                    <label htmlFor="checkout-branch" className="block text-xs font-semibold text-[#504447] mb-1.5">
                      Branch <span className="text-red-500">*</span>
                    </label>
                    <select
                      id="checkout-branch"
                      value={selectedBranch}
                      onChange={(e) => {
                        setSelectedBranch(e.target.value);
                        if (fieldErrors.selectedBranch) setFieldErrors((p) => ({ ...p, selectedBranch: undefined }));
                        if (submitError) setSubmitError('');
                      }}
                      className={`${fieldErrors.selectedBranch ? inputError : inputNormal} cursor-pointer`}
                      aria-invalid={!!fieldErrors.selectedBranch}
                      aria-describedby={fieldErrors.selectedBranch ? 'checkout-branch-error' : undefined}
                      required
                    >
                      <option value="">Select a branch</option>
                      <option value="Mannarkkad">Mannarkkad</option>
                      <option value="Kalladikode">Kalladikode</option>
                      <option value="Mundur">Mundur</option>
                    </select>
                    {fieldErrors.selectedBranch && (
                      <p id="checkout-branch-error" className="mt-1.5 text-xs text-red-600">
                        {fieldErrors.selectedBranch}
                      </p>
                    )}
                  </div>

                  <div>
                    <label htmlFor="checkout-address" className="block text-xs font-semibold text-[#504447] mb-1.5">
                      Delivery Address {orderType === 'Parcel' ? <span className="text-red-500">*</span> : <span className="text-[#827377] font-normal">(optional for dine-in)</span>}
                    </label>
                    <textarea
                      id="checkout-address"
                      value={deliveryAddress}
                      onChange={(e) => {
                        setDeliveryAddress(e.target.value);
                        if (fieldErrors.deliveryAddress) setFieldErrors((p) => ({ ...p, deliveryAddress: undefined }));
                        if (submitError) setSubmitError('');
                      }}
                      placeholder={orderType === 'Parcel' ? 'House/building, street, landmark, locality' : 'Optional (leave blank for dine-in)'}
                      rows={3}
                      className={`${fieldErrors.deliveryAddress ? inputError : inputNormal} resize-y min-h-[84px]`}
                      aria-invalid={!!fieldErrors.deliveryAddress}
                      aria-describedby={fieldErrors.deliveryAddress ? 'checkout-address-error' : undefined}
                    />
                    {fieldErrors.deliveryAddress && (
                      <p id="checkout-address-error" className="mt-1.5 text-xs text-red-600">
                        {fieldErrors.deliveryAddress}
                      </p>
                    )}
                  </div>
                </div>
              </section>

              {/* Payment / Notes */}
              <section className="rounded-xl border border-[#eadfda] bg-[#fcfaf8] p-4 sm:p-5">
                <div className="flex items-center gap-2 mb-3">
                  <span className="w-7 h-7 rounded-full bg-[#3c1828] text-white text-xs font-bold flex items-center justify-center">3</span>
                  <div>
                    <h3 className="text-sm sm:text-base font-bold text-[#220412]">Payment / Notes</h3>
                    <p className="text-[11px] sm:text-xs text-[#827377]">Payment and parcel charges are confirmed on WhatsApp.</p>
                  </div>
                </div>

                <div className="space-y-3">
                  <div className="rounded-lg border border-[#efe6e2] bg-white px-3.5 py-3 text-sm text-[#504447] flex items-start gap-2.5">
                    <span className="material-symbols-outlined text-[18px] text-[#8d4d3f] mt-0.5">payments</span>
                    <div>
                      <p className="font-medium text-[#220412]">Payment on confirmation</p>
                      <p className="text-xs text-[#827377] mt-0.5">No online payment is collected here. The branch will confirm total/parcel charges on WhatsApp.</p>
                    </div>
                  </div>

                  <div>
                    <label htmlFor="checkout-notes" className="block text-xs font-semibold text-[#504447] mb-1.5">
                      Order Notes <span className="text-[#827377] font-normal">(optional)</span>
                    </label>
                    <textarea
                      id="checkout-notes"
                      value={orderNotes}
                      onChange={(e) => setOrderNotes(e.target.value)}
                      placeholder="Any special request, delivery note, or preferred time"
                      rows={2}
                      className={`${inputNormal} resize-y min-h-[72px]`}
                    />
                  </div>
                </div>
              </section>

              {/* Submit (mobile also sees summary above/below; keep button prominent) */}
              <div className="pt-1 space-y-2">
                <button
                  type="submit"
                  disabled={isSubmitting || normalizedItems.length === 0}
                  className="w-full py-3.5 px-6 rounded-lg bg-[#8d4d3f] text-white hover:bg-[#7a3e30] disabled:bg-[#c9b8b2] disabled:text-white/90 font-semibold text-base sm:text-lg transition-colors shadow-sm active:scale-[0.99] cursor-pointer flex items-center justify-center gap-2 disabled:cursor-not-allowed"
                >
                  {isSubmitting ? (
                    <>
                      <svg className="animate-spin -ml-1 mr-1 h-5 w-5 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" aria-hidden="true">
                        <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                        <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                      </svg>
                      <span>Placing Order...</span>
                    </>
                  ) : (
                    <>
                      <span>Place Order via WhatsApp</span>
                      <span className="material-symbols-outlined text-[18px]">arrow_forward</span>
                    </>
                  )}
                </button>
                <p className="text-[11px] text-[#827377] text-center leading-relaxed">
                  By placing the order, you’ll be redirected to WhatsApp with your itemized order details.
                </p>
              </div>
            </form>

            {/* Right: order summary */}
            <aside className="order-1 lg:order-2 lg:sticky lg:top-2 rounded-xl border border-[#eadfda] bg-white p-4 sm:p-5">
              <div className="flex items-center justify-between gap-3">
                <div>
                  <h3 className="text-sm sm:text-base font-bold text-[#220412] flex items-center gap-2">
                    <span className="material-symbols-outlined text-[18px] text-[#8d4d3f]">shopping_bag</span>
                    Order Summary
                  </h3>
                  <p className="text-[11px] sm:text-xs text-[#827377] mt-0.5">Verify your items before placing the order.</p>
                </div>
                <span className="text-xs font-semibold text-[#504447] bg-[#f7f3f1] px-2.5 py-1 rounded-full border border-[#efe6e2]">
                  {normalizedItems.reduce((sum, it) => sum + it.quantity, 0)} item{normalizedItems.reduce((sum, it) => sum + it.quantity, 0) === 1 ? '' : 's'}
                </span>
              </div>

              {fieldErrors.items && (
                <div className="mt-3 p-3 rounded-lg bg-red-50 border border-red-200 text-red-700 text-xs sm:text-sm">
                  {fieldErrors.items}
                </div>
              )}

              <div className="mt-4 space-y-3 max-h-[320px] overflow-y-auto pr-1 custom-scrollbar">
                {normalizedItems.length > 0 ? (
                  normalizedItems.map((item) => (
                    <div
                      key={`${item.productId}-${item.name}-${item.variant}-${item.options}`}
                      className="flex items-start gap-3 pb-3 border-b border-[#f0e9e6] last:border-b-0 last:pb-0"
                    >
                      {item.image ? (
                        <img
                          src={item.image}
                          alt={item.name}
                          className="w-14 h-14 rounded-lg object-cover bg-[#f5f3ef] border border-[#efe6e2] shrink-0"
                          loading="lazy"
                        />
                      ) : (
                        <div className="w-14 h-14 rounded-lg bg-[#f5f3ef] border border-[#efe6e2] shrink-0 flex items-center justify-center text-[#8d4d3f]">
                          <span className="material-symbols-outlined text-[20px]">bakery_dining</span>
                        </div>
                      )}
                      <div className="min-w-0 flex-1">
                        <p className="text-sm font-semibold text-[#220412] leading-snug">{item.name}</p>
                        <p className="text-[11px] text-[#827377] mt-0.5">
                          {item.variant ? `${item.variant} · ` : ''}
                          {item.options ? `${item.options} · ` : ''}
                          Qty {item.quantity}
                        </p>
                        <p className="text-xs text-[#504447] mt-1">{formatINR(item.price)} each</p>
                      </div>
                      <div className="text-sm font-bold text-[#220412] shrink-0">
                        {formatINR(item.lineTotal)}
                      </div>
                    </div>
                  ))
                ) : (
                  <div className="py-8 text-center text-sm text-[#827377] border border-dashed border-[#eadfda] rounded-lg bg-[#fcfaf8]">
                    <span className="material-symbols-outlined text-[28px] block mb-1 text-[#c9b8b2]">shopping_cart_off</span>
                    No items in this order.
                  </div>
                )}
              </div>

              <div className="mt-4 pt-4 border-t border-[#eadfda] space-y-2 text-sm">
                <div className="flex items-center justify-between text-[#504447]">
                  <span>Subtotal</span>
                  <span className="font-medium text-[#220412]">{formatINR(computedTotal)}</span>
                </div>
                <div className="flex items-center justify-between text-[#504447]">
                  <span>Parcel / delivery charge</span>
                  <span className="font-medium text-[#8d4d3f]">Confirmed on WhatsApp</span>
                </div>
                <div className="flex items-center justify-between pt-2 border-t border-[#f0e9e6]">
                  <span className="text-base font-bold text-[#220412]">Total</span>
                  <span className="text-xl font-extrabold text-[#8d4d3f]">{formatINR(computedTotal)}</span>
                </div>
              </div>

              <div className="mt-4 rounded-lg bg-[#f8f5f2] border border-[#efe6e2] p-3 text-[11px] sm:text-xs text-[#504447] space-y-1.5 leading-relaxed">
                <p className="font-semibold text-[#3c1828]">Delivery notes</p>
                <p>• Product images are for illustrative purposes only.</p>
                <p>• Parcel charge will be messaged by the branch.</p>
                <p>• Free delivery within 3 km (where available).</p>
                <p>• Please consume within 2 hours of delivery.</p>
              </div>
            </aside>
          </div>
        )}
      </div>
    </div>
  );
};
