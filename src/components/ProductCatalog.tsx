import React, { useEffect, useMemo, useRef, useState } from 'react';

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
  onSearchChange: (term: string) => void;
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

const normalize = (value: string) => value.toLowerCase().trim();

const tokenize = (value: string) =>
  normalize(value)
    .split(/[^a-z0-9]+/)
    .filter(Boolean);

// Typo tolerance grows slightly with query length but stays conservative.
const fuzzyThreshold = (queryLength: number): number => {
  if (queryLength <= 3) return 0;
  if (queryLength <= 6) return 2;
  return 3;
};

const levenshtein = (a: string, b: string): number => {
  if (a === b) return 0;
  if (!a.length) return b.length;
  if (!b.length) return a.length;
  // Trim common prefix/suffix for small perf win on short strings.
  let start = 0;
  let endA = a.length;
  let endB = b.length;
  while (start < endA && start < endB && a[start] === b[start]) start++;
  while (endA > start && endB > start && a[endA - 1] === b[endB - 1]) {
    endA--;
    endB--;
  }
  const aa = a.slice(start, endA);
  const bb = b.slice(start, endB);
  if (!aa.length) return bb.length;
  if (!bb.length) return aa.length;

  const prev = Array.from({ length: bb.length + 1 }, (_, i) => i);
  const curr = new Array<number>(bb.length + 1).fill(0);
  for (let i = 1; i <= aa.length; i++) {
    curr[0] = i;
    for (let j = 1; j <= bb.length; j++) {
      const cost = aa[i - 1] === bb[j - 1] ? 0 : 1;
      curr[j] = Math.min(prev[j] + 1, curr[j - 1] + 1, prev[j - 1] + cost);
    }
    for (let j = 0; j <= bb.length; j++) prev[j] = curr[j];
  }
  return prev[bb.length];
};

// Fuzzy score: lower is better. Infinity means no match.
const fuzzyScore = (query: string, candidate: string): number => {
  const q = normalize(query);
  const c = normalize(candidate);
  if (!q) return 0;
  if (c === q) return 0;
  if (c.startsWith(q)) return 0.1;

  const words = tokenize(candidate);
  if (words.some((w) => w.startsWith(q))) return 0.2;
  if (c.includes(q)) return 0.35;

  // Typo tolerance: compare query against each word and the full name.
  let best = Infinity;
  for (const word of words) {
    const slice = word.slice(0, Math.max(q.length, 1));
    const d = levenshtein(q, slice);
    const dFull = levenshtein(q, word);
    best = Math.min(best, d, dFull);
  }
  // Also compare against a compact version of the full candidate.
  const compact = words.join(' ');
  best = Math.min(best, levenshtein(q, compact.slice(0, Math.max(q.length, 1))));
  return best;
};

const matchesGridQuery = (product: ProductItem, query: string): boolean => {
  const q = normalize(query);
  if (!q) return true;

  const name = normalize(product.name);
  const desc = normalize(product.desc);
  const category = normalize(product.category);
  const nameWords = tokenize(product.name);

  // Exact/prefix grid filtering: prefer name prefix/word-prefix, with a
  // practical contains fallback on the name so partial stems like "ber"
  // still surface "Choco Berry" while typos like "berg" do not.
  const namePrefixMatch = name.startsWith(q) || nameWords.some((w) => w.startsWith(q));
  const nameContains = name.includes(q);
  const descOrCategoryPrefix =
    desc.startsWith(q) ||
    category.startsWith(q) ||
    tokenize(desc).some((w) => w.startsWith(q)) ||
    tokenize(category).some((w) => w.startsWith(q));

  return namePrefixMatch || nameContains || descOrCategoryPrefix;
};

export const ProductCatalog: React.FC<ProductCatalogProps> = ({
  products,
  categories,
  activeCategory,
  onSelectCategory,
  searchTerm,
  onSearchChange,
  onClearSearch,
  onAddToCart,
  onBuyNow,
}) => {
  // Local input state so we can debounce the committed searchTerm.
  const [inputValue, setInputValue] = useState(searchTerm);
  const [isDropdownOpen, setIsDropdownOpen] = useState(false);
  const [activeSuggestionIndex, setActiveSuggestionIndex] = useState(-1);
  const debounceRef = useRef<number | null>(null);
  const blurTimeoutRef = useRef<number | null>(null);
  const inputRef = useRef<HTMLInputElement | null>(null);

  // Keep local input in sync when the parent clears/changes searchTerm
  // (e.g. navbar clear button, reset filters, external updates).
  useEffect(() => {
    setInputValue(searchTerm);
  }, [searchTerm]);

  useEffect(() => {
    return () => {
      if (debounceRef.current !== null) window.clearTimeout(debounceRef.current);
      if (blurTimeoutRef.current !== null) window.clearTimeout(blurTimeoutRef.current);
    };
  }, []);

  const commitSearch = (value: string) => {
    if (debounceRef.current !== null) {
      window.clearTimeout(debounceRef.current);
      debounceRef.current = null;
    }
    onSearchChange(value);
  };

  const handleInputChange = (value: string) => {
    setInputValue(value);
    setIsDropdownOpen(true);
    setActiveSuggestionIndex(-1);
    if (debounceRef.current !== null) window.clearTimeout(debounceRef.current);
    debounceRef.current = window.setTimeout(() => {
      onSearchChange(value);
      debounceRef.current = null;
    }, 200);
  };

  const handleClear = () => {
    setInputValue('');
    setIsDropdownOpen(false);
    setActiveSuggestionIndex(-1);
    if (debounceRef.current !== null) {
      window.clearTimeout(debounceRef.current);
      debounceRef.current = null;
    }
    onClearSearch();
    inputRef.current?.focus();
  };

  const handleSelectSuggestion = (name: string) => {
    setInputValue(name);
    setIsDropdownOpen(false);
    setActiveSuggestionIndex(-1);
    commitSearch(name);
  };

  const suggestions = useMemo(() => {
    const q = normalize(inputValue);
    if (!q) return [];

    const scored = products
      .map((p) => {
        const score = fuzzyScore(q, p.name);
        // Also consider category/desc for relevance, but name drives suggestions.
        const descScore = fuzzyScore(q, p.desc);
        const best = Math.min(score, descScore + 0.5);
        return { name: p.name, score: best, image: p.image, category: p.category, price: p.price };
      })
      .filter((s) => s.score <= fuzzyThreshold(q.length));

    // Prefer candidates whose words start with the query (or the query's
    // closest word stem) so "berg" surfaces Burger items before loose typos.
    const qStem = q.slice(0, Math.max(1, q.length - 1));
    scored.sort((a, b) => {
      const aPrefix = tokenize(a.name).some((w) => w.startsWith(q) || w.startsWith(qStem)) ? 0 : 1;
      const bPrefix = tokenize(b.name).some((w) => w.startsWith(q) || w.startsWith(qStem)) ? 0 : 1;
      return aPrefix - bPrefix || a.score - b.score || a.name.localeCompare(b.name);
    });

    // Deduplicate by name (some products share names across sizes).
    const seen = new Set<string>();
    const unique: typeof scored = [];
    for (const s of scored) {
      const key = s.name.toLowerCase();
      if (seen.has(key)) continue;
      seen.add(key);
      unique.push(s);
      if (unique.length >= 6) break;
    }
    return unique;
  }, [inputValue, products]);

  const showDropdown = isDropdownOpen && normalize(inputValue).length > 0;

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Escape') {
      setIsDropdownOpen(false);
      setActiveSuggestionIndex(-1);
      return;
    }
    if (!showDropdown || suggestions.length === 0) return;

    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setActiveSuggestionIndex((prev) => (prev + 1) % suggestions.length);
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setActiveSuggestionIndex((prev) => (prev <= 0 ? suggestions.length - 1 : prev - 1));
    } else if (e.key === 'Enter' && activeSuggestionIndex >= 0) {
      e.preventDefault();
      handleSelectSuggestion(suggestions[activeSuggestionIndex].name);
    }
  };

  // Filter items based on activeCategory and the committed searchTerm.
  const filteredProducts = products.filter((item) => {
    const matchesCategory =
      activeCategory === 'All Items' || item.category === activeCategory;
    const matchesSearch = matchesGridQuery(item, searchTerm);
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

  const showNoSuggestionState =
    showDropdown && suggestions.length === 0 && inputValue.trim().length > 0;

  return (
    <section className="py-10 lg:py-16 relative" id="products-section">
      <div className="max-w-[1320px] mx-auto px-4 sm:px-6 lg:px-12">
        {/* Section Header */}
        <div className="mb-6">
          <div className="inline-flex items-center gap-1.5 text-xs sm:text-sm text-[#8d4d3f] uppercase tracking-widest font-bold">
            <span className="material-symbols-outlined text-[16px]">menu_book</span>
            <span>Bakehouse Products</span>
          </div>
          <h2 className="text-2xl sm:text-4xl font-serif font-bold text-[#220412] tracking-tight mt-1">
            Handcrafted Bakehouse Selections
          </h2>

          {/* Smart search bar (between heading and count bar) */}
          <div className="mt-5 max-w-2xl relative">
            <label htmlFor="catalog-search" className="sr-only">
              Search bakehouse selections
            </label>
            <div className="relative">
              <span className="material-symbols-outlined absolute left-4 top-1/2 -translate-y-1/2 text-[#827377] text-[20px] pointer-events-none">
                search
              </span>
              <input
                ref={inputRef}
                id="catalog-search"
                type="text"
                value={inputValue}
                onChange={(e) => handleInputChange(e.target.value)}
                onFocus={() => setIsDropdownOpen(true)}
                onBlur={() => {
                  // Delay close so suggestion clicks register before blur.
                  blurTimeoutRef.current = window.setTimeout(() => {
                    setIsDropdownOpen(false);
                    setActiveSuggestionIndex(-1);
                  }, 120);
                }}
                onKeyDown={handleKeyDown}
                placeholder="Search cakes, pastries, burgers, beverages..."
                autoComplete="off"
                className="w-full bg-white/95 border border-[#d3c2c7]/70 rounded-full pl-11 pr-11 py-3 text-sm sm:text-base text-[#1b1c1a] placeholder:text-[#827377] focus:outline-none focus:border-[#8d4d3f] focus:ring-2 focus:ring-[#8d4d3f]/20 transition-all shadow-sm"
                aria-expanded={showDropdown && suggestions.length > 0}
                aria-controls="catalog-search-suggestions"
                aria-autocomplete="list"
                role="combobox"
              />
              {inputValue && (
                <button
                  type="button"
                  onMouseDown={(e) => e.preventDefault()}
                  onClick={handleClear}
                  className="absolute right-3 top-1/2 -translate-y-1/2 p-1 rounded-full text-[#827377] hover:text-[#220412] hover:bg-[#efeeea] transition-colors cursor-pointer"
                  aria-label="Clear search"
                  title="Clear search"
                >
                  <span className="material-symbols-outlined text-[18px]">close</span>
                </button>
              )}
            </div>

            {/* Smart dropdown suggestions */}
            {showDropdown && (suggestions.length > 0 || showNoSuggestionState) && (
              <div
                id="catalog-search-suggestions"
                role="listbox"
                className="absolute z-30 mt-2 w-full bg-white/98 backdrop-blur-md border border-[#d3c2c7]/60 rounded-2xl shadow-xl overflow-hidden"
              >
                {suggestions.length > 0 ? (
                  <ul className="py-1.5 max-h-80 overflow-y-auto custom-scrollbar">
                    {suggestions.map((s, idx) => {
                      const isActive = idx === activeSuggestionIndex;
                      return (
                        <li key={`${s.name}-${idx}`} role="option" aria-selected={isActive}>
                          <button
                            type="button"
                            onMouseDown={(e) => {
                              // Prevent input blur before selection is applied.
                              e.preventDefault();
                            }}
                            onClick={() => handleSelectSuggestion(s.name)}
                            onMouseEnter={() => setActiveSuggestionIndex(idx)}
                            className={`w-full flex items-center gap-3 px-4 py-2.5 text-left transition-colors cursor-pointer ${
                              isActive ? 'bg-[#f5ece8] text-[#220412]' : 'hover:bg-[#faf7f5] text-[#1b1c1a]'
                            }`}
                          >
                            <span className="material-symbols-outlined text-[18px] text-[#8d4d3f] shrink-0">
                              bakery_dining
                            </span>
                            <span className="flex-1 min-w-0">
                              <span className="block text-sm font-medium truncate">{s.name}</span>
                              <span className="block text-[11px] text-[#827377] truncate">{s.category}</span>
                            </span>
                            <span className="text-xs font-semibold text-[#8d4d3f] shrink-0">
                              ₹{s.price.toFixed(2)}
                            </span>
                          </button>
                        </li>
                      );
                    })}
                  </ul>
                ) : (
                  <div className="px-4 py-3.5 text-sm text-[#504447] flex items-center gap-2">
                    <span className="material-symbols-outlined text-[18px] text-[#827377]">search_off</span>
                    <span>
                      No suggestions for "<span className="font-medium text-[#220412]">{inputValue.trim()}</span>"
                    </span>
                  </div>
                )}
                {suggestions.length > 0 && (
                  <div className="px-4 py-2 border-t border-[#efe9e6] bg-[#fcfaf8] text-[11px] text-[#827377] flex items-center justify-between gap-2">
                    <span>Tip: pick a suggestion or keep typing to filter</span>
                    <span className="hidden sm:inline">Esc to dismiss</span>
                  </div>
                )}
              </div>
            )}
          </div>

          {searchTerm && (
            <div className="mt-4 flex flex-wrap items-center gap-3">
              <div className="inline-flex px-3 py-1.5 rounded-full bg-[#8d4d3f] text-white text-xs items-center gap-1.5 max-w-full">
                <span className="truncate">Search: "{searchTerm}"</span>
                <button
                  onClick={handleClear}
                  className="hover:opacity-75 cursor-pointer shrink-0"
                  title="Clear search"
                  aria-label="Clear search filter"
                >
                  <span className="material-symbols-outlined text-[14px]">close</span>
                </button>
              </div>
            </div>
          )}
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
              {searchTerm.trim()
                ? `No items found for "${searchTerm.trim()}". Try a different spelling or browse a category.`
                : 'Try adjusting your search terms or switch categories to discover our daily wild fermented breads, cakes, and pastries.'}
            </p>
            <button
              onClick={() => {
                handleClear();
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
