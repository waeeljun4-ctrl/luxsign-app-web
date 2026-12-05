import { createInertiaApp, router } from '@inertiajs/react';
import { createRoot } from 'react-dom/client';
import { route } from 'ziggy-js';
import { initMeta, initTikTok, setTrackingAllowed, track } from './meta';
import { recordVisit } from './visits';
import '../css/app.css';

createInertiaApp({
    title: (title) => `${title} — LuxSign 141`,
    resolve: (name) => {
        const pages = import.meta.glob('./Pages/**/*.jsx', { eager: true });
        return pages[`./Pages/${name}.jsx`];
    },
    setup({ el, App, props }) {
        window.route = (name, params, absolute) =>
            route(name, params, absolute, props.initialPage.props.ziggy);
        initMeta(props.initialPage.props.metaPixelId);
        initTikTok(props.initialPage.props.tiktokPixelId);
        setTrackingAllowed(props.initialPage);
        // Fires on the first load and on every page change after it.
        router.on('navigate', (e) => {
            setTrackingAllowed(e.detail.page);
            track('PageView');
            recordVisit(e.detail.page);
        });
        createRoot(el).render(<App {...props} />);
    },
    progress: {
        color: '#C09A3A',
    },
});
