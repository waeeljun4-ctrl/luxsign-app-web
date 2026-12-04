import { useState, useRef, useEffect } from 'react';
import { router } from '@inertiajs/react';
import { useLocale } from './LocaleContext';
import { localField } from '../i18n';

export default function ProductCard({ product }) {
    const { locale, t } = useLocale();
    const videoRef = useRef(null);
    const cardRef = useRef(null);
    const [hovering, setHovering] = useState(false);
    const [focused, setFocused] = useState(false);
    const galleryImages = [product.image, ...(product.images || [])].filter(Boolean);
    const [activeIndex, setActiveIndex] = useState(0);

    const name = localField(product, 'name', locale);
    const description = localField(product, 'description', locale);
    const categoryName = localField(product.category, 'name', locale);

    function getStartingPrice() {
        const price = (() => {
            if (product.pricing_type === 'sqm') {
                const min = (product.preset_sizes?.[0] || 60) / 100;
                return Math.max(150, Math.round(min * min * product.price));
            }
            if (product.pricing_type === 'fixed_per_size' && product.size_prices?.length) {
                return Math.min(...product.size_prices);
            }
            if (product.pricing_type === 'plate_qty' && product.preset_sizes?.length) {
                return Math.min(...product.preset_sizes);
            }
            return product.price;
        })();

        return product.show_min_price && product.min_price != null
            ? Math.max(price, product.min_price)
            : price;
    }

    // "Starts from" only where the price really depends on the customer's choice.
    const priceVaries = ['sqm', 'pair_width', 'single_width'].includes(product.pricing_type)
        || (product.pricing_type === 'fixed_per_size' && (product.size_prices?.length ?? 0) > 1)
        || (product.pricing_type === 'plate_qty' && (product.preset_sizes?.length ?? 0) > 1);

    const discount = product.compare_price && product.compare_price > product.price
        ? Math.round((1 - product.price / product.compare_price) * 100)
        : null;
    const soldOut = product.track_stock && product.stock_quantity <= 0;
    const lowStock = product.track_stock && !soldOut && product.stock_quantity <= 10;

    // Touch screens: first tap on the photo "selects" the card (photos keep
    // cycling); tapping the photo again, or the name/price, opens it.
    function handleClick(e) {
        const touch = window.matchMedia('(hover: none)').matches;
        if (touch && galleryImages.length > 1 && focused !== 'touch' && e.target.closest('[data-card-photo]')) {
            setFocused('touch');
            window.dispatchEvent(new CustomEvent('product-card-select', { detail: product.id }));
            return;
        }
        router.visit(`/product/${product.id}`);
    }

    // Only one selected card at a time, and it stops once scrolled off screen.
    useEffect(() => {
        if (focused !== 'touch') return;
        const onSelect = (e) => { if (e.detail !== product.id) setFocused(false); };
        window.addEventListener('product-card-select', onSelect);
        const observer = new IntersectionObserver(([entry]) => { if (!entry.isIntersecting) setFocused(false); });
        if (cardRef.current) observer.observe(cardRef.current);
        return () => { window.removeEventListener('product-card-select', onSelect); observer.disconnect(); };
    }, [focused, product.id]);

    function handleMouseEnter() {
        // Touch devices fire an emulated mouseenter on tap; ignore it there.
        if (window.matchMedia('(hover: hover)').matches) setFocused('mouse');
        if (!product.video) return;
        setHovering(true);
        videoRef.current?.play().catch(() => {});
    }

    function handleMouseLeave() {
        setFocused(false);
        if (!product.video) return;
        setHovering(false);
        if (videoRef.current) {
            videoRef.current.pause();
            videoRef.current.currentTime = 0;
        }
    }

    // Touch devices never fire mouseenter/mouseleave — instead, autoplay the
    // preview video once the card scrolls into view, so a finger swiping
    // past it on mobile gets the same preview a mouse hover gives on desktop.
    useEffect(() => {
        if (!product.video) return;
        if (typeof window === 'undefined' || !window.matchMedia('(hover: none)').matches) return;
        const el = cardRef.current;
        if (!el) return;
        const observer = new IntersectionObserver(([entry]) => {
            setHovering(entry.isIntersecting);
            if (entry.isIntersecting) {
                videoRef.current?.play().catch(() => {});
            } else if (videoRef.current) {
                videoRef.current.pause();
                videoRef.current.currentTime = 0;
            }
        }, { threshold: 0.6 });
        observer.observe(el);
        return () => observer.disconnect();
    }, [product.video]);

    // Photos stay still; they cycle only while a mouse hovers the card or
    // while it's selected by a tap on touch screens. Ending resets to the main photo.
    useEffect(() => {
        if (!focused) { setActiveIndex(0); return; }
        if (galleryImages.length < 2) return;
        let intervalId;
        const advance = () => setActiveIndex(i => (i + 1) % galleryImages.length);
        const isTouch = focused === 'touch';
        // Per-card offset (mouse) so two cards in the same row never flip in sync;
        // a tap-selected card starts right away so the tap feels answered.
        const timeoutId = setTimeout(() => {
            advance();
            intervalId = setInterval(advance, isTouch ? 1100 : 1400);
        }, isTouch ? 250 : 450 + (product.id % 4) * 250);
        return () => { clearTimeout(timeoutId); clearInterval(intervalId); };
    }, [focused, galleryImages.length, product.id]);

    return (
        <div ref={cardRef} onClick={handleClick}
            onMouseEnter={handleMouseEnter}
            onMouseLeave={handleMouseLeave}
            className={`${focused === 'touch' ? 'ring-2 ring-gold ring-offset-2 ring-offset-cream dark:ring-offset-ink ' : ''}bg-white dark:bg-ink-2 rounded-2xl overflow-hidden border-[1.5px] border-cream-3 dark:border-white/10 hover:border-gold-light hover:shadow-xl hover:-translate-y-1 transition-all duration-300 cursor-pointer`}>

            {/* Image / Video */}
            <div data-card-photo className="relative overflow-hidden aspect-square bg-gradient-to-br from-cream-2 to-cream-3 dark:from-ink dark:to-ink-2">
                {galleryImages.length > 0
                    ? <img src={`/storage/${galleryImages[activeIndex]}`} alt={name} loading="lazy" decoding="async" className={`w-full h-full object-cover ${soldOut ? 'opacity-50' : ''}`} />
                    : <div className="w-full h-full flex items-center justify-center text-4xl">{product.icon || '📦'}</div>
                }
                {soldOut && (
                    <div className="absolute inset-0 bg-ink/50 flex items-center justify-center z-10">
                        <span className="bg-white text-ink text-xs font-black px-3 py-1.5 rounded-full">{t('soldOutLabel')}</span>
                    </div>
                )}
                {discount && !soldOut && (
                    <span className="absolute top-2.5 left-2.5 bg-red-500 text-white text-xs font-black px-2 py-0.5 rounded-full z-10">-{discount}%</span>
                )}
                {product.video && (
                    <video
                        ref={videoRef}
                        src={`/storage/${product.video}`}
                        muted
                        loop
                        playsInline
                        preload="none"
                        className={`absolute inset-0 w-full h-full object-cover transition-opacity duration-500 pointer-events-none ${hovering ? 'opacity-100' : 'opacity-0'}`}
                    />
                )}
                {product.badge && (
                    <span className="absolute top-2.5 right-2.5 bg-gold text-white text-xs font-bold px-2 py-0.5 rounded-full z-10">
                        {localField(product, 'badge', locale)}
                    </span>
                )}
                {product.video && (
                    <span className="absolute bottom-2 left-2 bg-black/50 text-white text-xs px-1.5 py-0.5 rounded-md z-10 pointer-events-none">▶</span>
                )}
            </div>
            {galleryImages.length > 1 && (
                <div className="flex gap-1.5 px-2.5 pt-2 overflow-x-auto">
                    {galleryImages.map((img, i) => (
                        <button key={i} onClick={e => { e.stopPropagation(); setActiveIndex(i); }}
                            className={`shrink-0 w-8 h-8 rounded-lg overflow-hidden border-2 transition-colors ${activeIndex === i ? 'border-gold' : 'border-cream-3 dark:border-white/10 opacity-60 hover:opacity-100'}`}>
                            <img src={`/storage/${img}`} loading="lazy" decoding="async" className="w-full h-full object-cover" alt="" />
                        </button>
                    ))}
                </div>
            )}

            {/* Body */}
            <div className="p-3">
                <p className="text-xs font-bold tracking-widest uppercase text-gold mb-1">{categoryName}</p>
                <p className="text-sm font-extrabold text-ink dark:text-cream mb-1 leading-tight">{name}</p>
                <p className="text-xs text-muted leading-relaxed mb-3">{description}</p>
                {!product.is_custom && (
                    <div>
                        {priceVaries && <p className="text-xs text-muted">{t('startingFrom')}</p>}
                        <div className="flex items-center gap-1.5">
                            {discount && <span className="text-xs text-muted line-through">{product.compare_price}₪</span>}
                            <p className="text-base font-black text-ink dark:text-cream">{getStartingPrice()}₪</p>
                        </div>
                        {lowStock && <p className="text-[11px] font-bold text-orange-500 mt-0.5">{t('lowStockLabel')(product.stock_quantity)}</p>}
                    </div>
                )}
                {product.is_custom && product.show_min_price && product.min_price > 0 && (
                    <div>
                        <p className="text-xs text-muted">{t('startingFrom')}</p>
                        <p className="text-base font-black text-ink dark:text-cream">{Number(product.min_price)}₪</p>
                    </div>
                )}
            </div>
        </div>
    );
}
