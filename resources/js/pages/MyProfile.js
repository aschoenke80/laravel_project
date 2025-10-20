import React, { useEffect, useState } from 'react';

const STORAGE_KEY = 'angelo_profile_v1';

function readProfile() {
    try {
        const raw = localStorage.getItem(STORAGE_KEY);
        if (!raw) return null;
        return JSON.parse(raw);
    } catch (err) {
        console.warn('readProfile', err);
        return null;
    }
}

function writeProfile(obj) {
    try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(obj));
        try { window.dispatchEvent(new CustomEvent('angelo:storage-updated', { detail: { key: STORAGE_KEY } })); } catch (err) {}
    } catch (err) {
        console.warn('writeProfile', err);
    }
}

function deleteProfile() {
    try {
        localStorage.removeItem(STORAGE_KEY);
        try { window.dispatchEvent(new CustomEvent('angelo:storage-updated', { detail: { key: STORAGE_KEY } })); } catch (err) {}
    } catch (err) {
        console.warn('deleteProfile', err);
    }
}

export default function MyProfile() {
    const [profile, setProfile] = useState({ name: '', role: '', email: '' });
    const [editing, setEditing] = useState(false);
    const [form, setForm] = useState({ name: '', role: '', email: '' });

    useEffect(() => {
        let mounted = true;
        async function load() {
            // 1) try server-authenticated user endpoint
            try {
                const res = await fetch('/api/user');
                if (res.ok) {
                    const json = await res.json();
                    if (mounted && json) {
                        const u = { name: json.name || '', role: json.role || (json.is_admin ? 'Admin' : 'User'), email: json.email || '' };
                        setProfile(u);
                        setForm(u);
                        // keep local copy for offline
                        writeProfile(u);
                        return;
                    }
                }
            } catch (err) {
                // ignore - server may not expose /api/user
            }

            // 2) fall back to localStorage
            const p = readProfile();
            if (p) {
                setProfile(p);
                setForm(p);
            } else {
                const seed = { name: 'Dr. John Smith', role: 'Faculty', email: 'john.smith@example.com' };
                writeProfile(seed);
                setProfile(seed);
                setForm(seed);
            }
        }

        load();
        return () => { mounted = false; };
    }, []);

    function startEdit() {
        setForm(profile || { name: '', role: '', email: '' });
        setEditing(true);
    }

    function cancel() {
        setForm(profile || { name: '', role: '', email: '' });
        setEditing(false);
    }

    function handleSave(e) {
        e.preventDefault();
        const updated = { name: (form.name || '').trim(), role: (form.role || '').trim(), email: (form.email || '').trim() };
        writeProfile(updated);
        setProfile(updated);
        setEditing(false);

        // Best-effort: persist to server if endpoint exists
        (async () => {
            try {
                await fetch('/api/profile', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(updated) });
            } catch (err) {
                // ignore network errors
            }
        })();
    }

    function handleDelete() {
        if (!confirm('Delete profile data? This will reset your profile.')) return;
        deleteProfile();
        const empty = { name: '', role: '', email: '' };
        setProfile(empty);
        setForm(empty);
        setEditing(true);
        // best-effort: delete on server
        (async () => {
            try {
                await fetch('/api/profile', { method: 'DELETE' });
            } catch (err) {}
        })();
    }

    return (
        <div className="container-fluid p-4">
            <div className="row">
                <div className="col">
                    <div className="card">
                        <div className="card-body">
                            <h4>My Profile</h4>
                            <p className="text-muted small">Manage your profile information and preferences.</p>

                            <div className="mt-3">
                                {!editing ? (
                                    <>
                                        <div className="mb-2"><strong>Name:</strong> {profile.name || '-'}</div>
                                        <div className="mb-2"><strong>Role:</strong> {profile.role || '-'}</div>
                                        <div className="mb-2"><strong>Email:</strong> {profile.email || '-'}</div>
                                        <div className="d-flex gap-2 mt-2">
                                            <button className="btn btn-outline-primary" onClick={startEdit}>Edit Profile</button>
                                            <button className="btn btn-outline-danger" onClick={handleDelete}>Reset</button>
                                        </div>
                                    </>
                                ) : (
                                    <form onSubmit={handleSave} className="row g-3">
                                        <div className="col-md-6">
                                            <label className="form-label">Full name</label>
                                            <input className="form-control" value={form.name} onChange={e => setForm(f => ({ ...f, name: e.target.value }))} />
                                        </div>
                                        <div className="col-md-3">
                                            <label className="form-label">Role</label>
                                            <input className="form-control" value={form.role} onChange={e => setForm(f => ({ ...f, role: e.target.value }))} />
                                        </div>
                                        <div className="col-md-3">
                                            <label className="form-label">Email</label>
                                            <input className="form-control" value={form.email} onChange={e => setForm(f => ({ ...f, email: e.target.value }))} />
                                        </div>
                                        <div className="col-12 text-end">
                                            <button type="button" className="btn btn-secondary me-2" onClick={cancel}>Cancel</button>
                                            <button className="btn btn-dark" type="submit">Save Profile</button>
                                        </div>
                                    </form>
                                )}
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
}
