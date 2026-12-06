// ── رسالة الواتساب الافتراضية
export const waMsg = (productName, size, price) => {
    const sizeStr = size ? `\n- الحجم: ${size}` : '';
    const priceStr = price ? `\n- السعر: ${price}₪` : '';
    return `مرحباً LuxSign 141 👋\nأريد الاستفسار عن:\n- المنتج: ${productName}${sizeStr}${priceStr}\n\nبانتظار ردّكم 🙏`;
};

// رقم الواتساب صار قابل للتعديل من لوحة الإدارة (/admin/settings) — بيوصل
// لكل صفحة عبر siteSettings المشتركة (Inertia)، مش قيمة ثابتة بالكود.
// api.whatsapp.com directly, not wa.me: wa.me's redirect mangles emoji (👋 arrives as �) on some devices.
export const WA_LINK = (msg, number) => {
    const phone = number ? waPhones(number)[0] : '';
    return `https://api.whatsapp.com/send?${phone ? `phone=${phone}&` : ''}text=${encodeURIComponent(msg)}`;
};

// WhatsApp needs the number with its country code. Customers type local
// numbers (0597…), and Palestinian mobiles (059 Jawwal, 056 Ooredoo) can be
// registered on WhatsApp under either +970 or +972, so those get both
// candidates, +970 first. Other 05x numbers are Israeli → +972 only.
export function waPhones(number) {
    let n = String(number).replace(/\D/g, '').replace(/^00/, '');
    if (/^(970|972)\d{8,9}$/.test(n)) return [n];
    if (/^0\d{9}$/.test(n)) n = n.slice(1);
    if (!/^5\d{8}$/.test(n)) return [n];
    return /^5[69]/.test(n) ? ['970' + n, '972' + n] : ['972' + n];
}

export const WA_LINK_ALT = (msg, number) => {
    const alt = waPhones(number)[1];
    return alt ? `https://api.whatsapp.com/send?phone=${alt}&text=${encodeURIComponent(msg)}` : null;
};
