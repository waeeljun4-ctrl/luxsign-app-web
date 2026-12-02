import { createContext, useContext, useState, useEffect } from 'react';
import { translations } from '../i18n';

const STORAGE_KEY = 'luxsign_locale';
const LocaleContext = createContext(null);

function detectLocale() {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (['ar', 'he'].includes(saved)) return saved;
    // 'iw' is the legacy Hebrew code some Android versions still report.
    const langs = navigator.languages?.length ? navigator.languages : [navigator.language || ''];
    const primary = (langs[0] || '').slice(0, 2).toLowerCase();
    return primary === 'he' || primary === 'iw' ? 'he' : 'ar';
}

export function LocaleProvider({ children }) {
    const [locale, setLocaleState] = useState(detectLocale);

    useEffect(() => {
        const dict = translations[locale];
        document.documentElement.dir = dict.dir;
        document.documentElement.lang = locale;
    }, [locale]);

    function setLocale(next) {
        localStorage.setItem(STORAGE_KEY, next);
        setLocaleState(next);
    }

    const dict = translations[locale];

    function t(key) {
        return dict[key] ?? translations.ar[key] ?? key;
    }

    return (
        <LocaleContext.Provider value={{ locale, setLocale, t, dict }}>
            {children}
        </LocaleContext.Provider>
    );
}

export function useLocale() {
    const ctx = useContext(LocaleContext);
    if (!ctx) throw new Error('useLocale must be used within LocaleProvider');
    return ctx;
}
