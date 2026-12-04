import { useRef, useState } from 'react';
import { Head, Link, useForm } from '@inertiajs/react';

export default function ReviewForm() {
    const fileRef = useRef(null);
    const [preview, setPreview] = useState(null);
    const { data, setData, post, processing, errors, progress } = useForm({
        customer_name: '', city: '', stars: 5, text: '', product_name: '', image: null, website: '',
    });

    function pickImage(e) {
        const file = e.target.files?.[0];
        if (!file) return;
        setData('image', file);
        setPreview(URL.createObjectURL(file));
    }

    function submit(e) {
        e.preventDefault();
        post(route('review.store'), { forceFormData: true });
    }

    const field = 'w-full px-4 py-3 border-2 border-cream-3 focus:border-gold rounded-xl text-base bg-white outline-none';
    const label = 'block text-sm font-bold text-ink mb-1.5';

    return (
        <div className="min-h-screen bg-cream font-cairo">
            <Head title="اكتب رأيك — LuxSign 141" />
            <nav className="bg-white border-b border-cream-3 h-14 flex items-center justify-between px-4">
                <Link href="/" className="text-lg font-black text-ink">Lux<span className="text-gold">Sign.141</span></Link>
                <Link href="/testimonials" className="text-sm font-bold text-muted hover:text-ink">آراء الزبائن</Link>
            </nav>

            <div className="max-w-lg mx-auto px-4 py-8">
                <div className="text-center mb-6">
                    <h1 className="text-2xl font-black text-ink mb-2">شاركنا رأيك 🙏</h1>
                    <p className="text-sm text-muted leading-relaxed">رأيك بيهمنا وبيساعد غيرك يختار. بياخد منك دقيقة.</p>
                </div>

                <form onSubmit={submit} className="bg-white rounded-2xl border border-cream-3 p-5 space-y-4">
                    <div>
                        <p className={label}>تقييمك</p>
                        <div className="flex gap-1.5" dir="ltr">
                            {[1, 2, 3, 4, 5].map(n => (
                                <button key={n} type="button" onClick={() => setData('stars', n)} aria-label={`${n} نجوم`}
                                    className={`text-4xl leading-none transition-transform hover:scale-110 ${n <= data.stars ? 'text-gold' : 'text-cream-3'}`}>★</button>
                            ))}
                        </div>
                        {errors.stars && <p className="text-xs text-red-500 mt-1">{errors.stars}</p>}
                    </div>

                    <div>
                        <label className={label}>اسمك</label>
                        <input value={data.customer_name} onChange={e => setData('customer_name', e.target.value)} className={field} placeholder="مثلاً: أبو محمد" />
                        {errors.customer_name && <p className="text-xs text-red-500 mt-1">{errors.customer_name}</p>}
                    </div>

                    <div className="grid grid-cols-2 gap-3">
                        <div>
                            <label className={label}>مدينتك <span className="text-muted font-normal">(اختياري)</span></label>
                            <input value={data.city} onChange={e => setData('city', e.target.value)} className={field} placeholder="الخليل" />
                        </div>
                        <div>
                            <label className={label}>شو طلبت؟ <span className="text-muted font-normal">(اختياري)</span></label>
                            <input value={data.product_name} onChange={e => setData('product_name', e.target.value)} className={field} placeholder="قارمة مضيئة" />
                        </div>
                    </div>

                    <div>
                        <label className={label}>رأيك</label>
                        <textarea value={data.text} onChange={e => setData('text', e.target.value)} rows={4} maxLength={800}
                            className={`${field} resize-none`} placeholder="احكيلنا عن تجربتك معنا..." />
                        {errors.text && <p className="text-xs text-red-500 mt-1">{errors.text}</p>}
                    </div>

                    <div>
                        <p className={label}>صورة لشغلك <span className="text-muted font-normal">(اختياري)</span></p>
                        {preview ? (
                            <div className="relative w-28 h-28">
                                <img src={preview} alt="" className="w-28 h-28 object-cover rounded-xl" />
                                <button type="button" onClick={() => { setData('image', null); setPreview(null); }}
                                    className="absolute -top-2 -left-2 w-7 h-7 rounded-full bg-red-500 text-white text-sm">✕</button>
                            </div>
                        ) : (
                            <button type="button" onClick={() => fileRef.current.click()}
                                className="w-28 h-28 border-2 border-dashed border-cream-3 rounded-xl text-muted hover:border-gold hover:text-gold flex flex-col items-center justify-center gap-1">
                                <span className="text-2xl">📷</span><span className="text-xs font-bold">إضافة صورة</span>
                            </button>
                        )}
                        <input ref={fileRef} type="file" accept="image/*" className="hidden" onChange={pickImage} />
                        {errors.image && <p className="text-xs text-red-500 mt-1">{errors.image}</p>}
                    </div>

                    {/* Hidden from people; bots that fill every field get filtered out. */}
                    <input type="text" name="website" value={data.website} onChange={e => setData('website', e.target.value)}
                        tabIndex={-1} autoComplete="off" aria-hidden="true" className="hidden" />

                    <button type="submit" disabled={processing}
                        className="w-full bg-ink text-white font-black py-3.5 rounded-xl hover:bg-gold transition-colors disabled:opacity-60">
                        {processing ? `⏳ ${progress?.percentage ?? ''}...` : 'إرسال رأيي'}
                    </button>
                </form>
            </div>
        </div>
    );
}
