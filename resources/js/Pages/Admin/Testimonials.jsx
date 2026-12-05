import { useState, useRef } from 'react';
import { Head, useForm, router } from '@inertiajs/react';
import AdminLayout from '../../Layouts/AdminLayout';
import { Button, Modal, Input, Textarea, Select } from '../../Components/UI';
import { useConfirm } from '../../Components/useConfirm';
import BulkUpload from '../../Components/BulkUpload';
import useDragOrder from '../../Components/useDragOrder';
import { WA_LINK } from '../../config';

function ReviewLinkBox({ link }) {
    const [copied, setCopied] = useState(false);
    const waText = `شكرًا لاختيارك LuxSign 141 🙏\nيسعدنا تكتبلنا رأيك بشغلنا من هون:\n${link}`;

    function copy() {
        navigator.clipboard?.writeText(link).then(() => { setCopied(true); setTimeout(() => setCopied(false), 2000); });
    }

    return (
        <div className="bg-gold-pale border border-gold/30 rounded-2xl p-4 mb-4">
            <p className="font-black text-ink text-sm mb-1">🔗 رابط "اكتب رأيك" للزباين</p>
            <p className="text-xs text-muted mb-3">ابعته للزبون بعد ما يستلم. بيكتب اسمه وتقييمه ورأيه ويقدر يرفع صورة، والرأي بيظهر بالموقع فورًا، وإنت بتقدر تحذفه من هون بأي وقت.</p>
            <div className="flex flex-wrap items-center gap-2">
                <code dir="ltr" className="bg-white border border-cream-3 rounded-lg px-3 py-2 text-xs text-ink select-all">{link}</code>
                <button type="button" onClick={copy}
                    className="bg-ink text-white text-xs font-bold px-3 py-2 rounded-lg hover:bg-gold transition-colors">
                    {copied ? '✓ تم النسخ' : '📋 نسخ'}
                </button>
                <a href={WA_LINK(waText)} target="_blank" rel="noreferrer"
                    className="bg-green-500 text-white text-xs font-bold px-3 py-2 rounded-lg hover:bg-green-600 transition-colors">
                    💬 ابعته بالواتساب
                </a>
            </div>
        </div>
    );
}

function ScreenshotsSection({ screenshots }) {
    const { confirmAction, dialog } = useConfirm();
    const { order, dragIndex, dragProps } = useDragOrder(screenshots, route('admin.testimonials.screenshots.reorder'));

    function remove(s) {
        confirmAction('حذف هاد السكرين شوت؟', (cb) => router.delete(route('admin.testimonials.screenshots.destroy', s.id), { ...cb, preserveScroll: true }));
    }

    return (
        <div className="mb-6">
            {dialog}
            <BulkUpload url={route('admin.testimonials.screenshots.store')}
                title="📱 سكرين شوت من المحادثات والصفحة"
                hint="ارفع صور محادثات الزباين أو تعليقاتهم (حتى 40 مرة وحدة). غطّي أرقام وأسماء الزباين إذا مش موافقين." />
            {order.length > 0 && (
                <>
                    <p className="text-xs text-gold font-bold mb-2">✋ اسحب الصورة لتغيّر ترتيبها · ✕ للحذف ({order.length} صورة)</p>
                    <div className="grid grid-cols-3 sm:grid-cols-5 lg:grid-cols-7 gap-2">
                        {order.map((s, i) => (
                            <div key={s.id} {...dragProps(i)}
                                className={`relative aspect-[3/4] rounded-xl overflow-hidden bg-cream-2 select-none transition-transform ${dragIndex === i ? 'scale-105 z-10 ring-2 ring-gold shadow-lg cursor-grabbing' : 'cursor-grab'}`}>
                                <img src={`/storage/${s.image}`} alt="" draggable={false} className="w-full h-full object-cover object-top pointer-events-none" />
                                <span className="absolute top-1 right-1 bg-black/55 text-white text-[10px] font-bold rounded-md px-1.5 py-0.5">{i + 1}</span>
                                <button type="button" onClick={() => remove(s)} title="حذف"
                                    className="absolute top-1 left-1 w-7 h-7 rounded-full bg-red-500 hover:bg-red-600 text-white text-xs flex items-center justify-center shadow">✕</button>
                            </div>
                        ))}
                    </div>
                </>
            )}
        </div>
    );
}

function TestimonialForm({ open, onClose, testimonial }) {
    const isEdit = !!testimonial;
    const imgRef = useRef(null);
    const vidRef = useRef(null);
    const [imgPreview, setImgPreview] = useState(testimonial?.image ? `/storage/${testimonial.image}` : null);
    const [vidPreview, setVidPreview] = useState(testimonial?.video ? `/storage/${testimonial.video}` : null);
    const { confirmAction, dialog } = useConfirm();

    const { data, setData, post, processing, errors, reset } = useForm({
        customer_name: testimonial?.customer_name || '',
        city: testimonial?.city || '',
        stars: testimonial?.stars || 5,
        text: testimonial?.text || '',
        text_he: testimonial?.text_he || '',
        text_en: testimonial?.text_en || '',
        product_name: testimonial?.product_name || '',
        sort_order: testimonial?.sort_order || 0,
        is_active: testimonial?.is_active ?? true,
        image: null,
        video: null,
    });

    function submit(e) {
        e.preventDefault();
        const url = isEdit ? route('admin.testimonials.update', testimonial.id) : route('admin.testimonials.store');
        post(url, {
            forceFormData: true,
            onSuccess: () => { onClose(); reset(); setImgPreview(null); setVidPreview(null); },
        });
    }

    function handleImage(e) {
        const file = e.target.files[0];
        if (!file) return;
        setData('image', file);
        setImgPreview(URL.createObjectURL(file));
    }

    function handleVideo(e) {
        const file = e.target.files[0];
        if (!file) return;
        setData('video', file);
        setVidPreview(URL.createObjectURL(file));
    }

    function deleteImage() {
        confirmAction('حذف الصورة؟', (cb) => router.delete(route('admin.testimonials.destroyImage', testimonial.id), {
            ...cb, onSuccess: () => { setImgPreview(null); cb.onSuccess(); },
        }));
    }

    function deleteVideo() {
        confirmAction('حذف الفيديو؟', (cb) => router.delete(route('admin.testimonials.destroyVideo', testimonial.id), {
            ...cb, onSuccess: () => { setVidPreview(null); cb.onSuccess(); },
        }));
    }

    return (
        <>
            {dialog}
            <Modal open={open} onClose={onClose} title={isEdit ? 'تعديل رأي زبون' : 'إضافة رأي زبون'} maxWidth="max-w-lg">
                <form onSubmit={submit} className="space-y-3">
                    <div className="grid grid-cols-2 gap-3">
                        <Input label="اسم الزبون" value={data.customer_name} onChange={e => setData('customer_name', e.target.value)}
                            error={errors.customer_name} placeholder="أبو محمد الخليلي" />
                        <Input label="المدينة (اختياري)" value={data.city} onChange={e => setData('city', e.target.value)} placeholder="الخليل" />
                    </div>

                    <div className="grid grid-cols-2 gap-3">
                        <Select label="التقييم" value={data.stars} onChange={e => setData('stars', Number(e.target.value))}>
                            {[5, 4, 3, 2, 1].map(n => <option key={n} value={n}>{'★'.repeat(n)}{'☆'.repeat(5 - n)} ({n})</option>)}
                        </Select>
                        <Input label="المنتج (اختياري)" value={data.product_name} onChange={e => setData('product_name', e.target.value)}
                            placeholder="قارمة LED دائرية" />
                    </div>

                    <Textarea label="نص الرأي" value={data.text} onChange={e => setData('text', e.target.value)}
                        error={errors.text} rows={3} placeholder="شغل ممتاز وجودة عالية..." />
                    <p className="text-[11px] text-muted -mt-1.5">🌐 يُترجم تلقائياً للعبري والإنجليزي</p>

                    <div className="grid grid-cols-2 gap-3">
                        <Input label="الترتيب" type="number" value={data.sort_order} onChange={e => setData('sort_order', Number(e.target.value))} />
                        <Select label="يظهر" value={data.is_active ? '1' : '0'} onChange={e => setData('is_active', e.target.value === '1')}>
                            <option value="1">نعم ✅</option>
                            <option value="0">لا ❌</option>
                        </Select>
                    </div>

                    <div className="border border-cream-3 rounded-xl p-3 space-y-2">
                        <p className="text-xs font-bold text-muted">🖼 صورة (اختياري — صورة الزبون أو المنتج)</p>
                        {imgPreview ? (
                            <div className="relative w-full h-32">
                                <img src={imgPreview} alt="" className="w-full h-32 rounded-xl object-cover" />
                                <button type="button" onClick={() => isEdit ? deleteImage() : (setImgPreview(null), setData('image', null))}
                                    className="absolute -top-1.5 -right-1.5 w-5 h-5 bg-red-500 text-white rounded-full text-xs flex items-center justify-center leading-none hover:bg-red-600">✕</button>
                            </div>
                        ) : (
                            <button type="button" onClick={() => imgRef.current?.click()}
                                className="w-full h-24 border-2 border-dashed border-cream-3 rounded-xl flex flex-col items-center justify-center gap-1 hover:border-gold hover:bg-gold-pale transition-colors text-muted hover:text-gold">
                                <span className="text-xl">🖼</span>
                                <span className="text-[10px] font-bold">رفع صورة</span>
                            </button>
                        )}
                        <input ref={imgRef} type="file" accept="image/*" className="hidden" onChange={handleImage} />
                        {errors.image && <p className="text-xs text-red-500">{errors.image}</p>}
                    </div>

                    <div className="border border-cream-3 rounded-xl p-3 space-y-2">
                        <p className="text-xs font-bold text-muted">🎬 فيديو رأي الزبون (اختياري)</p>
                        {vidPreview ? (
                            <div className="relative">
                                <video src={vidPreview} controls className="w-full h-32 rounded-xl object-contain bg-black" />
                                <button type="button" onClick={() => isEdit ? deleteVideo() : (setVidPreview(null), setData('video', null))}
                                    className="absolute -top-1.5 -right-1.5 w-5 h-5 bg-red-500 text-white rounded-full text-xs flex items-center justify-center leading-none hover:bg-red-600">✕</button>
                            </div>
                        ) : (
                            <button type="button" onClick={() => vidRef.current?.click()}
                                className="w-full h-16 border-2 border-dashed border-cream-3 rounded-xl flex flex-col items-center justify-center gap-1 hover:border-gold hover:bg-gold-pale transition-colors text-muted hover:text-gold">
                                <span className="text-xl">🎬</span>
                                <span className="text-[10px] font-bold">رفع فيديو</span>
                            </button>
                        )}
                        <input ref={vidRef} type="file" accept="video/*" className="hidden" onChange={handleVideo} />
                        {errors.video && <p className="text-xs text-red-500">{errors.video}</p>}
                    </div>

                    <div className="flex gap-2 pt-1">
                        <button type="button" onClick={onClose} className="bg-cream-2 text-ink border border-cream-3 px-4 py-2.5 rounded-xl font-bold text-sm hover:bg-cream-3">إلغاء</button>
                        <button type="submit" disabled={processing} className="flex-1 bg-ink text-white py-2.5 rounded-xl font-black text-sm hover:bg-gold transition-colors disabled:opacity-60">
                            {processing ? '⏳...' : '💾 حفظ'}
                        </button>
                    </div>
                </form>
            </Modal>
        </>
    );
}

export default function Testimonials({ testimonials, screenshots = [], reviewLink }) {
    const [formOpen, setFormOpen] = useState(false);
    const [editTestimonial, setEditTestimonial] = useState(null);
    const { delete: destroy } = useForm();
    const { confirmAction, dialog } = useConfirm();

    function handleDelete(t) {
        confirmAction(`حذف رأي "${t.customer_name}"؟`, (cb) => destroy(route('admin.testimonials.destroy', t.id), cb));
    }

    return (
        <>
            <Head title="آراء الزبائن — الإدارة" />
            {dialog}
            <AdminLayout title="⭐ آراء الزبائن">
                <ReviewLinkBox link={reviewLink} />
                <ScreenshotsSection screenshots={screenshots} />

                <div className="flex justify-between items-center mb-3">
                    <p className="font-black text-ink text-sm">✍️ الآراء المكتوبة ({testimonials.length})</p>
                    <Button variant="gold" onClick={() => { setEditTestimonial(null); setFormOpen(true); }}>+ إضافة رأي</Button>
                </div>
                <div className="bg-white rounded-2xl border border-cream-3 overflow-hidden">
                    {testimonials.length === 0 && (
                        <p className="text-center text-muted text-sm py-10">ما في آراء بعد — أضف أول رأي</p>
                    )}
                    {testimonials.map((t, i) => (
                        <div key={t.id} className={`flex items-center gap-3 px-4 py-3.5 hover:bg-cream transition-colors ${i < testimonials.length - 1 ? 'border-b border-cream-3' : ''}`}>
                            <div className="w-11 h-11 bg-gradient-to-br from-ink to-gold rounded-xl overflow-hidden flex items-center justify-center text-sm font-black text-white shrink-0">
                                {t.image ? <img src={`/storage/${t.image}`} alt={t.customer_name} className="w-full h-full object-cover" /> : t.customer_name?.[0]}
                            </div>
                            <div className="flex-1 min-w-0">
                                <p className="font-bold text-sm text-ink truncate">
                                    {t.customer_name} <span className="text-gold text-xs">{'★'.repeat(t.stars)}</span>
                                    {t.from_customer && <span className="text-[10px] bg-green-100 text-green-700 font-bold px-1.5 py-0.5 rounded-full mr-1.5">من الزبون</span>}
                                </p>
                                <p className="text-xs text-ink/70 mt-0.5 truncate">{t.text}</p>
                                <p className="text-xs text-muted mt-0.5 truncate">
                                    {t.city && <>{t.city} · </>}ترتيب: {t.sort_order} · {t.is_active ? '✅ نشط' : '❌ مخفي'}
                                    {t.video && <span className="text-green-500 mr-1">· 🎬 فيديو</span>}
                                </p>
                            </div>
                            <div className="flex gap-1.5 shrink-0">
                                <button onClick={() => { setEditTestimonial(t); setFormOpen(true); }}
                                    className="bg-cream-2 border border-cream-3 text-ink text-xs font-bold px-3 py-1.5 rounded-lg hover:bg-gold-pale hover:border-gold hover:text-gold transition-colors">✏️ تعديل</button>
                                <button onClick={() => handleDelete(t)}
                                    className="border border-cream-3 text-gray-400 text-xs font-bold px-2.5 py-1.5 rounded-lg hover:text-red-500 hover:border-red-400 transition-colors">🗑️</button>
                            </div>
                        </div>
                    ))}
                </div>
                <TestimonialForm key={editTestimonial?.id ?? 'new'} open={formOpen} onClose={() => { setFormOpen(false); setEditTestimonial(null); }} testimonial={editTestimonial} />
            </AdminLayout>
        </>
    );
}
