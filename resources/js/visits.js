import axios from 'axios';

// Visitor counter (admin dashboard). Reported from the browser so bots and
// prefetchers aren't counted; one anonymous id per browser keeps a person who
// opens many pages — or whose IP changes — as a single visitor per day.
const TRACKED = /^\/(product\/\d+|portfolio|testimonials)?$/;
let firstPage = true;

export function visitorId() {
    try {
        let id = localStorage.getItem('lx_vid');
        if (!id) {
            id = window.crypto?.randomUUID?.() ?? `${Date.now()}-${Math.random().toString(36).slice(2)}-${Math.random().toString(36).slice(2)}`;
            localStorage.setItem('lx_vid', id);
        }
        return id;
    } catch {
        // Storage blocked (private mode): fall back to one id per page session.
        return (window.__lxVid ??= `${Date.now()}-${Math.random().toString(36).slice(2)}-${Math.random().toString(36).slice(2)}`);
    }
}

export function recordVisit(page) {
    const path = page.url.split('?')[0].split('#')[0] || '/';
    if (!TRACKED.test(path) || page.props?.auth?.user?.role === 'admin') return;

    const params = new URLSearchParams(window.location.search);
    // The landing page carries where the visitor came from; later in-site
    // navigations don't, so they never count as a new traffic source.
    const landing = firstPage;
    firstPage = false;

    axios.post('/api/visit', {
        vid: visitorId(),
        path,
        product_id: page.component === 'Store/Product' ? page.props.product?.id : null,
        landing,
        ref: landing ? (document.referrer || null) : null,
        utm: landing ? params.get('utm_source') : null,
        fbclid: landing && params.has('fbclid'),
    }).catch(() => {});
}
