import axios from 'axios';

// Meta Pixel + TikTok Pixel. Events are tracked once, in Meta's vocabulary,
// sent to both pixels, and relayed to /api/meta-event so the server repeats
// them through each platform's server API with the same event id (deduplicated).
let enabled = false;

const TIKTOK_EVENTS = {
    ViewContent: 'ViewContent',
    AddToCart: 'AddToCart',
    InitiateCheckout: 'InitiateCheckout',
    Purchase: 'CompletePayment',
    Lead: 'PlaceAnOrder',
    Contact: 'Contact',
};

export const newEventId = () =>
    (window.crypto?.randomUUID?.() ?? `${Date.now()}-${Math.random().toString(36).slice(2)}`);

export function initMeta(pixelId) {
    if (!pixelId || window.fbq) return;
    const fbq = window.fbq = function () {
        fbq.callMethod ? fbq.callMethod.apply(fbq, arguments) : fbq.queue.push(arguments);
    };
    window._fbq = fbq;
    fbq.push = fbq;
    fbq.loaded = true;
    fbq.version = '2.0';
    fbq.queue = [];
    loadScript('https://connect.facebook.net/en_US/fbevents.js');
    fbq('init', pixelId);
}

// TikTok's official loader stub, unminified: queues calls until events.js arrives.
export function initTikTok(pixelId) {
    if (!pixelId || window.ttq) return;
    window.TiktokAnalyticsObject = 'ttq';
    const ttq = window.ttq = [];
    ttq.methods = ['page', 'track', 'identify', 'instances', 'debug', 'on', 'off', 'once', 'ready', 'alias', 'group', 'enableCookie', 'disableCookie', 'holdConsent', 'revokeConsent', 'grantConsent'];
    ttq.setAndDefer = (target, method) => { target[method] = (...args) => target.push([method, ...args]); };
    ttq.methods.forEach(m => ttq.setAndDefer(ttq, m));
    ttq.instance = (id) => { const inst = ttq._i[id] || []; ttq.methods.forEach(m => ttq.setAndDefer(inst, m)); return inst; };
    ttq.load = (id, options) => {
        const src = 'https://analytics.tiktok.com/i18n/pixel/events.js';
        ttq._i = ttq._i || {}; ttq._i[id] = []; ttq._i[id]._u = src;
        ttq._t = ttq._t || {}; ttq._t[id] = +new Date();
        ttq._o = ttq._o || {}; ttq._o[id] = options || {};
        loadScript(`${src}?sdkid=${id}&lib=ttq`);
    };
    ttq.load(pixelId);
}

function loadScript(src) {
    const s = document.createElement('script');
    s.async = true;
    s.src = src;
    document.head.appendChild(s);
}

/** Store pages only; never admin pages or a logged-in admin browsing the store. */
export function setTrackingAllowed(page) {
    enabled = !!(window.fbq || window.ttq) && !page.url.startsWith('/admin') && page.props?.auth?.user?.role !== 'admin';
}

function tiktokParams(p) {
    return {
        ...(p.content_ids?.length ? { contents: p.content_ids.map(id => ({ content_id: id, content_type: 'product', content_name: p.content_name })) } : {}),
        content_type: 'product',
        ...(p.value ? { value: p.value, currency: p.currency } : {}),
    };
}

export function track(event, params = {}, { eventId = newEventId(), server = true } = {}) {
    if (!enabled) return eventId;
    window.fbq?.('track', event, params, { eventID: eventId });
    if (window.ttq) {
        if (event === 'PageView') window.ttq.page();
        else if (TIKTOK_EVENTS[event]) window.ttq.track(TIKTOK_EVENTS[event], tiktokParams(params), { event_id: eventId });
    }
    if (server) {
        axios.post('/api/meta-event', { event_name: event, event_id: eventId, url: window.location.href, custom_data: params })
            .catch(() => {});
    }
    return eventId;
}
