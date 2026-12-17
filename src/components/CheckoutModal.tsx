import React, { useState, useEffect } from 'react';
import { ConfettiEffect } from './Confetti';

export interface CheckoutItem {
  id: number;
  name: string;
  price: number;
  qty: number;
}

interface CheckoutModalProps {
  isOpen: boolean;
  onClose: () => void;
  items: CheckoutItem[];
  defaultTotal?: number;
  onSuccess: (details: { name: string; branch: string; total: number }) => void;
}

// Google Apps Script (Sheets) Web App endpoint that receives order payloads.
const GOOGLE_SHEETS_ENDPOINT =
  'https://script.google.com/macros/s/AKfycbw7Hmk43FOTj_OrBGjOgUlOi789lOS71S5CPkgWovnCDGGWXfPbOZx2cYRkSgbSW9Ae/exec';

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
  const [orderType, setOrderType] = useState<'Parcel' | 'Dine-in'>('Parcel');
  const [selectedBranch, setSelectedBranch] = useState('');
  const [errorMsg, setErrorMsg] = useState('');
  const [orderConfirmed, setOrderConfirmed] = useState(false);
  const [whatsappUrl, setWhatsappUrl] = useState('');

  const [isSubmitting, setIsSubmitting] = useState(false);

  // Calculate total amount
  const computedTotal = items.length > 0
    ? items.reduce((sum, item) => sum + item.price * item.qty, 0)
    : (defaultTotal ?? 600.0);

  // Reset errors when modal opens or inputs change
  useEffect(() => {
    if (isOpen) {
      setErrorMsg('');
      setOrderConfirmed(false);
      setWhatsappUrl('');
      setIsSubmitting(false);
    }
  }, [isOpen]);

  if (!isOpen) return null;

  // BUG FIX: order logging is now best-effort and non-blocking. Previously the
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
    setErrorMsg('');
    setOrderConfirmed(false);
    setWhatsappUrl('');
    setIsSubmitting(false);
  };

  // BUG FIX: reset before closing so reopening the modal never briefly flashes
  // the previous "Thank You" success screen.
  const closeModal = () => {
    resetTransientState();
    onClose();
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();

    if (!fullName.trim()) {
      setErrorMsg('Please enter your Full Name.');
      return;
    }
    if (!phoneNumber.trim()) {
      setErrorMsg('Please enter your Phone Number.');
      return;
    }
    // BUG FIX: reject obviously invalid phone numbers that the native `required`
    // attribute happily accepts (e.g. a single character or letters).
    if (phoneNumber.replace(/\D/g, '').length < 10) {
      setErrorMsg('Please enter a valid Phone Number (at least 10 digits).');
      return;
    }
    if (!selectedBranch) {
      setErrorMsg('Please select a Branch (Mannarkkad, Kalladikode, or Mundur).');
      return;
    }
    if (orderType === 'Parcel' && !deliveryAddress.trim()) {
      setErrorMsg('Please enter your Delivery Address for parcel service.');
      return;
    }

    setErrorMsg('');
    setIsSubmitting(true);

    const customerName = fullName.trim();
    const customerPhone = phoneNumber.trim();
    const branch = selectedBranch.toLowerCase();
    const totalPrice = computedTotal;

    // 1. Route to WhatsApp using selected branch logic
    let whatsappNumber = '';
    if (branch === 'mannarkkad') whatsappNumber = '919961563339';
    else if (branch === 'kalladikode') whatsappNumber = '919961563338';
    else if (branch === 'mundur') whatsappNumber = '919656763337';
    else whatsappNumber = '919961563339';

    // Format items for logging & messaging
    const itemsDescription = items.length > 0
      ? items.map((it) => `${it.name} (x${it.qty})`).join(', ')
      : 'Chocco Wheel Artisan Selection';

    // Remember the customer's phone for future presets (e.g. custom cake booking).
    try {
      window.localStorage.setItem('choccoWheelCustomerPhone', customerPhone);
    } catch {
      // Storage may be unavailable (private mode); ignore.
    }

    // 2. Log order details (non-blocking) to the Google Sheets Web App endpoint.
    logOrderToSheets({
      branch,
      customerName,
      customerPhone,
      items: itemsDescription,
      totalPrice,
    });

    // Format item lines for WhatsApp message
    let itemLines = '';
    if (items.length > 0) {
      itemLines = items
        .map((it) => `• ${it.name} (x${it.qty}) - ₹${(it.price * it.qty).toFixed(2)}`)
        .join('\n');
    } else {
      itemLines = `• Chocco Wheel Signature Selection - ₹${computedTotal.toFixed(2)}`;
    }

    const message = `*Chocco Wheel - New Order* 🥐🎂\n` +
      `--------------------------------\n` +
      `*Full Name:* ${customerName}\n` +
      `*Phone Number:* ${customerPhone}\n` +
      `*Order Type:* ${orderType}\n` +
      `*Selected Branch:* ${selectedBranch}\n` +
      (orderType === 'Parcel' ? `*Delivery Address:* ${deliveryAddress.trim()}\n` : `*Dine-in Order*\n`) +
      `--------------------------------\n` +
      `*Order Items:*\n${itemLines}\n` +
      `--------------------------------\n` +
      `*Total: ₹${computedTotal.toFixed(2)}*\n` +
      `--------------------------------\n` +
      `_Thanks for ordering from Chocco Wheel!_`;

    const generatedUrl = `https://api.whatsapp.com/send?phone=${whatsappNumber}&text=${encodeURIComponent(message)}`;
    setWhatsappUrl(generatedUrl);
    setOrderConfirmed(true);
    setIsSubmitting(false);

    onSuccess({
      name: customerName,
      branch: selectedBranch,
      total: computedTotal,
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

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/60 backdrop-blur-xs transition-opacity overflow-y-auto"
      onClick={(e) => {
        if (e.target === e.currentTarget) closeModal();
      }}
    >
      <div className="relative w-full max-w-[540px] bg-white rounded-xl shadow-2xl p-6 sm:p-8 my-auto border border-neutral-200 transition-all text-[#1b1c1a]">
        {/* Top Header matching image.png */}
        <div className="relative flex items-center justify-center pb-4">
          {/* Close button on Top-Left matching image.png */}
          <button
            type="button"
            onClick={closeModal}
            className="absolute left-0 top-0 text-[#1b1c1a] hover:text-[#8d4d3f] p-1 text-2xl font-bold leading-none cursor-pointer focus:outline-none"
            aria-label="Close"
          >
            ✕
          </button>

          {/* Centered Heading */}
          <h2 className="text-2xl sm:text-3xl font-extrabold text-[#1b1c1a] tracking-tight">
            Checkout Details
          </h2>
        </div>

        {/* Confetti Animation when Order is Placed */}
        <ConfettiEffect active={orderConfirmed} />

        {orderConfirmed ? (
          <div className="py-6 text-center space-y-4 animate-pop-in relative z-10">
            {/* Animated Checkmark with Ripple Glow Ring */}
            <div className="relative mx-auto w-20 h-20 flex items-center justify-center">
              <div className="absolute inset-0 rounded-full bg-emerald-200/60 animate-ping opacity-75"></div>
              <div className="relative w-16 h-16 bg-gradient-to-tr from-emerald-500 to-emerald-400 text-white rounded-full flex items-center justify-center shadow-lg shadow-emerald-500/30 animate-pop-in">
                <span className="material-symbols-outlined text-[38px]">check</span>
              </div>
            </div>

            <div className="space-y-1">
              <span className="text-xs font-bold text-emerald-600 uppercase tracking-widest">
                Order Received Successfully!
              </span>
              <h3 className="text-2xl font-bold text-[#1b1c1a]">Thank You, {fullName}!</h3>
            </div>

            <p className="text-sm text-[#504447] max-w-sm mx-auto leading-relaxed">
              Your order is registered for the <strong className="text-[#8d4d3f] font-bold">{selectedBranch}</strong> branch. We are preparing it fresh!
            </p>

            <div className="p-3.5 bg-[#f5f3ef] border border-[#d3c2c7]/50 rounded-xl text-sm font-semibold text-[#1b1c1a] shadow-xs flex items-center justify-between px-6">
              <span className="text-[#504447]">Total Amount:</span>
              <span className="text-lg font-bold text-[#8d4d3f]">₹{computedTotal.toFixed(2)}</span>
            </div>

            <div className="pt-2 space-y-2.5">
              <a
                href={whatsappUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="w-full inline-flex items-center justify-center gap-2 py-3.5 px-6 rounded-lg bg-[#8d4d3f] text-white hover:bg-[#7a3e30] font-semibold text-base transition-all duration-200 shadow-md hover:shadow-xl hover:scale-[1.02] active:scale-98 animate-pulse-glow"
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
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4 mt-2">
            {errorMsg && (
              <div className="p-2.5 rounded-lg bg-red-50 border border-red-200 text-red-700 text-xs sm:text-sm font-medium flex items-center gap-2">
                <span className="material-symbols-outlined text-[18px] text-red-600">error</span>
                <span>{errorMsg}</span>
              </div>
            )}

            {/* Full Name */}
            <div>
              <input
                type="text"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                placeholder="Full Name"
                className="w-full px-3.5 py-2.5 rounded-sm border border-[#7a7a7a] focus:border-[#8d4d3f] focus:ring-1 focus:ring-[#8d4d3f] text-sm text-[#1b1c1a] placeholder:text-[#827377] outline-none transition-all"
                required
              />
            </div>

            {/* Phone Number */}
            <div>
              <input
                type="tel"
                value={phoneNumber}
                onChange={(e) => setPhoneNumber(e.target.value)}
                placeholder="Phone Number"
                className="w-full px-3.5 py-2.5 rounded-sm border border-[#7a7a7a] focus:border-[#8d4d3f] focus:ring-1 focus:ring-[#8d4d3f] text-sm text-[#1b1c1a] placeholder:text-[#827377] outline-none transition-all"
                required
              />
            </div>

            {/* Delivery Address */}
            <div>
              <textarea
                value={deliveryAddress}
                onChange={(e) => setDeliveryAddress(e.target.value)}
                placeholder="Delivery Address"
                rows={2}
                className="w-full px-3.5 py-2 rounded-sm border border-[#7a7a7a] focus:border-[#8d4d3f] focus:ring-1 focus:ring-[#8d4d3f] text-sm font-mono text-[#1b1c1a] placeholder:text-[#827377] outline-none transition-all resize-y"
              />
            </div>

            {/* Radio Pair: Parcel / Dine-in matching image.png */}
            <div className="flex items-center justify-center gap-8 py-1">
              <label className="flex items-center gap-2 cursor-pointer text-sm sm:text-base font-medium text-[#1b1c1a]">
                <input
                  type="radio"
                  name="orderType"
                  value="Parcel"
                  checked={orderType === 'Parcel'}
                  onChange={() => setOrderType('Parcel')}
                  className="w-4 h-4 text-[#8d4d3f] focus:ring-[#8d4d3f] accent-[#8d4d3f] cursor-pointer"
                />
                <span>Parcel</span>
              </label>

              <label className="flex items-center gap-2 cursor-pointer text-sm sm:text-base font-medium text-[#1b1c1a]">
                <input
                  type="radio"
                  name="orderType"
                  value="Dine-in"
                  checked={orderType === 'Dine-in'}
                  onChange={() => setOrderType('Dine-in')}
                  className="w-4 h-4 text-[#8d4d3f] focus:ring-[#8d4d3f] accent-[#8d4d3f] cursor-pointer"
                />
                <span>Dine-in</span>
              </label>
            </div>

            {/* Select Branch dropdown matching image.png and user request */}
            <div>
              <select
                value={selectedBranch}
                onChange={(e) => setSelectedBranch(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-sm border border-[#7a7a7a] bg-white text-sm text-[#1b1c1a] focus:border-[#8d4d3f] focus:ring-1 focus:ring-[#8d4d3f] outline-none transition-all cursor-pointer"
                required
              >
                <option value="">--Select Branch--</option>
                <option value="Mannarkkad">Mannarkkad</option>
                <option value="Kalladikode">Kalladikode</option>
                <option value="Mundur">Mundur</option>
              </select>
            </div>

            {/* Total display matching image.png */}
            <div className="text-center pt-2">
              <div className="text-2xl sm:text-3xl font-extrabold text-[#1b1c1a] tracking-tight">
                Total: ₹{computedTotal.toFixed(2)}
              </div>
            </div>

            {/* Send Order via WhatsApp button matching image.png */}
            <div className="pt-1">
              <button
                type="submit"
                disabled={isSubmitting}
                className="w-full py-3.5 px-6 rounded-lg bg-[#8d4d3f] text-white hover:bg-[#7a3e30] disabled:bg-[#8d4d3f]/70 font-semibold text-base sm:text-lg transition-colors shadow-sm active:scale-[0.99] cursor-pointer flex items-center justify-center gap-2"
              >
                {isSubmitting ? (
                  <>
                    <svg className="animate-spin -ml-1 mr-2 h-5 w-5 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                      <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                    </svg>
                    <span>Processing Order...</span>
                  </>
                ) : (
                  <span>Send Order via WhatsApp</span>
                )}
              </button>
            </div>

            {/* Delivery Instruction section matching image.png */}
            <div className="pt-6 text-center">
              <h4 className="text-xl sm:text-2xl font-bold text-[#3c1828] mb-2 tracking-tight">
                Delivery Instruction
              </h4>
              <div className="w-48 h-[2px] bg-[#8d4d3f] mx-auto mb-4"></div>

              <div className="text-xs sm:text-sm text-[#1b1c1a] space-y-1 leading-relaxed">
                <p>• Product images are for illustrative purposes only</p>
                <p>• Parcel Charge will be messaged</p>
                <p>• Free delivery within 3 km.</p>
                <p>• Please consume within 2 hours of delivery.</p>
              </div>
            </div>
          </form>
        )}
      </div>
    </div>
  );
};
