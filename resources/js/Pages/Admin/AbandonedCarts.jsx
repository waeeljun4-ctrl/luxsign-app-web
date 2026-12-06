import { useState } from 'react';
import { Head, router } from '@inertiajs/react';
import AdminLayout from '../../Layouts/AdminLayout';
import { useConfirm } from '../../Components/useConfirm';
import { WA_LINK, WA_LINK_ALT, waPhones } from '../../config';

// A cart touched in the last 30 minutes may still be in progress.
const STILL_BROWSING_MS = 30 * 60 * 1000;

function timeAgo(date) {
    const mins = Math.round((Date.now() - new Date(date).getTime()) / 60000);
    if (mins < 1) return 'هلق';
    if (mins < 60) return `قبل ${mins} دقيقة`;
    const hours = Math.round(mins / 60);
    if (hours < 24) return `قبل ${hours} ساعة`;
    const days = Math.round(hours / 24);
    return days === 1 ? 'مبارح' : `قبل ${days} أيام`;
}

function reminderMsg(cart) {
    const lines = cart.items.map(i => `• ${i.name}${i.qty > 1 ? ` (${i.qty})` : ''}`).join('\n');
    const hello = cart.name ? `مرحبا ${cart.name} 👋` : 'مرحبا 👋';
    return `${hello}\nمعك LuxSign 141، شفنا إنك كنت مهتم بـ:\n${lines}\n\nحابب نساعدك تكمّل الطلب أو نجاوب على أي سؤال؟ 🙏`;
}

export default function AbandonedCarts({ carts }) {
    const { confirmAction, dialog } = useConfirm();
    const [filter, setFilter] = useState('phone');

    const withPhone = carts.filter(c => c.phone);
    const shown = filter === 'phone' ? withPhone : carts;

    function markContacted(cart) {
        if (cart.status === 'contacted') return;
        router.post(route('admin.abandonedCarts.contacted', cart.id), {}, { preserveScroll: true, preserveState: true });
    }

    function remove(cart) {
        confirmAction('حذف هاي السلة من القائمة؟', (cb) =>
            router.delete(route('admin.abandonedCarts.destroy', cart.id), { preserveScroll: true, ...cb }));
    }

    return (
        <>
            <Head title="سلات ما كمّلت — الإدارة" />
            {dialog}
            <AdminLayout title="🧺 سلات ما كمّلت">
                <p className="text-sm text-muted mb-4 leading-relaxed">
                    زباين ضافوا منتجات للسلة وما بعتوا الطلب. إذا كتبوا رقمهم بتقدر تذكّرهم على الواتساب.
                    السلة بتختفي من هون لحالها لما الزبون يكمّل الطلب.
                </p>

                <div className="flex gap-2 mb-4">
                    {[
                        { key: 'phone', label: `فيها رقم (${withPhone.length})` },
                        { key: 'all',   label: `الكل (${carts.length})` },
                    ].map(tab => (
                        <button key={tab.key} onClick={() => setFilter(tab.key)} aria-pressed={filter === tab.key}
                            className={`px-4 py-2 rounded-lg text-sm font-bold border-2 transition-colors
                                ${filter === tab.key ? 'border-ink bg-ink text-white' : 'border-cream-3 bg-white text-ink hover:border-gold'}`}>
                            {tab.label}
                        </button>
                    ))}
                </div>

                {!shown.length ? (
                    <div className="bg-white rounded-2xl p-10 text-center text-muted">
                        <div className="text-4xl mb-2">🧺</div>
                        <p className="text-sm">{filter === 'phone' ? 'ما في سلات فيها رقم لهلق.' : 'ما في سلات لهلق.'}</p>
                    </div>
                ) : (
                    <div className="grid gap-3 md:grid-cols-2">
                        {shown.map(cart => {
                            const browsing = Date.now() - new Date(cart.updated_at).getTime() < STILL_BROWSING_MS;
                            const msg = reminderMsg(cart);
                            const alt = cart.phone && waPhones(cart.phone)[1];
                            const customCount = cart.items.filter(i => i.is_custom || i.price == null).length;
                            return (
                                <div key={cart.id} className="bg-white rounded-2xl p-4 shadow-sm border border-cream-3">
                                    <div className="flex items-start justify-between gap-2 mb-2">
                                        <div>
                                            <p className="font-bold text-ink">{cart.name || 'زائر بدون اسم'}</p>
                                            <p className="text-xs text-muted">
                                                {timeAgo(cart.updated_at)}
                                                {browsing && <span className="text-amber-600 font-bold"> · لسا ممكن يكون بيتصفح</span>}
                                            </p>
                                        </div>
                                        <div className="flex items-center gap-2 shrink-0">
                                            {cart.status === 'contacted' && (
                                                <span className="text-[11px] font-bold bg-green-50 text-green-700 rounded-full px-2 py-0.5">✓ تواصلت</span>
                                            )}
                                            <button onClick={() => remove(cart)} aria-label="حذف"
                                                className="text-gray-300 hover:text-red-500 text-sm transition-colors px-1">✕</button>
                                        </div>
                                    </div>

                                    <ul className="space-y-1 mb-3">
                                        {cart.items.map((item, i) => (
                                            <li key={i} className="bg-cream rounded-lg px-3 py-1.5 text-sm">
                                                <div className="flex justify-between gap-2">
                                                    <span className="font-bold text-ink truncate">
                                                        {item.product_id
                                                            ? <a href={`/product/${item.product_id}`} target="_blank" rel="noreferrer" className="hover:underline">{item.name}</a>
                                                            : item.name}
                                                        {item.qty > 1 && <span className="text-muted font-normal"> × {item.qty}</span>}
                                                    </span>
                                                    <span className="text-xs text-gold font-bold shrink-0">
                                                        {item.is_custom || item.price == null ? 'تفصيل' : `${item.price * item.qty}₪`}
                                                    </span>
                                                </div>
                                                {item.specs?.length > 0 && (
                                                    <p className="text-[11px] text-muted mt-0.5">{item.specs.map(s => `${s.label}: ${s.value}`).join(' · ')}</p>
                                                )}
                                            </li>
                                        ))}
                                    </ul>

                                    <div className="flex items-center justify-between text-sm mb-3">
                                        <span className="text-muted">المجموع</span>
                                        <span className="font-black text-ink">
                                            {cart.total}₪{customCount > 0 && <span className="text-xs text-muted font-normal"> + {customCount} تفصيل</span>}
                                        </span>
                                    </div>

                                    {cart.phone ? (
                                        <div className="flex flex-col gap-1">
                                            <a href={WA_LINK(msg, cart.phone)} target="_blank" rel="noreferrer" onClick={() => markContacted(cart)}
                                                className="w-full text-center bg-green-600 hover:bg-green-700 text-white font-bold text-sm rounded-xl py-2.5 transition-colors">
                                                💬 ذكّره على الواتساب · {cart.phone}
                                            </a>
                                            {alt && (
                                                <a href={WA_LINK_ALT(msg, cart.phone)} target="_blank" rel="noreferrer" onClick={() => markContacted(cart)}
                                                    className="text-center text-[11px] text-muted hover:text-green-600 hover:underline">
                                                    ما فتح؟ جرّب ‎+{alt.slice(0, 3)}
                                                </a>
                                            )}
                                        </div>
                                    ) : (
                                        <p className="text-xs text-muted text-center bg-cream rounded-xl py-2">ما كتب رقمه</p>
                                    )}
                                </div>
                            );
                        })}
                    </div>
                )}
            </AdminLayout>
        </>
    );
}
