import { useEffect, useRef, useState } from 'react';
import { router } from '@inertiajs/react';

/**
 * Drag-to-reorder for a grid of items marked with data-drag-index. Uses
 * pointer events (not HTML5 drag-and-drop) so it also works on phones, and
 * POSTs the new id order to `url` when the drag ends.
 */
export default function useDragOrder(items, url) {
    const [order, setOrder] = useState(items);
    const [dragIndex, setDragIndex] = useState(null);
    const orderRef = useRef(order);
    orderRef.current = order;

    useEffect(() => { setOrder(items); }, [items]);

    useEffect(() => {
        if (dragIndex === null) return;
        let current = dragIndex;
        let next = [...orderRef.current];
        let moved = false;

        function onMove(e) {
            const over = document.elementFromPoint(e.clientX, e.clientY)?.closest('[data-drag-index]');
            if (!over) return;
            const to = Number(over.dataset.dragIndex);
            if (to === current) return;
            next = [...next];
            next.splice(to, 0, next.splice(current, 1)[0]);
            current = to;
            moved = true;
            setOrder(next);
            setDragIndex(to);
        }

        function onUp() {
            window.removeEventListener('pointermove', onMove);
            window.removeEventListener('pointerup', onUp);
            setDragIndex(null);
            if (moved) router.post(url, { ids: next.map(p => p.id) }, { preserveScroll: true, preserveState: true });
        }

        window.addEventListener('pointermove', onMove);
        window.addEventListener('pointerup', onUp);
        return () => {
            window.removeEventListener('pointermove', onMove);
            window.removeEventListener('pointerup', onUp);
        };
    }, [dragIndex === null]);

    // Spread onto each tile: starts a drag unless the press was on a button inside it.
    const dragProps = (i) => ({
        'data-drag-index': i,
        style: { touchAction: 'none' },
        onPointerDown: (e) => { if (e.target.closest('button')) return; e.preventDefault(); setDragIndex(i); },
    });

    return { order, dragIndex, dragProps };
}
