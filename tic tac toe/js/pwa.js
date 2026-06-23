// ============================================
//   PWA REGISTRATION & INSTALL HANDLER
// ============================================

(function () {
    'use strict';

    let deferredPrompt = null;
    const installBanner = document.getElementById('install-banner');
    const installBtn    = document.getElementById('install-btn');
    const installClose  = document.getElementById('install-close');
    const offlineBanner = document.getElementById('offline-banner');

    // ==================
    //   REGISTER SERVICE WORKER
    // ==================
    if ('serviceWorker' in navigator) {
        window.addEventListener('load', () => {
            navigator.serviceWorker
                .register('./sw.js', { scope: './' })
                .then((registration) => {
                    console.log('✅ Service Worker registered! Scope:', registration.scope);

                    // Check for updates
                    registration.addEventListener('updatefound', () => {
                        const newWorker = registration.installing;
                        newWorker.addEventListener('statechange', () => {
                            if (newWorker.state === 'installed' && navigator.serviceWorker.controller) {
                                showUpdateNotification();
                            }
                        });
                    });
                })
                .catch((error) => {
                    console.error('❌ Service Worker registration failed:', error);
                });

            // Handle controller change (new SW activated)
            navigator.serviceWorker.addEventListener('controllerchange', () => {
                window.location.reload();
            });
        });
    } else {
        console.warn('⚠️ Service Workers not supported in this browser.');
    }

    // ==================
    //   INSTALL PROMPT
    // ==================
    window.addEventListener('beforeinstallprompt', (e) => {
        e.preventDefault();
        deferredPrompt = e;
        console.log('💾 Install prompt ready');

        // Show custom install banner after 3 seconds
        setTimeout(() => {
            showInstallBanner();
        }, 3000);
    });

    function showInstallBanner() {
        if (installBanner) {
            installBanner.classList.add('show');
        }
    }

    function hideInstallBanner() {
        if (installBanner) {
            installBanner.classList.remove('show');
        }
    }

    // Install button click
    if (installBtn) {
        installBtn.addEventListener('click', async () => {
            if (!deferredPrompt) return;

            deferredPrompt.prompt();

            const { outcome } = await deferredPrompt.userChoice;
            console.log('User choice:', outcome);

            if (outcome === 'accepted') {
                console.log('✅ App installed!');
                hideInstallBanner();
            }
            deferredPrompt = null;
        });
    }

    // Close install banner
    if (installClose) {
        installClose.addEventListener('click', () => {
            hideInstallBanner();
            deferredPrompt = null;
        });
    }

    // App installed event
    window.addEventListener('appinstalled', () => {
        console.log('🎉 PWA was installed successfully!');
        hideInstallBanner();
        deferredPrompt = null;
    });

    // ==================
    //   ONLINE / OFFLINE DETECTION
    // ==================
    function updateOnlineStatus() {
        if (!navigator.onLine) {
            if (offlineBanner) {
                offlineBanner.classList.add('show');
                setTimeout(() => {
                    offlineBanner.classList.remove('show');
                }, 5000);
            }
            console.log('📴 App is offline');
        } else {
            if (offlineBanner) {
                offlineBanner.classList.remove('show');
            }
            console.log('🌐 App is online');
        }
    }

    window.addEventListener('online', updateOnlineStatus);
    window.addEventListener('offline', updateOnlineStatus);

    // ==================
    //   UPDATE NOTIFICATION
    // ==================
    function showUpdateNotification() {
        const updateBanner = document.createElement('div');
        updateBanner.className = 'update-banner';
        updateBanner.innerHTML = `
            <span>🔄 New version available!</span>
            <button id="update-btn">Update Now</button>
        `;
        document.body.appendChild(updateBanner);
        setTimeout(() => updateBanner.classList.add('show'), 100);

        document.getElementById('update-btn').addEventListener('click', () => {
            if (navigator.serviceWorker.controller) {
                navigator.serviceWorker.controller.postMessage({ type: 'SKIP_WAITING' });
            }
        });
    }

})();