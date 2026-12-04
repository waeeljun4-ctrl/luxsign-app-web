import { useRef, useState } from 'react';
import { router } from '@inertiajs/react';

/** Pick up to 40 photos and POST them as images[] to `url` (optionally with a shared category). */
export default function BulkUpload({ url, title, hint, withCategory = false }) {
    const fileRef = useRef(null);
    const [files, setFiles] = useState([]);
    const [category, setCategory] = useState('');
    const [progress, setProgress] = useState(null);

    function pick(e) {
        setFiles(prev => [...prev, ...Array.from(e.target.files || [])].slice(0, 40));
        e.target.value = '';
    }

    function upload() {
        if (!files.length) return;
        setProgress(0);
        router.post(url, withCategory ? { images: files, category } : { images: files }, {
            forceFormData: true,
            preserveScroll: true,
            onProgress: p => setProgress(p.percentage ?? null),
            onSuccess: () => { setFiles([]); setCategory(''); },
            onFinish: () => setProgress(null),
        });
    }

    return (
        <div className="bg-white rounded-2xl border border-cream-3 p-4 mb-4">
            <p className="font-black text-ink text-sm mb-1">{title}</p>
            <p className="text-xs text-muted mb-3">{hint}</p>
            <div className="flex flex-wrap items-center gap-2">
                <button type="button" onClick={() => fileRef.current.click()}
                    className="bg-cream-2 border border-cream-3 text-ink text-sm font-bold px-4 py-2 rounded-xl hover:bg-gold-pale hover:border-gold hover:text-gold transition-colors">
                    اختيار صور {files.length > 0 && `(${files.length})`}
                </button>
                {withCategory && (
                    <input value={category} onChange={e => setCategory(e.target.value)} placeholder="الصنف (اختياري)"
                        className="px-3 py-2 border border-cream-3 rounded-xl text-sm bg-cream outline-none focus:border-gold w-40" />
                )}
                <button type="button" onClick={upload} disabled={!files.length || progress !== null}
                    className="bg-ink text-white text-sm font-bold px-4 py-2 rounded-xl hover:bg-gold transition-colors disabled:opacity-40">
                    {progress !== null ? `⏳ ${progress}%` : '⬆️ رفع'}
                </button>
                {files.length > 0 && progress === null && (
                    <button type="button" onClick={() => setFiles([])} className="text-xs text-muted hover:text-red-500">إلغاء</button>
                )}
            </div>
            <input ref={fileRef} type="file" accept="image/*" multiple className="hidden" onChange={pick} />
        </div>
    );
}
