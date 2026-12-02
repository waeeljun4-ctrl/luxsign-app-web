const ITEMS = [
    '✏️ تصميم مجاني لفكرتك',
    '🔧 تنفيذ احترافي بخامات عالية الجودة',
    '🚚 توصيل لجميع مناطق فلسطين',
    '💬 استشارة فورية عبر واتساب',
    '⭐ ضمان على كل قطعة',
];

/** Continuous scrolling ticker — duplicated once so the -50% loop is
 * seamless, wrapped in dir="ltr" so the translateX math stays predictable
 * regardless of the page's own RTL direction (same trick HeroSlider uses). */
export default function TrustTicker() {
    const row = [...ITEMS, ...ITEMS];
    return (
        <div className="bg-ink border-y border-white/10 py-2.5 overflow-hidden">
            <div dir="ltr" className="flex w-max animate-marquee">
                {row.map((item, i) => (
                    <span key={i} className="shrink-0 px-6 text-xs font-bold text-gold/90 whitespace-nowrap">
                        {item}
                    </span>
                ))}
            </div>
        </div>
    );
}
