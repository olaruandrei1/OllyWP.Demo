self.addEventListener('push', event => {
    if (!event.data) {
        console.log('Push event has no data');

        return;
    }

    const data = event.data.json();

    const targetUrl = data.url || data.data?.url || '';

    event.waitUntil(
        self.registration.showNotification(data.title, {
            body: data.body,
            icon: data.icon,
            badge: data.badge,
            data: targetUrl,
            tag: data.tag,
            silent: data.silent || false
        }).then(() => {
            console.log('Notification shown with URL:', targetUrl);
        })
    );
});

self.addEventListener('notificationclick', event => {
    event.notification.close();

    const url = event.notification.data;

    if (url && url.length > 0) {
        event.waitUntil(
            clients.openWindow(url).then(windowClient => {
                console.log('Window opened:', windowClient);
            }).catch(err => {
                console.error('Error opening window:', err);
            })
        );
    } else {
        console.log('No valid URL found');
    }
});