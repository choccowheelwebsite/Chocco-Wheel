import React from 'react';

interface NewsBannerProps {
  news: {
    tag: string;
    title: string;
    description: string;
    price: number;
    features: string[];
    image: string;
  };
  onOrderNewsItem: () => void;
  onScrollToCatalog: () => void;
}

export const NewsBanner: React.FC<NewsBannerProps> = ({
  news,
  onOrderNewsItem,
  onScrollToCatalog,
}) => {
  return (
    <section className="max-w-[1320px] mx-auto px-4 sm:px-6 lg:px-12 -mt-4 mb-16 relative z-10" id="latest-news">
      <div className="relative rounded-2xl lg:rounded-3xl overflow-hidden shadow-2xl border border-[#8d4d3f]/30 bg-[#3c1828]">
        {/* Background visual */}
        <div className="absolute inset-0 z-0">
          <img
            className="w-full h-full object-cover object-center opacity-40 mix-blend-luminosity scale-105 transform hover:scale-110 transition-transform duration-1000"
            alt={news.title}
            src={news.image}
          />
          <div className="absolute inset-0 bg-gradient-to-r from-[#220412] via-[#3c1828]/90 to-[#8d4d3f]/80"></div>
        </div>

        {/* Content */}
        <div className="relative z-10 p-6 sm:p-10 lg:p-14 flex flex-col lg:flex-row items-start lg:items-center justify-between gap-8 animate-slide-up">
          <div className="space-y-4 max-w-2xl">
            {/* Tag */}
            <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-[#ffdad3]/20 border border-[#ffdad3]/30 text-[#ffdad3] text-xs font-semibold tracking-wider uppercase backdrop-blur-sm animate-float-gentle">
              <span className="material-symbols-outlined text-[16px] text-amber-300">campaign</span>
              <span>{news.tag}</span>
            </div>

            {/* Headline */}
            <h2 className="text-2xl sm:text-3xl lg:text-4xl font-serif font-bold text-white tracking-tight leading-tight">
              {news.title}
            </h2>

            {/* Story */}
            <p className="text-sm sm:text-base text-[#e4e2de]/90 leading-relaxed font-normal">
              {news.description}
            </p>

            {/* Feature Points */}
            <div className="flex flex-wrap items-center gap-4 sm:gap-6 pt-2 text-xs sm:text-sm text-[#eae8e4]">
              {news.features.map((feat, index) => (
                <span key={index} className="flex items-center gap-1.5 hover:text-[#ffdad3] transition-colors">
                  <span className="material-symbols-outlined text-[#ffdad3] text-[18px]">verified</span>
                  {feat}
                </span>
              ))}
            </div>
          </div>

          {/* Action & Price Card */}
          <div className="w-full lg:w-auto shrink-0 flex flex-col sm:flex-row lg:flex-col items-start sm:items-center lg:items-end justify-between gap-5 bg-white/10 backdrop-blur-md p-6 rounded-2xl border border-white/20 hover:border-white/40 transition-colors">
            <div className="space-y-1">
              <div className="text-xs uppercase tracking-widest text-[#ffdad3] font-semibold">
                Special Hearth Price
              </div>
              <div className="text-3xl lg:text-4xl font-serif font-bold text-white flex items-baseline gap-1">
                <span>₹{news.price.toFixed(2)}</span>
                <span className="text-sm text-[#dbdad6] font-normal">/ wheel</span>
              </div>
            </div>

            <div className="flex items-center gap-3 w-full sm:w-auto">
              <button
                onClick={onOrderNewsItem}
                className="flex-1 sm:flex-initial inline-flex items-center justify-center gap-2 px-6 sm:px-8 py-3.5 sm:py-4 rounded-full bg-[#8d4d3f] text-white hover:bg-[#ffac9a] hover:text-[#7a3e30] transition-all duration-200 text-sm sm:text-base font-semibold shadow-xl hover:scale-105 active:scale-95 cursor-pointer animate-pulse-glow"
              >
                <span>Order Now</span>
                <span className="material-symbols-outlined text-[18px]">bolt</span>
              </button>

              <button
                onClick={onScrollToCatalog}
                className="p-3.5 rounded-full border border-white/30 text-white hover:bg-white/10 transition-colors cursor-pointer"
                title="View All Bakehouse Items"
              >
                <span className="material-symbols-outlined text-[18px]">south</span>
              </button>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};
