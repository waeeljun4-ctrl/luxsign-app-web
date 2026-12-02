import { useEffect, useRef, useState } from 'react';

/** True once the ref'd element first scrolls into view (one-time, then
 * stays true) — the bare hook behind <Reveal>, exposed separately so a
 * parent can stagger its own children off a single shared observer instead
 * of giving each child its own (e.g. a product grid revealing card-by-card). */
export function useInView(threshold = 0.12) {
    const ref = useRef(null);
    const [visible, setVisible] = useState(false);

    useEffect(() => {
        const el = ref.current;
        if (!el) return;
        const observer = new IntersectionObserver(([entry]) => {
            if (entry.isIntersecting) {
                setVisible(true);
                observer.disconnect();
            }
        }, { threshold, rootMargin: '0px 0px -10% 0px' });
        observer.observe(el);
        return () => observer.disconnect();
    }, []);

    return [ref, visible];
}

/** Fades + rises a section into place the first time it scrolls into view —
 * one IntersectionObserver per section (not per card/product), so this
 * stays cheap even on a page with a long product grid. */
export default function Reveal({ children, className = '', delay = 0, as: As = 'div' }) {
    const [ref, visible] = useInView();

    return (
        <As ref={ref}
            style={{ transitionDelay: visible ? `${delay}ms` : '0ms' }}
            className={`transition-all duration-700 ease-out motion-reduce:transition-none motion-reduce:opacity-100 motion-reduce:translate-y-0 ${visible ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-6'} ${className}`}>
            {children}
        </As>
    );
}
