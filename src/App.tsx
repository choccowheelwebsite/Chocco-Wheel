import { useEffect, useRef, useState } from 'react';
import contentData from './data/content.json';
import { Navbar } from './components/Navbar';
import { Hero } from './components/Hero';
import { NewsBanner } from './components/NewsBanner';
import { ProductCatalog, ProductItem } from './components/ProductCatalog';
import { FindUsModal, Branch } from './components/FindUsModal';
import { CartDrawer } from './components/CartDrawer';
import { CheckoutModal, CheckoutItem } from './components/CheckoutModal';
import { Footer } from './components/Footer';
import { WhatsAppWidget } from './components/WhatsAppWidget';

export default function App() {
  const { brand, branches, categories, products } = contentData;

  // Search and Category filter state
  const [searchTerm, setSearchTerm] = useState('');
  const [activeCategory, setActiveCategory] = useState('All Items');

  // Modals and Drawer state
  const [isFindUsOpen, setIsFindUsOpen] = useState(false);
  const [isCartOpen, setIsCartOpen] = useState(false);
  const [isCheckoutOpen, setIsCheckoutOpen] = useState(false);

  // Cart state
  const [cartItems, setCartItems] = useState<CheckoutItem[]>([
    {
      id: 1,
      name: 'Belgian Dark Chocolate Ganache Cake',
      price: 600.0,
      qty: 1,
    },
  ]);

  // Specific item checkout (for Buy Now button) or Cart checkout
  const [checkoutTargetItems, setCheckoutTargetItems] = useState<CheckoutItem[]>([]);
  const [checkoutPresetTotal, setCheckoutPresetTotal] = useState<number>(600.0);

  // BUG FIX: track where the active checkout came from, so the basket is emptied
  // only for cart orders (a "Buy Now" order must leave the basket untouched).
  const [checkoutSource, setCheckoutSource] = useState<'cart' | 'single'>('single');

  // Toast feedback
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const toastTimerRef = useRef<number | null>(null);

  const showToast = (msg: string) => {
    // BUG FIX: clear any pending dismissal so rapid successive toasts
    // don't cancel each other out (previously an older timer would hide a newer toast).
    if (toastTimerRef.current !== null) {
      window.clearTimeout(toastTimerRef.current);
    }
    setToastMessage(msg);
    toastTimerRef.current = window.setTimeout(() => {
      setToastMessage(null);
      toastTimerRef.current = null;
    }, 3500);
  };

  // BUG FIX: ensure no orphaned timer fires state updates after unmount.
  useEffect(() => {
    return () => {
      if (toastTimerRef.current !== null) {
        window.clearTimeout(toastTimerRef.current);
      }
    };
  }, []);

  // Add to Cart handler
  const handleAddToCart = (product: ProductItem) => {
    setCartItems((prev) => {
      const existing = prev.find((item) => item.id === product.id);
      if (existing) {
        return prev.map((item) =>
          item.id === product.id ? { ...item, qty: item.qty + 1 } : item
        );
      }
      return [
        ...prev,
        {
          id: product.id,
          name: product.name,
          price: product.price,
          qty: 1,
        },
      ];
    });
    showToast(`Added '${product.name}' to your basket!`);
  };

  // Update Cart Quantity
  const handleUpdateQty = (id: number, delta: number) => {
    setCartItems((prev) =>
      prev
        .map((item) => {
          if (item.id === id) {
            const newQty = item.qty + delta;
            return newQty > 0 ? { ...item, qty: newQty } : null;
          }
          return item;
        })
        .filter(Boolean) as CheckoutItem[]
    );
  };

  // Remove from Cart
  const handleRemoveFromCart = (id: number) => {
    setCartItems((prev) => prev.filter((item) => item.id !== id));
    showToast('Item removed from basket.');
  };

  // Direct "Buy Now" handler on a single product
  const handleBuyNow = (product: ProductItem) => {
    setCheckoutTargetItems([
      {
        id: product.id,
        name: product.name,
        price: product.price,
        qty: 1,
      },
    ]);
    setCheckoutPresetTotal(product.price);
    setCheckoutSource('single');
    setIsCheckoutOpen(true);
  };

  const handleOrderNewsBanner = () => {
    setCheckoutTargetItems([
      {
        id: 999,
        name: 'High Protein Power Bowl',
        price: brand.newsBanner.price,
        qty: 1,
      },
    ]);
    setCheckoutPresetTotal(brand.newsBanner.price);
    setCheckoutSource('single');
    setIsCheckoutOpen(true);
  };

  // Checkout from Cart Drawer
  const handleProceedCartCheckout = () => {
    setCheckoutTargetItems(cartItems);
    const sum = cartItems.reduce((acc, it) => acc + it.price * it.qty, 0);
    setCheckoutPresetTotal(sum || 600.0);
    setCheckoutSource('cart');
    setIsCheckoutOpen(true);
  };

  const scrollToCatalog = () => {
    const el = document.getElementById('products-section');
    if (el) el.scrollIntoView({ behavior: 'smooth' });
  };

  // Book Custom Cake: open WhatsApp chat for the main number with a preset format.
  const handleBookCustomCake = () => {
    let savedPhone = '';
    try {
      savedPhone = window.localStorage.getItem('choccoWheelCustomerPhone') || '';
    } catch {
      // Storage may be unavailable; fall back to a blank contact number.
    }

    const message = [
      'Booking Custom Cake',
      'Weight: 1Kg / 1/2 Kg / etc.',
      'Layer:',
      'Any Writing:',
      'Extra Requirements:',
      'Address:',
      `Contact Number:${savedPhone ? ` ${savedPhone}` : ''}`,
      'When Cake is Needed:',
      '',
      'Thank you for choosing Chocco Wheel Bake House! Please confirm my custom cake booking and share the price and availability.',
    ].join('\n');

    window.open(
      `https://wa.me/919961563339?text=${encodeURIComponent(message)}`,
      '_blank',
      'noopener,noreferrer'
    );
  };

  return (
    <div className="relative min-h-screen bg-[#fbf9f5] text-[#1b1c1a] selection:bg-[#ffdad3] selection:text-[#220412]">
      {/* Ambient Glowing Color Orbs */}
      <div className="fixed inset-0 overflow-hidden pointer-events-none -z-10">
        <div className="orb w-[500px] h-[500px] bg-[#3c1828]/18 top-[-10%] left-[-8%]"></div>
        <div className="orb w-[650px] h-[650px] bg-[#8d4d3f]/18 top-[25%] right-[-12%]"></div>
        <div className="orb w-[550px] h-[550px] bg-[#d97736]/12 top-[60%] left-[-10%]"></div>
        <div className="orb w-[600px] h-[600px] bg-[#3c1828]/12 bottom-[-10%] right-[-5%]"></div>
      </div>

      {/* Top Navbar */}
      <Navbar
        cartCount={cartItems.reduce((sum, it) => sum + it.qty, 0)}
        onOpenCart={() => setIsCartOpen(true)}
        onOpenFindUs={() => setIsFindUsOpen(true)}
        searchTerm={searchTerm}
        onSearchChange={setSearchTerm}
      />

      <main>
        {/* Hero Section */}
        <Hero
          heroImage={brand.heroImage}
          onExploreProducts={scrollToCatalog}
          onBookCustomCake={handleBookCustomCake}
          onBuyFeatured={() => {
            setCheckoutTargetItems([
              {
                id: 501,
                name: brand.featuredProduct.title,
                price: brand.featuredProduct.price,
                qty: 1,
              },
            ]);
            setCheckoutPresetTotal(brand.featuredProduct.price);
            setCheckoutSource('single');
            setIsCheckoutOpen(true);
          }}
        />

        {/* Latest News Banner */}
        <NewsBanner
          news={brand.newsBanner}
          onOrderNewsItem={handleOrderNewsBanner}
          onScrollToCatalog={scrollToCatalog}
        />

        {/* Products Catalog (Honoring Grain, Water, and Time section is removed per instructions) */}
        <ProductCatalog
          products={products as ProductItem[]}
          categories={categories}
          activeCategory={activeCategory}
          onSelectCategory={setActiveCategory}
          searchTerm={searchTerm}
          onClearSearch={() => setSearchTerm('')}
          onAddToCart={handleAddToCart}
          onBuyNow={handleBuyNow}
        />
      </main>

      {/* Footer */}
      <Footer
        onOpenFindUs={() => setIsFindUsOpen(true)}
        onFilterCategory={(cat) => {
          setActiveCategory(cat);
          scrollToCatalog();
        }}
      />

      {/* Interactive Find Us Modal (Mannarkkad, Kalladikode, Mundur) */}
      <FindUsModal
        isOpen={isFindUsOpen}
        onClose={() => setIsFindUsOpen(false)}
        branches={branches as Branch[]}
      />

      {/* Shopping Basket Drawer */}
      <CartDrawer
        isOpen={isCartOpen}
        onClose={() => setIsCartOpen(false)}
        items={cartItems}
        onUpdateQty={handleUpdateQty}
        onRemoveItem={handleRemoveFromCart}
        onProceedToCheckout={handleProceedCartCheckout}
      />

      {/* The Buy / Checkout Details Modal (strictly following image.png) */}
      <CheckoutModal
        isOpen={isCheckoutOpen}
        onClose={() => setIsCheckoutOpen(false)}
        items={checkoutTargetItems}
        defaultTotal={checkoutPresetTotal}
        onSuccess={({ name, branch, total }) => {
          showToast(`Order created for ${name} at ${branch} branch (₹${total.toFixed(2)})!`);
          // BUG FIX: empty the basket only when the order was placed from the cart
          // drawer, so the badge/items don't linger and invite a duplicate order.
          if (checkoutSource === 'cart') {
            setCartItems([]);
          }
        }}
      />

      {/* Floating WhatsApp Branch Chat Widget */}
      <WhatsAppWidget branches={branches} />

      {/* Floating Toast Notification */}
      {toastMessage && (
        <div className="fixed bottom-24 right-6 z-50 glass-card bg-white/95 text-[#220412] border border-[#8d4d3f]/30 px-5 py-3.5 rounded-full shadow-2xl flex items-center gap-3 animate-slide-up shadow-[#3c1828]/15">
          <span className="w-2.5 h-2.5 rounded-full bg-[#8d4d3f] animate-ping"></span>
          <span className="text-xs sm:text-sm font-semibold">{toastMessage}</span>
          <button
            onClick={() => setToastMessage(null)}
            className="text-[#827377] hover:text-[#220412] cursor-pointer"
          >
            <span className="material-symbols-outlined text-[16px]">close</span>
          </button>
        </div>
      )}
    </div>
  );
}
