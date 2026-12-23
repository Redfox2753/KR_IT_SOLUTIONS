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
})();
