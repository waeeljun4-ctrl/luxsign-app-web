import { router } from '@inertiajs/react';

/** ▲▼ buttons that move one item of `items` up/down and POST the new id order to `url`. */
export default function MoveButtons({ items, index, url }) {
    function move(delta) {
        const ids = items.map(i => i.id);
        const target = index + delta;
        [ids[index], ids[target]] = [ids[target], ids[index]];
        router.post(url, { ids }, { preserveScroll: true, preserveState: true });
    }

    const btn = 'w-7 h-7 rounded-lg border border-cream-3 bg-white text-ink text-[11px] flex items-center justify-center hover:bg-gold-pale hover:border-gold hover:text-gold transition-colors disabled:opacity-25 disabled:pointer-events-none';
    return (
        <div className="flex gap-1">
            <button type="button" title="لفوق" disabled={index === 0} onClick={() => move(-1)} className={btn}>▲</button>
            <button type="button" title="لتحت" disabled={index === items.length - 1} onClick={() => move(1)} className={btn}>▼</button>
        </div>
    );
}
