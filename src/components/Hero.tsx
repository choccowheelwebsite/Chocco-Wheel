import React from 'react';

interface HeroProps {
  heroImage: string;
  onExploreProducts: () => void;
  onFilterCustomCakes: () => void;
  onBuyFeatured: () => void;
}

export const Hero: React.FC<HeroProps> = ({
  heroImage,
  onExploreProducts,
  onFilterCustomCakes,
  onBuyFeatured,
}) => {
  return (
    <section className="relative pt-8 pb-16 lg:pt-16 lg:pb-24 overflow-hidden" id="home">
      <div className="max-w-[1320px] mx-auto px-4 sm:px-6 lg:px-12 relative z-10">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-8 items-center">
          {/* Narrative Column */}
          <div className="lg:col-span-7 flex flex-col items-start space-y-6 animate-slide-up">
            {/* Pill Badge */}
            <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-[#8d4d3f]/10 border border-[#8d4d3f]/25 text-[#8d4d3f] text-xs sm:text-sm font-semibold hover:bg-[#8d4d3f]/20 transition-all duration-300">
              <span className="material-symbols-outlined text-[18px]">verified</span>
              <span>Chocco Wheel Bake House · Mannarkkad · Kalladikode · Mundur</span>
            </div>

            {/* Display Headline */}
            <h1 className="text-3xl sm:text-5xl lg:text-[54px] font-serif font-bold text-[#220412] tracking-tight leading-[1.14]">
              Freshly Baked Every Day with Passion &amp; Perfection.
            </h1>

            {/* Subheading */}
            <p className="text-base sm:text-lg text-[#504447] max-w-xl leading-relaxed">
              Delicious range of signature cakes, customized celebration cakes, oven-fresh pastries, mouthwatering hot savouries, burgers, and handcrafted beverages across Mannarkkad, Kalladikode, and Mundur.
            </p>

            {/* Actions */}
            <div className="flex flex-wrap items-center gap-4 pt-2 w-full sm:w-auto">
              <button
                onClick={onExploreProducts}
                className="inline-flex items-center justify-center px-7 sm:px-8 py-3.5 sm:py-4 rounded-full bg-[#3c1828] text-[#fbf9f5] hover:bg-[#8d4d3f] text-sm sm:text-base font-semibold shadow-lg shadow-[#3c1828]/20 transition-all duration-200 hover:scale-[1.03] active:scale-95 cursor-pointer"
              >
                Explore Menu
              </button>
              <button
                onClick={onFilterCustomCakes}
                className="inline-flex items-center justify-center px-7 sm:px-8 py-3.5 sm:py-4 rounded-full border-[1.5px] border-[#3c1828] text-[#3c1828] hover:bg-[#3c1828]/5 text-sm sm:text-base font-semibold transition-all duration-200 hover:scale-[1.03] active:scale-95 cursor-pointer"
              >
                Book Custom Cake
              </button>
            </div>

            {/* Metrics */}
            <div className="grid grid-cols-3 gap-4 pt-6 border-t border-[#d3c2c7]/40 w-full">
              <div className="hover:scale-105 transition-transform duration-200">
                <div className="text-xl sm:text-2xl font-serif text-[#8d4d3f] font-bold">100%</div>
                <div className="text-xs sm:text-sm text-[#504447]">Fresh Ingredients</div>
              </div>
              <div className="hover:scale-105 transition-transform duration-200">
                <div className="text-xl sm:text-2xl font-serif text-[#8d4d3f] font-bold">Custom</div>
                <div className="text-xs sm:text-sm text-[#504447]">Cakes to Order</div>
              </div>
              <div className="hover:scale-105 transition-transform duration-200">
                <div className="text-xl sm:text-2xl font-serif text-[#8d4d3f] font-bold">11 AM - 11 PM</div>
                <div className="text-xs sm:text-sm text-[#504447]">Open Daily</div>
              </div>
            </div>
          </div>

          {/* Hero Visual Feature */}
          <div className="lg:col-span-5 relative">
            <div className="relative mx-auto max-w-[480px] lg:max-w-none animate-float-gentle">
              {/* Glow backdrop */}
              <div className="absolute inset-0 bg-gradient-to-tr from-[#8d4d3f]/30 via-[#3c1828]/20 to-transparent rounded-3xl blur-2xl transform -rotate-3 scale-95"></div>

              {/* Card */}
              <div className="glass-card rounded-2xl overflow-hidden p-3 relative z-10 shadow-xl hover:shadow-2xl transition-all duration-500">
                <div className="relative h-[340px] sm:h-[420px] rounded-xl overflow-hidden group">
                  <img
                    className="w-full h-full object-cover transform group-hover:scale-105 transition-transform duration-700"
                    alt="Chocco Wheel Bake House signature creations"
                    src={heroImage}
                  />
                  <div className="absolute top-4 left-4 bg-[#3c1828]/90 backdrop-blur-md text-[#fbf9f5] text-xs font-semibold px-3.5 py-1.5 rounded-full flex items-center gap-1.5 shadow">
                    <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse"></span>
                    <span>Freshly Baked Today</span>
                  </div>

                  <div className="absolute bottom-4 inset-x-4 p-4 rounded-xl bg-white/95 backdrop-blur-md border border-white/60 shadow-lg flex items-center justify-between gap-3">
                    <div>
                      <div className="text-sm sm:text-base font-bold text-[#220412]">
                        Chocco Wheel Signature Shawarma Roll
                      </div>
                      <div className="text-xs text-[#8d4d3f] font-medium">
                        Layers of Rich Chicken &amp; Sauce and other
                      </div>
                    </div>
                    <button
                      onClick={onBuyFeatured}
                      className="px-4 py-2 rounded-full bg-[#8d4d3f] text-white text-xs font-bold shadow hover:bg-[#3c1828] transition-colors shrink-0 cursor-pointer"
                    >
                      Buy ₹90
                    </button>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Highlights Ticker */}
      <div className="mt-14 bg-[#efeeea] py-3.5 border-y border-[#d3c2c7]/40">
        <div className="max-w-[1320px] mx-auto px-4 sm:px-6 lg:px-12 flex flex-wrap items-center justify-between gap-4 text-xs sm:text-sm font-medium text-[#504447]">
          <div className="flex items-center gap-2">
            <span className="material-symbols-outlined text-[#8d4d3f] text-[18px]">verified</span>
            <span>100% Fresh Quality Ingredients</span>
          </div>
          <div className="flex items-center gap-2">
            <span className="material-symbols-outlined text-[#8d4d3f] text-[18px]">cake</span>
            <span>Custom Birthday, Wedding &amp; Event Cakes</span>
          </div>
          <div className="flex items-center gap-2">
            <span className="material-symbols-outlined text-[#8d4d3f] text-[18px]">schedule</span>
            <span>Open 11:00 AM - 11:00 PM Daily</span>
          </div>
          <div className="flex items-center gap-2">
            <span className="material-symbols-outlined text-[#8d4d3f] text-[18px]">location_on</span>
            <span>Mannarkkad · Kalladikode · Mundur</span>
          </div>
        </div>
      </div>
    </section>
  );
};
