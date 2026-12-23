(() => {
    // Register service worker on HTTPS or localhost
    if ('serviceWorker' in navigator && (location.protocol === 'https:' || location.hostname === 'localhost' || location.hostname === '127.0.0.1')) {
        window.addEventListener('load', () => {
            navigator.serviceWorker.register('/sw.js', { scope: '/' }).catch(() => {
                // Silent fail so older browsers or restricted contexts are unaffected
            });
        });
    }

    // Subtle, dismissible "Install App" prompt when browser supports it
    let deferredPrompt = null;
    const DISMISS_KEY = 'kr_pwa_install_dismissed';

    function injectInstallStyles() {
        if (document.getElementById('kr-pwa-style')) return;
        const style = document.createElement('style');
        style.id = 'kr-pwa-style';
        style.textContent = `
            .kr-pwa-banner {
                position: fixed;
                left: 16px;
                right: 16px;
                bottom: 16px;
                z-index: 950;
                max-width: 420px;
                margin: 0 auto;
                display: flex;
                align-items: center;
                gap: 12px;
                background: #1a110b;
                color: #ffffff;
                border: 1px solid #dfb15b;
                border-radius: 14px;
                padding: 12px 14px;
                box-shadow: 0 12px 30px rgba(26, 17, 11, 0.28);
                font-family: 'Poppins', -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif;
            }
            .kr-pwa-banner img {
                width: 40px;
                height: 40px;
                border-radius: 10px;
                flex-shrink: 0;
                background: #ffffff;
            }
            .kr-pwa-text {
                flex: 1;
                min-width: 0;
                line-height: 1.3;
            }
            .kr-pwa-text strong {
                display: block;
                font-size: 0.9rem;
                color: #ffffff;
            }
            .kr-pwa-text span {
                display: block;
                font-size: 0.78rem;
                color: #f3ede4;
            }
            .kr-pwa-install {
                background: #dfb15b;
                color: #1a110b;
                border: none;
                border-radius: 8px;
                padding: 8px 12px;
                font-family: inherit;
                font-size: 0.82rem;
                font-weight: 700;
                cursor: pointer;
                white-space: nowrap;
                flex-shrink: 0;
            }
            .kr-pwa-install:hover {
                background: #cfa045;
            }
            .kr-pwa-close {
                background: transparent;
                color: #f3ede4;
                border: none;
                font-size: 1.15rem;
                line-height: 1;
                padding: 4px;
                cursor: pointer;
                flex-shrink: 0;
            }
            .kr-pwa-close:hover {
                color: #dfb15b;
            }
        `;
        document.head.appendChild(style);
    }

    function showInstallBanner() {
        if (sessionStorage.getItem(DISMISS_KEY) === '1') return;
        if (document.getElementById('kr-pwa-banner')) return;
        if (window.matchMedia && window.matchMedia('(display-mode: standalone)').matches) return;

        injectInstallStyles();

        const banner = document.createElement('div');
        banner.id = 'kr-pwa-banner';
        banner.className = 'kr-pwa-banner';
        banner.setAttribute('role', 'region');
        banner.setAttribute('aria-label', 'Install KR IT SOLUTIONS app');

        const img = document.createElement('img');
        img.src = '/icons/icon-192.png';
        img.alt = 'KR IT SOLUTIONS';

        const text = document.createElement('div');
        text.className = 'kr-pwa-text';
        const title = document.createElement('strong');
        title.textContent = 'Install KR IT App';
        const sub = document.createElement('span');
        sub.textContent = 'Quick access & offline browsing';
        text.appendChild(title);
        text.appendChild(sub);

        const installBtn = document.createElement('button');
        installBtn.type = 'button';
        installBtn.className = 'kr-pwa-install';
        installBtn.textContent = 'Install';
        installBtn.addEventListener('click', async () => {
            if (!deferredPrompt) return;
            deferredPrompt.prompt();
            try {
                await deferredPrompt.userChoice;
            } catch {
                // Ignore cancellation
            }
            deferredPrompt = null;
            banner.remove();
        });

        const closeBtn = document.createElement('button');
        closeBtn.type = 'button';
        closeBtn.className = 'kr-pwa-close';
        closeBtn.setAttribute('aria-label', 'Dismiss install prompt');
        closeBtn.innerHTML = '&times;';
        closeBtn.addEventListener('click', () => {
            sessionStorage.setItem(DISMISS_KEY, '1');
            banner.remove();
        });

        banner.appendChild(img);
        banner.appendChild(text);
        banner.appendChild(installBtn);
        banner.appendChild(closeBtn);
        document.body.appendChild(banner);
    }

    window.addEventListener('beforeinstallprompt', (e) => {
        e.preventDefault();
        deferredPrompt = e;
        showInstallBanner();
    });

    window.addEventListener('appinstalled', () => {
        deferredPrompt = null;
        const banner = document.getElementById('kr-pwa-banner');
        if (banner) banner.remove();
    });

    // iOS Safari never fires beforeinstallprompt — show subtle guidance once per session
    function isStandalone() {
        return (window.matchMedia && window.matchMedia('(display-mode: standalone)').matches)
            || window.navigator.standalone === true;
    }

    function isIosSafari() {
        const ua = window.navigator.userAgent || '';
        const isIos = /iPad|iPhone|iPod/.test(ua) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
        const isSafari = /Safari/.test(ua) && !/CriOS|FxiOS|EdgiOS|OPiOS/.test(ua);
        return isIos && isSafari;
    }

    window.addEventListener('load', () => {
        if (isStandalone() || !isIosSafari()) return;
        if (sessionStorage.getItem(DISMISS_KEY) === '1') return;
        if (document.getElementById('kr-pwa-banner')) return;

        injectInstallStyles();

        const banner = document.createElement('div');
        banner.id = 'kr-pwa-banner';
        banner.className = 'kr-pwa-banner';
        banner.setAttribute('role', 'region');
        banner.setAttribute('aria-label', 'Add KR IT SOLUTIONS to Home Screen');

        const img = document.createElement('img');
        img.src = '/icons/icon-192.png';
        img.alt = 'KR IT SOLUTIONS';

        const text = document.createElement('div');
        text.className = 'kr-pwa-text';
        const title = document.createElement('strong');
        title.textContent = 'Install KR IT App';
        const sub = document.createElement('span');
        sub.textContent = 'Tap Share → Add to Home Screen';
        text.appendChild(title);
        text.appendChild(sub);

        const closeBtn = document.createElement('button');
        closeBtn.type = 'button';
        closeBtn.className = 'kr-pwa-close';
        closeBtn.setAttribute('aria-label', 'Dismiss install tip');
        closeBtn.innerHTML = '&times;';
        closeBtn.addEventListener('click', () => {
            sessionStorage.setItem(DISMISS_KEY, '1');
            banner.remove();
        });

        banner.appendChild(img);
        banner.appendChild(text);
        banner.appendChild(closeBtn);
        document.body.appendChild(banner);
    });

    // Floating WhatsApp quick-contact button (works offline via inline SVG)
    window.addEventListener('load', () => {
        if (document.getElementById('kr-wa-fab')) return;
        const fabStyle = document.createElement('style');
        fabStyle.id = 'kr-wa-fab-style';
        fabStyle.textContent = `
            .kr-wa-fab {
                position: fixed;
                right: 18px;
                bottom: 18px;
                z-index: 900;
                width: 54px;
                height: 54px;
                border-radius: 999px;
                background: #25D366;
                color: #ffffff;
                display: flex;
                align-items: center;
                justify-content: center;
                box-shadow: 0 8px 22px rgba(26, 17, 11, 0.25);
                text-decoration: none;
                transition: transform 0.2s ease, box-shadow 0.2s ease, bottom 0.2s ease;
            }
            .kr-wa-fab:hover {
                transform: translateY(-3px) scale(1.04);
                box-shadow: 0 12px 26px rgba(26, 17, 11, 0.32);
            }
            body:has(.kr-pwa-banner) .kr-wa-fab,
            body:has(.toast.show) .kr-wa-fab {
                bottom: 86px;
            }
            @media (max-width: 640px) {
                .kr-wa-fab {
                    width: 48px;
                    height: 48px;
                    right: 14px;
                    bottom: 14px;
                }
                body:has(.kr-pwa-banner) .kr-wa-fab,
                body:has(.toast.show) .kr-wa-fab {
                    bottom: 82px;
                }
            }
        `;
        document.head.appendChild(fabStyle);

        const wa = document.createElement('a');
        wa.id = 'kr-wa-fab';
        wa.className = 'kr-wa-fab';
        wa.href = 'https://wa.me/917019163991?text=' + encodeURIComponent('Hello KR IT SOLUTIONS, I need help with CCTV cameras / installation.');
        wa.target = '_blank';
        wa.rel = 'noopener noreferrer';
        wa.setAttribute('aria-label', 'Chat with KR IT SOLUTIONS on WhatsApp');
        wa.title = 'Chat on WhatsApp (+91 7019163991)';
        wa.innerHTML = '<svg width="28" height="28" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M20.52 3.48A11.86 11.86 0 0 0 12.06 0C5.49 0 .14 5.35.14 11.92c0 2.1.55 4.16 1.59 5.97L0 24l6.28-1.65a11.9 11.9 0 0 0 5.78 1.47h.01c6.57 0 11.92-5.35 11.92-11.92 0-3.18-1.24-6.17-3.47-8.42Zm-8.46 18.33h-.01a9.89 9.89 0 0 1-5.04-1.38l-.36-.21-3.73.98 1-3.64-.24-.37a9.89 9.89 0 0 1-1.52-5.27c0-5.46 4.44-9.9 9.9-9.9 2.64 0 5.13 1.03 7 2.9a9.83 9.83 0 0 1 2.9 7c0 5.46-4.44 9.89-9.9 9.89Zm5.43-7.42c-.3-.15-1.76-.87-2.03-.97-.27-.1-.47-.15-.67.15-.2.3-.77.97-.94 1.17-.17.2-.35.22-.65.07-.3-.15-1.26-.46-2.4-1.48-.89-.79-1.49-1.77-1.66-2.07-.17-.3-.02-.46.13-.61.13-.13.3-.35.45-.52.15-.17.2-.3.3-.5.1-.2.05-.37-.02-.52-.07-.15-.67-1.62-.92-2.22-.24-.58-.49-.5-.67-.51h-.57c-.2 0-.52.07-.79.37-.27.3-1.04 1.02-1.04 2.48 0 1.46 1.07 2.88 1.22 3.08.15.2 2.1 3.2 5.08 4.49.71.31 1.26.49 1.69.62.71.23 1.36.2 1.87.12.57-.09 1.76-.72 2.01-1.41.25-.7.25-1.29.17-1.41-.07-.12-.27-.2-.57-.35Z"/></svg>';
        document.body.appendChild(wa);
    });
})();
