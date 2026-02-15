import { useState, useEffect } from 'react';
import { Button, Container, Paper, Typography, Alert, Box, CircularProgress } from '@mui/material';
import NotificationsActiveIcon from '@mui/icons-material/NotificationsActive';
import SendIcon from '@mui/icons-material/Send';
import axios from 'axios';

const api = axios.create({
    baseURL: import.meta.env.VITE_API_URL
});

function App() {
    const [status, setStatus] = useState<string>('');
    const [isSubscribed, setIsSubscribed] = useState<boolean>(false);
    const [severity, setSeverity] = useState<'success' | 'error' | 'info'>('info');
    const [vapidPublicKey, setVapidPublicKey] = useState<string>('');
    const [loading, setLoading] = useState<boolean>(true);

    useEffect(() => {
        const initialize = async () => {
            try {
                const registration = await navigator.serviceWorker.getRegistration();

                if (registration) {
                    const subscription = await registration.pushManager.getSubscription();

                    if (subscription) {
                        await subscription.unsubscribe();

                        console.log('Unsubscribed from previous subscription');
                    }
                }

                const response = await api.get('/api/vapid-public-key');

                setVapidPublicKey(response.data.publicKey);
            } catch (error) {
                setStatus('Failed to initialize');
                setSeverity('error');

                console.error('Initialization error:', error);
            } finally {
                setLoading(false);
            }
        };

        initialize();
    }, []);

    const urlBase64ToUint8Array = (base64String: string): Uint8Array => {
        const padding = '='.repeat((4 - base64String.length % 4) % 4);

        const base64 = (base64String + padding)
            .replace(/-/g, '+')
            .replace(/_/g, '/');

        const rawData = window.atob(base64);

        const outputArray = new Uint8Array(rawData.length);

        for (let i = 0; i < rawData.length; ++i) {
            outputArray[i] = rawData.charCodeAt(i);
        }

        return outputArray;
    };

    const handleSubscribe = async (): Promise<void> => {
        try {
            const permission = await Notification.requestPermission();

            if (permission !== 'granted') {
                setStatus('Permission denied');
                setSeverity('error');

                return;
            }

            const registration = await navigator.serviceWorker.register('/service-worker.js');

            await navigator.serviceWorker.ready;

            const applicationServerKey = urlBase64ToUint8Array(vapidPublicKey);

            const subscription = await registration.pushManager.subscribe({
                userVisibleOnly: true,
                applicationServerKey: applicationServerKey.buffer as ArrayBuffer
            });

            const subscriptionJson = subscription.toJSON();

            await api.post('/api/subscribe', {
                endpoint: subscriptionJson.endpoint,
                keys: {
                    p256dh: subscriptionJson.keys?.p256dh,
                    auth: subscriptionJson.keys?.auth
                }
            });

            setStatus('Successfully subscribed to notifications!');
            setSeverity('success');
            setIsSubscribed(true);
        } catch (error) {
            setStatus(`Error: ${error instanceof Error ? error.message : 'Unknown error'}`);
            setSeverity('error');
        }
    };

    const handleSendTest = async (): Promise<void> => {
        try {
            await api.post('/api/send-test');

            setStatus('Test notification sent!');
            setSeverity('success');
        } catch (error) {
            setStatus(`Error: ${error instanceof Error ? error.message : 'Unknown error'}`);
            setSeverity('error');
        }
    };

    if (loading) {
        return (
            <Container maxWidth="sm" sx={{ mt: 8, display: 'flex', justifyContent: 'center' }}>
                <CircularProgress />
            </Container>
        );
    }

    return (
        <Container maxWidth="sm" sx={{ mt: 8 }}>
            <Paper elevation={3} sx={{ p: 4 }}>
                <Typography variant="h4" gutterBottom align="center">
                    OllyWP Demo
                </Typography>
                <Typography variant="body1" color="text.secondary" align="center" sx={{ mb: 4 }}>
                    Test web push notifications with OllyWP
                </Typography>

                <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
                    <Button
                        variant="contained"
                        size="large"
                        startIcon={<NotificationsActiveIcon />}
                        onClick={handleSubscribe}
                        disabled={isSubscribed || !vapidPublicKey}
                        fullWidth
                    >
                        {isSubscribed ? 'Subscribed' : 'Enable Notifications'}
                    </Button>

                    <Button
                        variant="outlined"
                        size="large"
                        startIcon={<SendIcon />}
                        onClick={handleSendTest}
                        disabled={!isSubscribed}
                        fullWidth
                    >
                        Send Test Notification
                    </Button>

                    {status && (
                        <Alert severity={severity} sx={{ mt: 2 }}>
                            {status}
                        </Alert>
                    )}
                </Box>
            </Paper>
        </Container>
    );
}

export default App;