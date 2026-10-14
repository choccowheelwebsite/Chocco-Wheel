import React from 'react';

interface FooterProps {
  onOpenFindUs: () => void;
  onFilterCategory: (cat: string) => void;
}

export const Footer: React.FC<FooterProps> = ({ onOpenFindUs, onFilterCategory }) => {
  return (
    <footer className="w-full bg-[#efeeea] border-t border-[#d3c2c7]/50 mt-12" id="footer-section">
      <div className="max-w-[1320px] mx-auto px-4 sm:px-6 lg:px-12 py-12 lg:py-16">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-12 gap-8 lg:gap-10 pb-12 border-b border-[#d3c2c7]/40">
          {/* Brand Narrative */}
          <div className="lg:col-span-5 space-y-4">
            <div className="text-2xl font-serif font-bold text-[#220412]">
              Chocco Wheel Bake House
            </div>
            <p className="text-xs sm:text-sm text-[#504447] max-w-sm leading-relaxed">
              Delighting Palakkad with exquisite celebration cakes, customized designs for every occasion, oven-fresh pastries, mouthwatering savouries, and handcrafted beverages made fresh daily.
            </p>
            <div className="flex items-center gap-3 pt-2">
              <a
                href="https://instagram.com"
                target="_blank"
                rel="noreferrer"
                className="w-9 h-9 rounded-full bg-[#fbf9f5] flex items-center justify-center text-[#220412] hover:bg-[#8d4d3f] hover:text-white transition-colors border border-[#d3c2c7]/50 shadow-2xs"
                title="Instagram"
              >
                <span className="material-symbols-outlined text-[18px]">photo_camera</span>
              </a>
              <a
                href="mailto:info@choccowheel.in"
                className="w-9 h-9 rounded-full bg-[#fbf9f5] flex items-center justify-center text-[#220412] hover:bg-[#8d4d3f] hover:text-white transition-colors border border-[#d3c2c7]/50 shadow-2xs"
                title="Email Us"
              >
                <span className="material-symbols-outlined text-[18px]">mail</span>
              </a>
              <button
                onClick={onOpenFindUs}
                className="w-9 h-9 rounded-full bg-[#fbf9f5] flex items-center justify-center text-[#220412] hover:bg-[#8d4d3f] hover:text-white transition-colors border border-[#d3c2c7]/50 shadow-2xs cursor-pointer"
                title="Find Us"
              >
                <span className="material-symbols-outlined text-[18px]">storefront</span>
              </button>
            </div>
          </div>

          {/* Bakehouse Hours & Branches */}
          <div className="lg:col-span-4 space-y-3">
            <h4 className="text-base font-bold text-[#220412]">Our Branches &amp; Hours</h4>
            <ul className="text-xs sm:text-sm text-[#504447] space-y-2">
              <li className="flex justify-between border-b border-[#d3c2c7]/20 pb-1.5">
                <span className="font-semibold text-[#8d4d3f]">Mannarkkad (Main):</span>
                <span>11:00 AM - 11:00 PM</span>
              </li>
              <li className="flex justify-between border-b border-[#d3c2c7]/20 pb-1.5">
                <span className="font-semibold text-[#8d4d3f]">Kalladikode:</span>
                <span>11:00 AM - 11:00 PM</span>
              </li>
              <li className="flex justify-between pb-1.5">
                <span className="font-semibold text-[#8d4d3f]">Mundur:</span>
                <span>11:00 AM - 11:00 PM</span>
              </li>
            </ul>
            <div className="text-[11px] text-[#827377] pt-1">
              Open 7 days a week from 11:00 AM to 11:00 PM across all branches.
            </div>
          </div>

          {/* Explore Links */}
          <div className="lg:col-span-3 space-y-3">
            <h4 className="text-base font-bold text-[#220412]">Explore Catalog</h4>
            <ul className="text-xs sm:text-sm space-y-2 text-[#504447]">
              <li>
                <button
                  onClick={onOpenFindUs}
                  className="hover:text-[#8d4d3f] transition-colors text-left cursor-pointer"
                >
                  Find Us
                </button>
              </li>
              <li>
                <button
                  onClick={() => onFilterCategory('Cake')}
                  className="hover:text-[#8d4d3f] transition-colors text-left cursor-pointer"
                >
                  Celebration Cakes
                </button>
              </li>
              <li>
                <button
                  onClick={() => onFilterCategory('Customized cakes')}
                  className="hover:text-[#8d4d3f] transition-colors text-left cursor-pointer"
                >
                  Customized Cakes
                </button>
              </li>
              <li>
                <button
                  onClick={() => onFilterCategory('Pastries')}
                  className="hover:text-[#8d4d3f] transition-colors text-left cursor-pointer"
                >
                  French Pastries &amp; Croissants
                </button>
              </li>
              <li>
                <button
                  onClick={() => onFilterCategory('Hot foods')}
                  className="hover:text-[#8d4d3f] transition-colors text-left cursor-pointer"
                >
                  Hot Foods, Burgers &amp; Shawarma
                </button>
              </li>
              <li>
                <button
                  onClick={() => onFilterCategory('Beverages')}
                  className="hover:text-[#8d4d3f] transition-colors text-left cursor-pointer"
                >
                  Specialty Coffees, Chais &amp; Coolers
                </button>
              </li>
            </ul>
          </div>
        </div>

        {/* Copyright */}
        <div className="pt-6 flex flex-col sm:flex-row items-center justify-between text-xs text-[#504447] gap-3">
          <div>© 2026 Chocco Wheel Bake House. All rights reserved.</div>
          <div className="flex items-center gap-4 sm:gap-6">
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2 h-2 rounded-full bg-emerald-500"></span>
              Freshly Baked Daily
            </span>
            <span>Mannarkkad · Kalladikode · Mundur</span>
          </div>
        </div>
      </div>
    </footer>
  );
};
