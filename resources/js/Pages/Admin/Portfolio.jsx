import { useState, useRef, useEffect } from 'react';
import { Head, useForm, router } from '@inertiajs/react';
import AdminLayout from '../../Layouts/AdminLayout';
import { Button, Modal, Input, Textarea, Select } from '../../Components/UI';
import { useConfirm } from '../../Components/useConfirm';

function ProjectForm({ open, onClose, project }) {
    const isEdit = !!project;
    const imgRef = useRef(null);
    const vidRef = useRef(null);
    const [imgPreview, setImgPreview] = useState(project?.image ? `/storage/${project.image}` : null);
    const [vidPreview, setVidPreview] = useState(project?.video ? `/storage/${project.video}` : null);
    const { confirmAction, dialog } = useConfirm();

    const { data, setData, post, processing, errors, reset } = useForm({
        title: project?.title || '',
        title_he: project?.title_he || '',
        title_en: project?.title_en || '',
        description: project?.description || '',
        description_he: project?.description_he || '',
        description_en: project?.description_en || '',
        category: project?.category || '',
        sort_order: project?.sort_order || 0,
        is_active: project?.is_active ?? true,
        image: null,
        video: null,
    });

    function submit(e) {
        e.preventDefault();
        const url = isEdit ? route('admin.portfolio.update', project.id) : route('admin.portfolio.store');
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
        confirmAction('حذف الصورة؟', (cb) => router.delete(route('admin.portfolio.destroyImage', project.id), {
            ...cb, onSuccess: () => { setImgPreview(null); cb.onSuccess(); },
        }));
    }

    function deleteVideo() {
        confirmAction('حذف الفيديو؟', (cb) => router.delete(route('admin.portfolio.destroyVideo', project.id), {
            ...cb, onSuccess: () => { setVidPreview(null); cb.onSuccess(); },
        }));
    }

    return (
        <>
            {dialog}
            <Modal open={open} onClose={onClose} title={isEdit ? 'تعديل عمل' : 'إضافة عمل جديد'} maxWidth="max-w-lg">
                <form onSubmit={submit} className="space-y-3">
                    <Input label="عنوان العمل" value={data.title} onChange={e => setData('title', e.target.value)}
                        error={errors.title} placeholder="قارمة دائرية مضيئة — رام الله" />

                    <Textarea label="الوصف" value={data.description} onChange={e => setData('description', e.target.value)}
                        rows={2} placeholder="قارمة LED دائرية بإضاءة بيضاء ناعمة لمحل مجوهرات" />
                    <p className="text-[11px] text-muted -mt-1.5">🌐 العنوان والوصف يُترجمان تلقائياً للعبري والإنجليزي</p>

                    <div className="grid grid-cols-3 gap-3">
                        <Input label="التصنيف (اختياري)" value={data.category} onChange={e => setData('category', e.target.value)}
                            placeholder="مثلاً: LED" />
                        <Input label="الترتيب" type="number" value={data.sort_order} onChange={e => setData('sort_order', Number(e.target.value))} />
                        <Select label="يظهر" value={data.is_active ? '1' : '0'} onChange={e => setData('is_active', e.target.value === '1')}>
                            <option value="1">نعم ✅</option>
                            <option value="0">لا ❌</option>
                        </Select>
                    </div>

                    <div className="border border-cream-3 rounded-xl p-3 space-y-2">
                        <p className="text-xs font-bold text-muted">🖼 صورة العمل</p>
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
                        <p className="text-xs font-bold text-muted">🎬 فيديو العمل (اختياري)</p>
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

function BulkUpload() {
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
        router.post(route('admin.portfolio.storeMany'), { images: files, category }, {
            forceFormData: true,
            preserveScroll: true,
            onProgress: p => setProgress(p.percentage ?? null),
            onSuccess: () => { setFiles([]); setCategory(''); },
            onFinish: () => setProgress(null),
        });
    }

    return (
        <div className="bg-white rounded-2xl border border-cream-3 p-4 mb-4">
            <p className="font-black text-ink text-sm mb-1">📷 إضافة صور للمعرض</p>
            <p className="text-xs text-muted mb-3">اختار صور كثير مرة وحدة (حتى 40). كل صورة بتصير عمل لحالها بالمعرض، وبتنضاف آخر المعرض.</p>
            <div className="flex flex-wrap items-center gap-2">
                <button type="button" onClick={() => fileRef.current.click()}
                    className="bg-cream-2 border border-cream-3 text-ink text-sm font-bold px-4 py-2 rounded-xl hover:bg-gold-pale hover:border-gold hover:text-gold transition-colors">
                    اختيار صور {files.length > 0 && `(${files.length})`}
                </button>
                <input value={category} onChange={e => setCategory(e.target.value)} placeholder="الصنف (اختياري)"
                    className="px-3 py-2 border border-cream-3 rounded-xl text-sm bg-cream outline-none focus:border-gold w-40" />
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

// Pointer events (not HTML5 drag-and-drop) so dragging also works on phones.
function useDragOrder(items, url) {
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

    return { order, dragIndex, startDrag: setDragIndex };
}

export default function Portfolio({ projects }) {
    const [formOpen, setFormOpen] = useState(false);
    const [editProject, setEditProject] = useState(null);
    const [importing, setImporting] = useState(false);
    const { delete: destroy } = useForm();
    const { confirmAction, dialog } = useConfirm();
    const { order, dragIndex, startDrag } = useDragOrder(projects, route('admin.portfolio.reorder'));

    function handleDelete(p) {
        confirmAction(`حذف ${p.title ? `"${p.title}"` : 'هاي الصورة'} من المعرض؟${p.product_id ? ' (الصورة بتضل بالمنتج)' : ''}`,
            (cb) => destroy(route('admin.portfolio.destroy', p.id), { ...cb, preserveScroll: true }));
    }

    function importProducts() {
        setImporting(true);
        router.post(route('admin.portfolio.importProducts'), {}, { preserveScroll: true, onFinish: () => setImporting(false) });
    }

    return (
        <>
            <Head title="معرض الأعمال — الإدارة" />
            {dialog}
            <AdminLayout title="🖼️ معرض الأعمال">
                <div className="flex flex-wrap justify-between items-center gap-2 mb-4">
                    <p className="text-muted text-sm">{projects.length} صورة بالمعرض</p>
                    <div className="flex flex-wrap gap-2">
                        <button type="button" onClick={importProducts} disabled={importing}
                            className="bg-cream-2 border border-cream-3 text-ink text-sm font-bold px-4 py-2 rounded-xl hover:bg-gold-pale hover:border-gold hover:text-gold transition-colors disabled:opacity-50">
                            {importing ? '⏳...' : '➕ إضافة صور المنتجات'}
                        </button>
                        <Button variant="gold" onClick={() => { setEditProject(null); setFormOpen(true); }}>+ إضافة عمل مع عنوان</Button>
                    </div>
                </div>

                <BulkUpload />

                {order.length === 0 ? (
                    <p className="text-center text-muted text-sm py-10 bg-white rounded-2xl border border-cream-3">
                        المعرض فاضي — ارفع صور أو اكبس "إضافة صور المنتجات"
                    </p>
                ) : (
                    <>
                        <p className="text-xs text-gold font-bold mb-2">✋ امسك أي صورة واسحبها لتغيّر مكانها — الترتيب بينحفظ لحاله، وهيك بتطلع بالمعرض</p>
                        <div className="grid grid-cols-3 sm:grid-cols-4 lg:grid-cols-6 gap-2">
                            {order.map((p, i) => (
                                <div key={p.id} data-drag-index={i}
                                    onPointerDown={e => { if (e.target.closest('button')) return; e.preventDefault(); startDrag(i); }}
                                    style={{ touchAction: 'none' }}
                                    className={`relative aspect-square rounded-xl overflow-hidden bg-cream-2 select-none transition-transform ${dragIndex === i ? 'scale-105 z-10 ring-2 ring-gold shadow-lg cursor-grabbing' : 'cursor-grab'} ${p.is_active ? '' : 'opacity-40'}`}>
                                    {p.image
                                        ? <img src={`/storage/${p.image}`} alt={p.title || ''} draggable={false} className="w-full h-full object-cover pointer-events-none" />
                                        : <div className="w-full h-full flex items-center justify-center text-2xl">{p.video ? '🎬' : '🖼️'}</div>}
                                    <span className="absolute top-1 right-1 bg-black/55 text-white text-[10px] font-bold rounded-md px-1.5 py-0.5">{i + 1}</span>
                                    <div className="absolute top-1 left-1 flex gap-1">
                                        <button type="button" onClick={() => { setEditProject(p); setFormOpen(true); }} title="تعديل"
                                            className="w-7 h-7 rounded-full bg-white/90 hover:bg-white text-xs flex items-center justify-center shadow">✏️</button>
                                        <button type="button" onClick={() => handleDelete(p)} title="حذف"
                                            className="w-7 h-7 rounded-full bg-red-500 hover:bg-red-600 text-white text-xs flex items-center justify-center shadow">✕</button>
                                    </div>
                                    {p.title && (
                                        <span className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/70 to-transparent text-white text-[10px] font-bold px-1.5 pt-4 pb-1 truncate pointer-events-none">{p.title}</span>
                                    )}
                                </div>
                            ))}
                        </div>
                    </>
                )}
                <ProjectForm key={editProject?.id ?? 'new'} open={formOpen} onClose={() => { setFormOpen(false); setEditProject(null); }} project={editProject} />
            </AdminLayout>
        </>
    );
}
