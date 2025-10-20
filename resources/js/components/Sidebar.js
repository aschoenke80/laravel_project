import React, { useEffect, useState } from 'react';
import { NavLink } from 'react-router-dom';

const NavItem = ({ icon, label, to }) => (
    <NavLink to={to} className={({ isActive }) => `d-flex align-items-center px-3 py-2 mb-1 text-decoration-none ${isActive ? 'bg-light rounded text-dark' : 'text-muted'}`}>
        <span className="me-2" style={{ width: 20, display: 'inline-block' }} dangerouslySetInnerHTML={{ __html: icon }} />
        <span className="small">{label}</span>
    </NavLink>
);

export default function Sidebar() {
    const [profile, setProfile] = useState({ name: 'Guest', role: 'visitor' });

    const items = [
        { label: 'Dashboard', to: '/dashboard', icon: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg"><path d="M3 13h8V3H3v10zM3 21h8v-6H3v6zM13 21h8V11h-8v10zM13 3v6h8V3h-8z" fill="#111"/></svg>' },
    { label: 'Courses', to: '/courses', icon: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg"><path d="M3 6h18v2H3V6zm0 5h18v2H3v-2zm0 5h18v2H3v-2z" fill="#111"/></svg>' },
        { label: 'Students', to: '/students', icon: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg"><path d="M12 12c2.761 0 5-2.239 5-5s-2.239-5-5-5-5 2.239-5 5 2.239 5 5 5zm0 2c-3.866 0-7 2.686-7 6v2h14v-2c0-3.314-3.134-6-7-6z" fill="#111"/></svg>' },
        { label: 'Faculty', to: '/faculty', icon: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg"><path d="M12 12c2.209 0 4-1.792 4-4s-1.791-4-4-4-4 1.792-4 4 1.791 4 4 4zm0 2c-3.866 0-7 2.686-7 6v2h14v-2c0-3.314-3.134-6-7-6z" fill="#111"/></svg>' },
        { label: 'Reports', to: '/reports', icon: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg"><path d="M3 3h18v2H3V3zm0 4h12v2H3V7zm0 4h18v2H3v-2zm0 4h12v2H3v-2z" fill="#111"/></svg>' },
        { label: 'My Profile', to: '/profile', icon: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg"><path d="M12 12c2.761 0 5-2.239 5-5s-2.239-5-5-5-5 2.239-5 5 2.239 5 5 5zm0 2c-3.866 0-7 2.686-7 6v2h14v-2c0-3.314-3.134-6-7-6z" fill="#111"/></svg>' },
    ];

    useEffect(() => {
        const readProfile = async () => {
            // Try server first
            try {
                const res = await fetch('/api/user', { credentials: 'same-origin' });
                if (res && res.ok) {
                    const json = await res.json();
                    if (json && (json.name || json.email)) {
                        setProfile({ name: json.name || json.email || 'User', role: json.role || 'faculty' });
                        return;
                    }
                }
            } catch (e) {
                // ignore
            }

            // Fallback to localStorage
            try {
                const raw = localStorage.getItem('angelo_profile_v1');
                if (raw) {
                    const p = JSON.parse(raw);
                    setProfile({ name: p.name || p.fullName || 'User', role: p.role || 'faculty' });
                    return;
                }
            } catch (e) {
                // ignore
            }

            setProfile({ name: 'Guest', role: 'visitor' });
        };

        readProfile();

        const onStorage = (e) => {
            if (!e || e.key === 'angelo_profile_v1' || e.key === null) readProfile();
        };
        const onCustom = () => readProfile();

        window.addEventListener('storage', onStorage);
        window.addEventListener('angelo:storage-updated', onCustom);

        return () => {
            window.removeEventListener('storage', onStorage);
            window.removeEventListener('angelo:storage-updated', onCustom);
        };
    }, []);

    return (
        <div className="d-flex flex-column p-3" style={{ width: 220 }}>
            <div className="d-flex align-items-center mb-4">
                <div className="rounded-circle bg-secondary text-white d-flex align-items-center justify-content-center" style={{ width: 36, height: 36 }}>{(profile.name || 'G').slice(0,1).toUpperCase()}</div>
                <div className="ms-2">
                    <div className="small text-muted">{profile.name}</div>
                    <div className="small text-muted">{profile.role}</div>
                </div>
            </div>

            <nav className="flex-column">
                {items.map((it, i) => (
                    <NavItem key={i} icon={it.icon} label={it.label} to={it.to} />
                ))}
            </nav>

            <div className="mt-auto pt-3">
                <NavLink to="/logout" className="text-decoration-none text-muted small">Logout</NavLink>
            </div>
        </div>
    );
}
