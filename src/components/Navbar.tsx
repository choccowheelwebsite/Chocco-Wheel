import React, { useState } from 'react';

interface NavbarProps {
  cartCount: number;
  onOpenCart: () => void;
  onOpenFindUs: () => void;
  searchTerm: string;
  onSearchChange: (term: string) => void;
}

export const Navbar: React.FC<NavbarProps> = ({
  cartCount,
  onOpenCart,
  onOpenFindUs,
  searchTerm,
  onSearchChange,
}) => {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  return (
    <header className="sticky top-0 z-50 w-full bg-[#fbf9f5]/90 backdrop-blur-md border-b border-[#d3c2c7]/40 shadow-xs transition-all duration-300">
      <div className="flex items-center justify-between px-4 sm:px-6 lg:px-12 max-w-[1320px] mx-auto h-20 gap-2 sm:gap-4">
        {/* Brand Logo */}
        <a href="#home" className="flex items-center gap-3 group shrink-0">
          <div className="w-10 h-10 rounded-full bg-[#3c1828] text-[#fbf9f5] flex items-center justify-center shadow-md group-hover:scale-105 transition-transform">
            <span className="material-symbols-outlined text-[22px]">bakery_dining</span>
          </div>
          <div className="flex flex-col">
            <span className="text-lg sm:text-2xl font-serif font-bold text-[#220412] tracking-tight leading-none">
              Chocco Wheel
            </span>
            <span className="text-[10px] sm:text-xs font-semibold text-[#8d4d3f] tracking-widest uppercase mt-0.5">
              Bake House
            </span>
          </div>
        </a>

        {/* Desktop Search Bar (hidden on mobile, visible on lg) */}
        <div className="hidden lg:flex items-center relative flex-1 max-w-md mx-6">
          <span className="material-symbols-outlined absolute left-3.5 text-[#827377] text-[20px] pointer-events-none">
            search
          </span>
          <input
            type="text"
            value={searchTerm}
            onChange={(e) => onSearchChange(e.target.value)}
            placeholder="Search cakes, pastries, savouries, beverages..."
            className="w-full bg-white/90 border border-[#d3c2c7]/60 rounded-full pl-10 pr-10 py-2 text-sm text-[#1b1c1a] placeholder:text-[#827377] focus:outline-none focus:border-[#8d4d3f] focus:ring-2 focus:ring-[#8d4d3f]/20 transition-all shadow-inner"
          />
          {searchTerm && (
            <button
              onClick={() => onSearchChange('')}
              className="absolute right-3 text-[#827377] hover:text-[#220412]"
              title="Clear search"
            >
              <span className="material-symbols-outlined text-[18px]">close</span>
            </button>
          )}
        </div>

        {/* Navigation Links */}
        <nav className="hidden md:flex items-center gap-6 lg:gap-8">
          <a
            href="#home"
            className="text-[#8d4d3f] border-b-2 border-[#8d4d3f] font-semibold pb-1 text-sm transition-colors"
          >
            Home
          </a>
          <a
            href="#products-section"
            className="text-[#504447] hover:text-[#8d4d3f] transition-colors text-sm font-medium"
          >
            Products
          </a>
          <button
            onClick={onOpenFindUs}
            className="text-[#504447] hover:text-[#8d4d3f] transition-colors text-sm font-medium flex items-center gap-1 focus:outline-none cursor-pointer"
          >
            <span className="material-symbols-outlined text-[18px] text-[#8d4d3f]">location_on</span>
            <span>Find Us</span>
          </button>
          <a
            href="#footer-section"
            className="text-[#504447] hover:text-[#8d4d3f] transition-colors text-sm font-medium"
          >
            Contact
          </a>
        </nav>

        {/* Trailing Actions */}
        <div className="flex items-center gap-2 sm:gap-3 shrink-0">
          {/* Live Cart Trigger */}
          <button
            aria-label="View Shopping Basket"
            onClick={onOpenCart}
            className="relative p-2 sm:p-2.5 rounded-full hover:bg-[#efeeea] text-[#220412] transition-all active:scale-95 duration-150 flex items-center justify-center cursor-pointer"
          >
            <span className="material-symbols-outlined text-[24px]">shopping_bag</span>
            {cartCount > 0 && (
              <span
                key={cartCount}
                className="absolute top-1 right-1 bg-[#8d4d3f] text-white text-[10px] font-bold h-4 w-4 rounded-full flex items-center justify-center shadow animate-badge-pop"
              >
                {cartCount}
              </span>
            )}
          </button>

          {/* Order Online CTA Pill */}
          <a
            href="#products-section"
            className="hidden sm:inline-flex items-center gap-1.5 px-4 lg:px-5 py-2.5 rounded-full bg-[#3c1828] text-[#fbf9f5] hover:bg-[#8d4d3f] font-semibold text-xs lg:text-sm shadow-sm transition-all duration-200 hover:scale-[1.02]"
          >
            <span>Order Online</span>
            <span className="material-symbols-outlined text-[16px]">arrow_forward</span>
          </a>

          {/* Mobile Hamburger Button */}
          <button
            aria-label="Toggle Navigation Menu"
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            className="md:hidden p-2 rounded-full hover:bg-[#efeeea] text-[#220412] transition-all cursor-pointer"
          >
            <span className="material-symbols-outlined text-[26px]">
              {mobileMenuOpen ? 'close' : 'menu'}
            </span>
          </button>
        </div>
      </div>

      {/* Mobile Collapsible Navigation Menu */}
      {mobileMenuOpen && (
        <div className="md:hidden bg-[#fbf9f5] border-b border-[#d3c2c7]/30 px-6 py-4 space-y-3 transition-all duration-200 shadow-md">
          <a
            href="#home"
            onClick={() => setMobileMenuOpen(false)}
            className="block py-2 text-base font-semibold text-[#8d4d3f]"
          >
            Home
          </a>
          <a
            href="#products-section"
            onClick={() => setMobileMenuOpen(false)}
            className="block py-2 text-base text-[#504447] hover:text-[#8d4d3f]"
          >
            Products
          </a>
          <button
            onClick={() => {
              setMobileMenuOpen(false);
              onOpenFindUs();
            }}
            className="w-full text-left py-2 text-base text-[#504447] hover:text-[#8d4d3f] flex items-center justify-between cursor-pointer"
          >
            <span className="flex items-center gap-2">
              <span className="material-symbols-outlined text-[20px] text-[#8d4d3f]">location_on</span>
              <span>Find Us</span>
            </span>
            <span className="material-symbols-outlined text-[18px] text-[#827377]">chevron_right</span>
          </button>
          <a
            href="#footer-section"
            onClick={() => setMobileMenuOpen(false)}
            className="block py-2 text-base text-[#504447] hover:text-[#8d4d3f]"
          >
            Contact
          </a>
          <div className="pt-2">
            <a
              href="#products-section"
              onClick={() => setMobileMenuOpen(false)}
              className="w-full inline-flex items-center justify-center gap-2 py-3 rounded-full bg-[#3c1828] text-[#fbf9f5] hover:bg-[#8d4d3f] font-semibold text-sm shadow text-center"
            >
              <span>Order Online Now</span>
              <span className="material-symbols-outlined text-[18px]">arrow_forward</span>
            </a>
          </div>
        </div>
      )}
    </header>
  );
};
