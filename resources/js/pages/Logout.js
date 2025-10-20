import React, { useEffect } from 'react';
import { useNavigate } from 'react-router-dom';

export default function Logout() {
    const navigate = useNavigate();

    useEffect(() => {
        const doLogout = async () => {
            // Clear local profile
            try {
                localStorage.removeItem('angelo_profile_v1');
                window.dispatchEvent(new Event('angelo:storage-updated'));
            } catch (e) {
                // ignore
            }

            // Best-effort notify server
            try {
                await fetch('/api/profile', { method: 'DELETE', credentials: 'same-origin' });
            } catch (e) {
                // ignore
            }

            navigate('/login', { replace: true });
        };

        doLogout();
    }, [navigate]);

    return (
        <div className="d-flex align-items-center justify-content-center" style={{ minHeight: '60vh' }}>
            <div className="text-center text-muted small">Signing out…</div>
        </div>
    );
}
