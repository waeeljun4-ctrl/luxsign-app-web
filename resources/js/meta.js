import axios from 'axios';

// Meta Pixel + Conversions API relay. Every browser event is also sent to
// /api/meta-event with the same event id, so Meta counts it once.
let enabled = false;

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
    const s = document.createElement('script');
    s.async = true;
    s.src = 'https://connect.facebook.net/en_US/fbevents.js';
    document.head.appendChild(s);
    fbq('init', pixelId);
}

/** Store pages only; never admin pages or a logged-in admin browsing the store. */
export function setTrackingAllowed(page) {
    enabled = !!window.fbq && !page.url.startsWith('/admin') && page.props?.auth?.user?.role !== 'admin';
}

export function track(event, params = {}, { eventId = newEventId(), server = true } = {}) {
    if (!enabled) return eventId;
    window.fbq('track', event, params, { eventID: eventId });
    if (server) {
        axios.post('/api/meta-event', { event_name: event, event_id: eventId, url: window.location.href, custom_data: params })
            .catch(() => {});
    }
    return eventId;
}

export function trackingEnabled() {
    return enabled;
}
