import React from 'react';
import { CheckoutItem } from './CheckoutModal';

interface CartDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  items: CheckoutItem[];
  onUpdateQty: (id: number, delta: number) => void;
  onRemoveItem: (id: number) => void;
  onProceedToCheckout: () => void;
}

export const CartDrawer: React.FC<CartDrawerProps> = ({
  isOpen,
  onClose,
  items,
  onUpdateQty,
  onRemoveItem,
  onProceedToCheckout,
}) => {
  const totalCount = items.reduce((sum, item) => sum + item.qty, 0);
  const subtotal = items.reduce((sum, item) => sum + item.price * item.qty, 0);

  return (
    <>
      {/* Backdrop */}
      <div
        className={`fixed inset-0 bg-[#220412]/50 backdrop-blur-xs z-50 transition-opacity duration-300 ${
          isOpen ? 'opacity-100 pointer-events-auto' : 'opacity-0 pointer-events-none'
        }`}
        onClick={onClose}
      />

      {/* Drawer */}
      <aside
        className={`fixed top-0 right-0 h-full w-full max-w-md bg-[#fbf9f5] z-50 shadow-2xl transform transition-transform duration-300 flex flex-col ${
          isOpen ? 'translate-x-0' : 'translate-x-full'
        }`}
      >
        {/* Header */}
        <div className="p-5 sm:p-6 border-b border-[#d3c2c7]/40 flex items-center justify-between bg-[#f5f3ef]">
          <div className="flex items-center gap-2">
            <span className="material-symbols-outlined text-[#220412] text-[24px]">
              shopping_bag
            </span>
            <h3 className="text-lg font-bold text-[#220412]">Your Harvest Basket</h3>
            <span className="text-xs font-bold text-[#8d4d3f]">({totalCount})</span>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-full hover:bg-[#efeeea] text-[#827377] hover:text-[#220412] transition-colors cursor-pointer"
          >
            <span className="material-symbols-outlined text-[20px]">close</span>
          </button>
        </div>

        {/* Free Delivery Bar */}
        <div className="px-6 py-2.5 bg-[#8d4d3f]/10 border-b border-[#8d4d3f]/20 text-xs">
          <div className="flex justify-between text-[#220412] font-medium mb-1">
            <span>Free local delivery within 3 km</span>
            <span className="font-bold text-[#8d4d3f]">Express Dispatch</span>
          </div>
          <div className="w-full bg-[#eae8e4] h-1.5 rounded-full overflow-hidden">
            <div className="bg-[#8d4d3f] h-full rounded-full w-4/5"></div>
          </div>
        </div>

        {/* Cart Item List */}
        <div className="flex-1 overflow-y-auto p-5 sm:p-6 space-y-3.5 custom-scrollbar">
          {items.length === 0 ? (
            <div className="text-center py-16 text-[#827377] space-y-3">
              <span className="material-symbols-outlined text-[48px]">shopping_basket</span>
              <p className="text-sm font-medium text-[#504447]">
                Your basket is currently empty.
              </p>
              <button
                onClick={() => {
                  onClose();
                  document.getElementById('products-section')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
                }}
                className="mt-2 px-5 py-2 rounded-full bg-[#3c1828] text-[#fbf9f5] text-xs font-semibold hover:bg-[#8d4d3f] cursor-pointer"
              >
                Browse Fresh Items
              </button>
            </div>
          ) : (
            items.map((item) => (
              <div
                key={item.id}
                className="flex items-center justify-between gap-3 p-3.5 rounded-xl bg-[#f5f3ef] border border-[#d3c2c7]/40 shadow-2xs"
              >
                <div className="flex-1">
                  <h5 className="text-sm font-bold text-[#220412] leading-tight">
                    {item.name}
                  </h5>
                  <div className="text-xs text-[#8d4d3f] font-semibold mt-0.5">
                    ₹{item.price.toFixed(2)} each
                  </div>

                  <div className="flex items-center gap-2 mt-2">
                    <button
                      onClick={() => onUpdateQty(item.id, -1)}
                      className="w-6 h-6 rounded-full bg-white border border-[#d3c2c7] flex items-center justify-center text-[#220412] hover:bg-[#8d4d3f] hover:text-white transition-colors cursor-pointer"
                    >
                      <span className="material-symbols-outlined text-[13px]">remove</span>
                    </button>
                    <span className="text-xs font-bold px-1.5">{item.qty}</span>
                    <button
                      onClick={() => onUpdateQty(item.id, 1)}
                      className="w-6 h-6 rounded-full bg-white border border-[#d3c2c7] flex items-center justify-center text-[#220412] hover:bg-[#8d4d3f] hover:text-white transition-colors cursor-pointer"
                    >
                      <span className="material-symbols-outlined text-[13px]">add</span>
                    </button>
                  </div>
                </div>

                <div className="text-right flex flex-col items-end">
                  <div className="text-sm font-bold text-[#220412]">
                    ₹{(item.price * item.qty).toFixed(2)}
                  </div>
                  <button
                    onClick={() => onRemoveItem(item.id)}
                    className="text-[#827377] hover:text-red-600 text-xs mt-2 transition-colors cursor-pointer"
                  >
                    Remove
                  </button>
                </div>
              </div>
            ))
          )}
        </div>

        {/* Footer & Checkout Trigger */}
        {items.length > 0 && (
          <div className="p-5 sm:p-6 border-t border-[#d3c2c7]/40 bg-[#f5f3ef] space-y-3.5">
            <div className="space-y-1.5 text-xs sm:text-sm">
              <div className="flex justify-between text-[#504447]">
                <span>Subtotal</span>
                <span className="font-semibold text-[#220412]">₹{subtotal.toFixed(2)}</span>
              </div>
              <div className="flex justify-between text-[#504447]">
                <span>Parcel Charge</span>
                <span className="font-semibold text-[#8d4d3f]">Will be messaged</span>
              </div>
              <div className="flex justify-between text-base font-bold text-[#220412] pt-2 border-t border-[#d3c2c7]/30">
                <span>Estimated Total</span>
                <span className="text-xl text-[#8d4d3f]">₹{subtotal.toFixed(2)}</span>
              </div>
            </div>

            <button
              onClick={() => {
                onClose();
                onProceedToCheckout();
              }}
              className="w-full py-3.5 rounded-full bg-[#3c1828] text-[#fbf9f5] hover:bg-[#8d4d3f] font-semibold text-sm sm:text-base shadow-lg transition-all duration-200 flex items-center justify-center gap-2 hover:scale-[1.02] active:scale-98 cursor-pointer animate-pulse-glow"
            >
              <span>Proceed to Checkout</span>
              <span className="material-symbols-outlined text-[18px]">lock</span>
            </button>

            <div className="text-center text-[11px] text-[#827377]">
              Mannarkkad · Kalladikode · Mundur · Fresh baked daily
            </div>
          </div>
        )}
      </aside>
    </>
  );
};
