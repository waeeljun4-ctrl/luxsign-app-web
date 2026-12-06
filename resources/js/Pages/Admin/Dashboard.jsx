import { useState } from 'react';
import { Head, Link } from '@inertiajs/react';
import AdminLayout from '../../Layouts/AdminLayout';
import { StatusBadge } from '../../Components/UI';

function StatCard({ label, value, color, bg, icon, href }) {
    return (
        <Link href={href} className={`${bg} rounded-2xl p-5 flex flex-col gap-2 transition-transform hover:-translate-y-0.5 cursor-pointer`}>
            <div className="flex items-center justify-between">
                <span className="text-2xl">{icon}</span>
            </div>
            <p className={`text-3xl font-black ${color}`}>{value}</p>
            <p className="text-xs text-muted font-bold tracking-widest uppercase">{label}</p>
        </Link>
    );
}

const SOURCE_LABELS = {
    direct: '🔗 مباشر / رابط',
    facebook: '📘 فيسبوك',
    instagram: '📸 إنستغرام',
    google: '🔎 جوجل',
    tiktok: '🎵 تيك توك',
    whatsapp: '💬 واتساب',
};

const PAGE_LABELS = {
    '/': '🏠 الصفحة الرئيسية',
    '/portfolio': '🖼️ معرض الأعمال',
    '/testimonials': '⭐ آراء الزبائن',
};

function pageLabel(v) {
    if (v.product) return `📦 ${v.product}`;
    if (v.path.startsWith('/product/')) return '📦 منتج محذوف';
    return PAGE_LABELS[v.path] || v.path;
}

function RecentVisits({ visits }) {
    return (
        <div className="bg-white rounded-2xl border border-cream-3 p-4 mb-4">
            <div className="flex items-center justify-between mb-3">
                <p className="text-xs font-bold text-muted">🕒 آخر الصفحات الي انفتحت اليوم</p>
                {visits.length > 0 && <span className="text-[11px] text-muted">الأحدث فوق</span>}
            </div>
            {visits.length === 0
                ? <p className="text-sm text-muted text-center py-4">ما في زيارات اليوم لسا</p>
                : (
                    <div className="max-h-80 overflow-y-auto -mx-1">
                        {visits.map((v, i) => (
                            <div key={i} className={`flex items-center gap-3 px-1 py-2 text-sm ${i < visits.length - 1 ? 'border-b border-cream-3' : ''}`}>
                                <span dir="ltr" className="text-xs text-muted font-bold w-11 shrink-0">{v.time}</span>
                                <span className="text-[11px] bg-cream-2 text-ink font-bold px-2 py-0.5 rounded-full shrink-0">زائر {v.visitor}</span>
                                <span className="font-bold text-ink truncate flex-1">{pageLabel(v)}</span>
                                {v.source && (
                                    <span className="text-[11px] bg-gold-pale text-gold font-bold px-2 py-0.5 rounded-full shrink-0">
                                        {SOURCE_LABELS[v.source] || v.source}
                                    </span>
                                )}
                            </div>
                        ))}
                    </div>
                )}
        </div>
    );
}

function PeriodSummary({ period }) {
    const totalSources = period.sources.reduce((s, x) => s + Number(x.visitors), 0) || 1;
    const maxPage = Math.max(1, ...period.pages.map(p => Number(p.visitors)));

    return (
        <div className="bg-white rounded-2xl border-2 border-ink p-4 mb-4">
            <div className="flex flex-wrap items-baseline justify-between gap-2 mb-4">
                <p className="font-black text-ink">📊 ملخص {period.label}</p>
                <p className="text-xs text-muted"><b className="text-ink">{period.visitors}</b> زائر · <b className="text-ink">{period.views}</b> مشاهدة صفحة</p>
            </div>
            {period.visitors === 0 ? (
                <p className="text-sm text-muted text-center py-6">ما في زيارات بهاي الفترة</p>
            ) : (
                <div className="grid lg:grid-cols-2 gap-6">
                    <div>
                        <p className="text-xs font-bold text-muted mb-2">👀 وين أكثر زيارات</p>
                        {period.pages.map((p, i) => (
                            <div key={i} className="py-1.5">
                                <div className="flex items-center justify-between gap-2 text-sm mb-1">
                                    <span className="font-bold text-ink truncate">{pageLabel(p)}</span>
                                    <span className="text-xs text-muted shrink-0">{p.visitors} زائر · {p.views} مشاهدة</span>
                                </div>
                                <div className="h-1.5 bg-cream-2 rounded-full overflow-hidden">
                                    <div className="h-full bg-ink rounded-full" style={{ width: `${(Number(p.visitors) / maxPage) * 100}%` }} />
                                </div>
                            </div>
                        ))}
                    </div>
                    <div>
                        <p className="text-xs font-bold text-muted mb-2">📍 من وين إجو</p>
                        {period.sources.map(s => {
                            const pct = Math.round((Number(s.visitors) / totalSources) * 100);
                            return (
                                <div key={s.source} className="py-1.5">
                                    <div className="flex items-center justify-between text-sm mb-1">
                                        <span className="font-bold text-ink">{SOURCE_LABELS[s.source] || s.source}</span>
                                        <span className="text-xs text-muted">{s.visitors} · {pct}%</span>
                                    </div>
                                    <div className="h-1.5 bg-cream-2 rounded-full overflow-hidden">
                                        <div className="h-full bg-gold rounded-full" style={{ width: `${pct}%` }} />
                                    </div>
                                </div>
                            );
                        })}
                    </div>
                </div>
            )}
        </div>
    );
}

function VisitorsSection({ visitors }) {
    const [selected, setSelected] = useState('today');
    const max = Math.max(1, ...visitors.series.map(d => d.visitors));
    const { periods } = visitors;
    const subs = {
        today: `${periods.today.views} مشاهدة صفحة`,
        this_month: `${visitors.last_month_name}: ${visitors.last_month}`,
    };

    return (
        <div className="mb-8">
            <h2 className="font-black text-ink mb-1">👥 زوار الموقع</h2>
            <p className="text-xs text-muted mb-3">اكبس على أي مربع لتشوف ملخصه: وين أكثر زيارات ومن وين إجو</p>

            <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-4">
                {Object.entries(periods).map(([key, p]) => {
                    const active = selected === key;
                    return (
                        <button key={key} type="button" onClick={() => setSelected(key)} aria-pressed={active}
                            className={`text-start rounded-2xl p-5 flex flex-col gap-1 transition-all ${active ? 'bg-ink shadow-lg' : 'bg-white border border-cream-3 hover:border-ink hover:-translate-y-0.5'}`}>
                            <p className={`text-3xl font-black ${active ? 'text-white' : 'text-ink'}`}>{p.visitors}</p>
                            <p className={`text-xs font-bold ${active ? 'text-white/80' : 'text-muted'}`}>{key === 'today' ? 'زوار اليوم' : `زوار ${p.label}`}</p>
                            {subs[key] && <p className={`text-[11px] ${active ? 'text-white/60' : 'text-muted'}`}>{subs[key]}</p>}
                        </button>
                    );
                })}
            </div>

            <PeriodSummary period={periods[selected]} />

            <div className="bg-white rounded-2xl border border-cream-3 p-4 mb-4">
                <p className="text-xs font-bold text-muted mb-3">الزوار يوميًا — آخر 30 يوم</p>
                <div className="overflow-x-auto">
                    <div dir="ltr" className="flex items-end gap-1 h-32 min-w-[480px]">
                        {visitors.series.map((d, i) => {
                            const isToday = i === visitors.series.length - 1;
                            const label = new Date(d.date + 'T12:00:00').toLocaleDateString('ar-PS', { day: 'numeric', month: 'numeric' });
                            return (
                                <div key={d.date} title={`${label}: ${d.visitors} زائر · ${d.views} مشاهدة`}
                                    className="flex-1 h-full flex flex-col justify-end items-center group">
                                    <span className="text-[9px] font-bold text-muted opacity-0 group-hover:opacity-100 mb-0.5">{d.visitors}</span>
                                    <div className={`w-full rounded-t ${isToday ? 'bg-gold' : 'bg-ink/80 group-hover:bg-gold'}`}
                                        style={{ height: `${Math.max(d.visitors ? 4 : 1, (d.visitors / max) * 100)}%` }} />
                                </div>
                            );
                        })}
                    </div>
                    <div dir="ltr" className="flex justify-between text-[10px] text-muted mt-1.5 min-w-[480px]">
                        <span>{new Date(visitors.series[0].date + 'T12:00:00').toLocaleDateString('ar-PS', { day: 'numeric', month: 'numeric' })}</span>
                        <span>اليوم</span>
                    </div>
                </div>
            </div>

            <RecentVisits visits={visitors.recent} />
        </div>
    );
}

export default function Dashboard({ stats, recent_orders, top_products, visitors }) {
    return (
        <>
            <Head title="لوحة التحكم" />
            <AdminLayout title="📊 لوحة التحكم">

                {/* إحصائيات */}
                <div className="grid grid-cols-2 lg:grid-cols-5 gap-4 mb-8">
                    <StatCard
                        icon="🆕" label="طلبات جديدة"
                        value={stats.pending}
                        color="text-yellow-700" bg="bg-yellow-50" href="/admin/orders" />
                    <StatCard
                        icon="⚙️" label="قيد التنفيذ"
                        value={stats.in_progress}
                        color="text-purple-700" bg="bg-purple-50" href="/admin/orders" />
                    <StatCard
                        icon="✅" label="تم التسليم"
                        value={stats.delivered}
                        color="text-green-700" bg="bg-green-50" href="/admin/orders" />
                    <StatCard
                        icon="💰" label="مبيعات اليوم"
                        value={`${stats.today_total}₪`}
                        color="text-gold" bg="bg-gold-pale" href="/admin/orders" />
                    <StatCard
                        icon="🧺" label="سلات ما كمّلت"
                        value={stats.abandoned_carts}
                        color="text-orange-700" bg="bg-orange-50" href="/admin/abandoned-carts" />
                </div>

                <VisitorsSection visitors={visitors} />

                <div className="grid lg:grid-cols-2 gap-6">

                    {/* آخر الطلبات */}
                    <div>
                        <div className="flex items-center justify-between mb-3">
                            <h2 className="font-black text-ink">🛒 آخر الطلبات</h2>
                            <Link href="/admin/orders"
                                className="text-xs text-muted hover:text-gold transition-colors font-bold">
                                عرض الكل →
                            </Link>
                        </div>
                        <div className="bg-white rounded-2xl border border-cream-3 overflow-hidden">
                            {recent_orders.length === 0 ? (
                                <div className="text-center py-10 text-muted">
                                    <div className="text-3xl mb-2">🛒</div>
                                    <p className="text-sm">لا توجد طلبات بعد</p>
                                </div>
                            ) : recent_orders.map((order, i) => (
                                <Link key={order.id} href="/admin/orders"
                                    className={`flex items-center gap-3 px-4 py-3 hover:bg-cream transition-colors cursor-pointer
                                        ${i < recent_orders.length - 1 ? 'border-b border-cream-3' : ''}`}>
                                    <div className="w-9 h-9 bg-cream-2 rounded-xl flex items-center justify-center font-black text-xs text-ink shrink-0">
                                        #{order.id}
                                    </div>
                                    <div className="flex-1 min-w-0">
                                        <div className="flex items-center gap-2">
                                            <p className="font-bold text-sm text-ink truncate">{order.customer_name}</p>
                                            <StatusBadge status={order.status} />
                                        </div>
                                        <p className="text-xs text-muted mt-0.5">
                                            {new Date(order.created_at).toLocaleDateString('ar-PS')} · {order.items?.length || 0} منتج
                                        </p>
                                    </div>
                                    <span className="font-black text-gold text-sm shrink-0">{order.total}₪</span>
                                </Link>
                            ))}
                        </div>
                    </div>

                    {/* الأكثر طلباً */}
                    <div>
                        <div className="flex items-center justify-between mb-3">
                            <h2 className="font-black text-ink">🔥 الأكثر طلباً</h2>
                            <Link href="/admin/products"
                                className="text-xs text-muted hover:text-gold transition-colors font-bold">
                                إدارة المنتجات →
                            </Link>
                        </div>
                        <div className="bg-white rounded-2xl border border-cream-3 overflow-hidden">
                            {top_products.length === 0 ? (
                                <div className="text-center py-10 text-muted">
                                    <div className="text-3xl mb-2">📦</div>
                                    <p className="text-sm">لا توجد بيانات بعد</p>
                                </div>
                            ) : top_products.map((item, i) => (
                                <div key={i}
                                    className={`flex items-center gap-3 px-4 py-3 ${i < top_products.length - 1 ? 'border-b border-cream-3' : ''}`}>
                                    <div className="w-7 h-7 bg-cream-2 rounded-lg flex items-center justify-center font-black text-xs text-gold shrink-0">
                                        {i + 1}
                                    </div>
                                    <div className="flex-1 min-w-0">
                                        <p className="font-bold text-sm text-ink truncate">{item.name}</p>
                                        <p className="text-xs text-muted">{item.orders_count} طلب</p>
                                    </div>
                                    <span className="text-xs bg-gold-pale text-gold font-bold px-2 py-0.5 rounded-full shrink-0">
                                        {item.orders_count}×
                                    </span>
                                </div>
                            ))}
                        </div>
                    </div>
                </div>

                {/* روابط سريعة */}
                <div className="mt-6 grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
                    {[
                        { href: '/admin/products',   label: 'إضافة منتج',  icon: '📦', accent: false },
                        { href: '/admin/products',   label: 'تعديل منتج',  icon: '✏️', accent: true  },
                        { href: '/admin/categories', label: 'إضافة صنف',   icon: '🗂️', accent: false },
                        { href: '/admin/categories', label: 'تعديل صنف',   icon: '✏️', accent: true  },
                        { href: '/',                 label: 'عرض المتجر',  icon: '🏪', accent: false },
                    ].map((link, i) => (
                        <Link key={i} href={link.href}
                            className={`flex items-center gap-2 border rounded-xl px-4 py-3 transition-colors text-sm font-bold
                                ${link.accent
                                    ? 'bg-gold-pale border-gold/30 text-gold hover:bg-gold hover:text-white hover:border-gold'
                                    : 'bg-white border-cream-3 text-ink hover:border-gold hover:bg-gold-pale hover:text-gold'}`}>
                            <span className="text-lg">{link.icon}</span>
                            {link.label}
                        </Link>
                    ))}
                </div>

            </AdminLayout>
        </>
    );
}
