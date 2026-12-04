import { useEffect } from 'react';
import { Link } from '@inertiajs/react';

/** Full-screen photo/video viewer with prev/next, Esc and arrow keys. Items: { image?, video?, title?, description?, product_id? }. */
export default function Lightbox({ items, index, onClose, onMove }) {
    const item = items[index];

    useEffect(() => {
        const onKey = (e) => {
            if (e.key === 'Escape') onClose();
            if (e.key === 'ArrowLeft') onMove(1);
            if (e.key === 'ArrowRight') onMove(-1);
        };
        window.addEventListener('keydown', onKey);
        document.body.style.overflow = 'hidden';
        return () => { window.removeEventListener('keydown', onKey); document.body.style.overflow = ''; };
    }, [onClose, onMove]);

    const arrow = 'absolute top-1/2 -translate-y-1/2 w-11 h-11 rounded-full bg-white/10 hover:bg-white/25 text-white text-2xl flex items-center justify-center';
    return (
        <div className="fixed inset-0 z-50 bg-black/90 flex flex-col items-center justify-center p-4 font-cairo" onClick={onClose}>
            <button onClick={onClose} aria-label="close" className="absolute top-4 left-4 w-10 h-10 rounded-full bg-white/10 hover:bg-white/25 text-white text-xl">✕</button>
            {items.length > 1 && (
                <>
                    <button onClick={e => { e.stopPropagation(); onMove(-1); }} aria-label="prev" className={`${arrow} right-3`}>›</button>
                    <button onClick={e => { e.stopPropagation(); onMove(1); }} aria-label="next" className={`${arrow} left-3`}>‹</button>
                </>
            )}
            <div onClick={e => e.stopPropagation()} className="flex flex-col items-center max-w-4xl w-full">
                {item.video
                    ? <video src={`/storage/${item.video}`} controls autoPlay playsInline className="max-h-[75vh] max-w-full rounded-xl" />
                    : <img src={`/storage/${item.image}`} alt={item.title || ''} className="max-h-[75vh] max-w-full object-contain rounded-xl" />}
                {(item.title || item.product_id) && (
                    <div className="mt-4 flex flex-wrap items-center justify-center gap-3 text-center">
                        {item.title && <p className="text-white font-bold">{item.title}</p>}
                        {item.product_id && (
                            <Link href={`/product/${item.product_id}`} className="bg-white text-ink text-sm font-bold px-4 py-2 rounded-xl hover:bg-cream">
                                شوف المنتج ←
                            </Link>
                        )}
                    </div>
                )}
                {item.description && <p className="text-white/60 text-sm mt-2 text-center max-w-xl">{item.description}</p>}
                <p className="text-white/30 text-xs mt-3">{index + 1} / {items.length}</p>
            </div>
        </div>
    );
}
