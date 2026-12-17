import React, { useEffect, useRef, useState } from 'react';

export interface ProductItem {
  id: number;
  category: string;
  name: string;
  desc: string;
  price: number;
  rating: number;
  reviews: number;
  tag: string;
  image: string;
}

interface ProductCatalogProps {
  products: ProductItem[];
  categories: string[];
  activeCategory: string;
  onSelectCategory: (category: string) => void;
  searchTerm: string;
  onClearSearch: () => void;
  onAddToCart: (product: ProductItem) => void;
  onBuyNow: (product: ProductItem) => void;
}

type CatalogBreakpoint = 'mobile' | 'tablet' | 'laptop';

interface CatalogPageConfig {
  batchSize: number;
  triggerIndex: number;
}

// Progressive lazy-loading rules per screen width (grid columns stay as-is):
// - laptop (>=1024px, 3-col): 9 initially; trigger once the row with items 4-6 is reached.
// - tablet (>=640px,  2-col): 8 initially; trigger once the row with items 5-6 is reached.
// - mobile (<640px,   1-col): 10 initially; trigger once item 8 is reached.
const CATALOG_PAGE_CONFIG: Record<CatalogBreakpoint, CatalogPageConfig> = {
  laptop: { batchSize: 9, triggerIndex: 3 },
  tablet: { batchSize: 8, triggerIndex: 4 },
  mobile: { batchSize: 10, triggerIndex: 7 },
};

const getCatalogBreakpoint = (width: number): CatalogBreakpoint => {
  if (width >= 1024) return 'laptop';
  if (width >= 640) return 'tablet';
  return 'mobile';
};

export const ProductCatalog: React.FC<ProductCatalogProps> = ({
  products,
  categories,
  activeCategory,
  onSelectCategory,
  searchTerm,
  onClearSearch,
  onAddToCart,
  onBuyNow,
}) => {
  // Filter items based on activeCategory and searchTerm
  const filteredProducts = products.filter((item) => {
    const matchesCategory =
      activeCategory === 'All Items' || item.category === activeCategory;
    const matchesSearch =
      searchTerm.trim() === '' ||
      item.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      item.desc.toLowerCase().includes(searchTerm.toLowerCase()) ||
      item.category.toLowerCase().includes(searchTerm.toLowerCase());

    return matchesCategory && matchesSearch;
  });

  // --- Progressive lazy-loading (pagination) ---
  const [breakpoint, setBreakpoint] = useState<CatalogBreakpoint>(() =>
    typeof window === 'undefined' ? 'laptop' : getCatalogBreakpoint(window.innerWidth)
  );
  const { batchSize, triggerIndex } = CATALOG_PAGE_CONFIG[breakpoint];

  const [visibleCount, setVisibleCount] = useState<number>(batchSize);
  const [hasScrolled, setHasScrolled] = useState(false);
  const triggerRef = useRef<HTMLDivElement | null>(null);
  const batchSizeRef = useRef(batchSize);
  batchSizeRef.current = batchSize;

  // Keep the pagination size in sync when the screen crosses a breakpoint.
  useEffect(() => {
    const handleResize = () => setBreakpoint(getCatalogBreakpoint(window.innerWidth));
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  // Never unload already-visible items when the breakpoint changes.
  useEffect(() => {
    setVisibleCount((prev) => Math.max(prev, batchSize));
  }, [batchSize]);

  // Reset pagination when the active category or search query changes.
  useEffect(() => {
    setVisibleCount(batchSizeRef.current);
  }, [activeCategory, searchTerm]);

  // Only start auto-loading after the user actually scrolls, so the first
  // paint always shows exactly the initial batch.
  useEffect(() => {
    const handleScroll = () => setHasScrolled(true);
    window.addEventListener('scroll', handleScroll, { passive: true, once: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  // Load the next batch once the batch's trigger row scrolls into view.
  useEffect(() => {
    if (!hasScrolled) return;
    if (visibleCount >= filteredProducts.length) return;

    const node = triggerRef.current;
    if (!node) return;

    if (typeof IntersectionObserver === 'undefined') {
      setVisibleCount(filteredProducts.length);
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          observer.disconnect();
          setVisibleCount((prev) => Math.min(prev + batchSize, filteredProducts.length));
        }
      },
      { root: null, rootMargin: '0px', threshold: 0 }
    );

    observer.observe(node);
    return () => observer.disconnect();
  }, [hasScrolled, visibleCount, batchSize, filteredProducts.length]);

  const visibleProducts = filteredProducts.slice(0, visibleCount);
  // The trigger is the 4th/5th/8th card of the most recently loaded batch.
  const triggerPosition = visibleCount - batchSize + triggerIndex;

  return (
    <section className="py-10 lg:py-16 relative" id="products-section">
      <div className="max-w-[1320px] mx-auto px-4 sm:px-6 lg:px-12">
        {/* Section Header */}
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-8">
          <div>
            <div className="inline-flex items-center gap-1.5 text-xs sm:text-sm text-[#8d4d3f] uppercase tracking-widest font-bold">
              <span className="material-symbols-outlined text-[16px]">menu_book</span>
              <span>Bakehouse Products</span>
            </div>
            <h2 className="text-2xl sm:text-4xl font-serif font-bold text-[#220412] tracking-tight mt-1">
              Handcrafted Bakehouse Selections
            </h2>
          </div>

          {/* Indicator Counter Badge */}
          <div className="flex items-center gap-3">
            <span className="px-4 py-2 rounded-full bg-[#eae8e4] text-[#220412] text-xs sm:text-sm font-semibold shadow-inner border border-[#d3c2c7]/30">
              Showing {filteredProducts.length} selections
            </span>

            {searchTerm && (
              <div className="inline-flex px-3 py-1.5 rounded-full bg-[#8d4d3f] text-white text-xs items-center gap-1.5">
                <span>Search: "{searchTerm}"</span>
                <button
                  onClick={onClearSearch}
                  className="hover:opacity-75 cursor-pointer"
                  title="Clear search"
                >
                  <span className="material-symbols-outlined text-[14px]">close</span>
                </button>
              </div>
            )}
          </div>
        </div>

        {/* Filter Pills */}
        <div className="flex items-center gap-2 overflow-x-auto pb-4 mb-8 custom-scrollbar scroll-smooth">
          {categories.map((cat) => {
            const isActive = activeCategory === cat;
            return (
              <button
                key={cat}
                onClick={() => onSelectCategory(cat)}
                className={`shrink-0 px-5 sm:px-6 py-2.5 rounded-full text-xs sm:text-sm font-semibold transition-all duration-200 cursor-pointer flex items-center gap-1.5 ${
                  isActive
                    ? 'bg-[#3c1828] text-[#fbf9f5] shadow-md scale-102'
                    : 'bg-[#efeeea] hover:bg-[#eae8e4] text-[#504447]'
                }`}
              >
                {cat === 'Meet CCO' && (
                  <span className="material-symbols-outlined text-[16px] text-amber-400">
                    award_star
                  </span>
                )}
                <span>{cat}</span>
              </button>
            );
          })}
        </div>

        {/* Products Grid */}
        {filteredProducts.length > 0 ? (
          <div key={activeCategory} className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6 sm:gap-8">
            {visibleProducts.map((p, index) => (
              <div
                key={p.id}
                ref={index === triggerPosition ? triggerRef : undefined}
                style={{ animationDelay: `${Math.min(index * 0.05, 0.4)}s` }}
                className="glass-card rounded-2xl overflow-hidden flex flex-col group border border-[#d3c2c7]/40 bg-white/70 animate-slide-up hover:border-[#8d4d3f]/40"
              >
                {/* Image */}
                <div className="relative h-56 sm:h-60 overflow-hidden bg-[#efeeea]">
                  <img
                    src={p.image}
                    alt={p.name}
                    loading="lazy"
                    className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-700 ease-out"
                  />
                  <div className="absolute top-3 left-3 bg-[#3c1828]/90 backdrop-blur-md text-[#fbf9f5] text-xs font-semibold px-3 py-1 rounded-full shadow-md group-hover:bg-[#8d4d3f] transition-colors">
                    {p.tag}
                  </div>
                  <div className="absolute top-3 right-3 bg-white/90 backdrop-blur-md text-[#8d4d3f] text-xs font-bold px-2.5 py-1 rounded-full shadow flex items-center gap-1 group-hover:shadow-md transition-shadow">
                    <span
                      className="material-symbols-outlined text-[14px] text-amber-500"
                      style={{ fontVariationSettings: "'FILL' 1" }}
                    >
                      star
                    </span>
                    <span>{p.rating}</span>
                  </div>
                </div>

                {/* Content */}
                <div className="p-5 sm:p-6 flex-1 flex flex-col justify-between space-y-4">
                  <div>
                    <span className="text-xs text-[#8d4d3f] uppercase tracking-wider font-bold">
                      {p.category}
                    </span>
                    <h3 className="text-base sm:text-lg font-serif font-bold text-[#220412] mt-1 line-clamp-1 group-hover:text-[#8d4d3f] transition-colors">
                      {p.name}
                    </h3>
                    <p className="text-xs sm:text-sm text-[#504447] mt-1.5 line-clamp-2 leading-relaxed">
                      {p.desc}
                    </p>
                  </div>

                  {/* Price & Actions */}
                  <div className="pt-4 border-t border-[#d3c2c7]/30 flex items-center justify-between gap-3">
                    <div className="text-xl sm:text-2xl font-serif font-bold text-[#220412] group-hover:text-[#8d4d3f] transition-colors">
                      ₹{p.price.toFixed(2)}
                    </div>

                    <div className="flex items-center gap-2">
                      <button
                        onClick={() => onAddToCart(p)}
                        className="p-2.5 rounded-full bg-[#efeeea] hover:bg-[#8d4d3f] text-[#220412] hover:text-white transition-all duration-200 active:scale-90 hover:scale-110 shadow-2xs hover:shadow-md cursor-pointer"
                        title="Add to Basket"
                      >
                        <span className="material-symbols-outlined text-[20px]">
                          add_shopping_cart
                        </span>
                      </button>
                      <button
                        onClick={() => onBuyNow(p)}
                        className="px-4 py-2 rounded-full bg-[#3c1828] text-[#fbf9f5] hover:bg-[#8d4d3f] text-xs sm:text-sm font-semibold transition-all duration-200 hover:scale-105 active:scale-95 shadow-sm hover:shadow-md cursor-pointer"
                      >
                        Buy Now
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        ) : (
          /* Empty Results Message */
          <div className="text-center py-16 glass-card rounded-2xl my-8 px-4">
            <span className="material-symbols-outlined text-[48px] text-[#827377]">
              search_off
            </span>
            <h3 className="text-xl sm:text-2xl font-serif font-bold text-[#220412] mt-3">
              No Bakehouse Items Matched
            </h3>
            <p className="text-sm text-[#504447] max-w-md mx-auto mt-1">
              Try adjusting your search terms or switch categories to discover our daily wild fermented breads, cakes, and pastries.
            </p>
            <button
              onClick={() => {
                onClearSearch();
                onSelectCategory('All Items');
              }}
              className="mt-6 px-6 py-2.5 rounded-full bg-[#3c1828] text-[#fbf9f5] text-sm font-semibold hover:bg-[#8d4d3f] transition-colors cursor-pointer"
            >
              Reset Filters
            </button>
          </div>
        )}
      </div>
    </section>
  );
};
