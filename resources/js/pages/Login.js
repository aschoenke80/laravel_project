import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';

export default function Login() {
    const navigate = useNavigate();
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [error, setError] = useState('');

    const handleSubmit = (e) => {
        e.preventDefault();
        setError('');
        // Only allow the specific admin credentials
        if (email === 'aschoenke80@gmail.com' && password === '12345') {
            const profile = { name: 'Admin', email, role: 'admin' };
            try {
                localStorage.setItem('angelo_profile_v1', JSON.stringify(profile));
                window.dispatchEvent(new Event('angelo:storage-updated'));
            } catch (e) {
                // ignore
            }
            navigate('/dashboard', { replace: true });
            return;
        }

        setError('Invalid email or password');
    };

    return (
        <div className="d-flex align-items-center justify-content-center" style={{ minHeight: '100vh' }}>
            <div className="card p-4" style={{ width: 420 }}>
                <div className="text-center mb-3">
                    <div className="rounded-circle bg-dark text-white d-inline-flex align-items-center justify-content-center" style={{ width: 48, height: 48 }}>
                        <svg xmlns="http://www.w3.org/2000/svg" width="22" height="22" viewBox="0 0 24 24" fill="none"><path d="M12 12c2.761 0 5-2.239 5-5s-2.239-5-5-5-5 2.239-5 5 2.239 5 5 5zm0 2c-3.866 0-7 2.686-7 6v2h14v-2c0-3.314-3.134-6-7-6z" fill="#fff"/></svg>
                    </div>
                    <h5 className="mt-2 mb-0">NeyoLMS</h5>
                    <div className="small text-muted">Admin Access</div>
                </div>

                <form onSubmit={handleSubmit}>
                    <div className="mb-2">
                        <label className="form-label small">Email</label>
                        <input className="form-control" value={email} onChange={e => setEmail(e.target.value)} placeholder="Enter your email" />
                    </div>
                    <div className="mb-3">
                        <label className="form-label small">Password</label>
                        <input type="password" className="form-control" value={password} onChange={e => setPassword(e.target.value)} placeholder="Enter your password" />
                    </div>

                    {error && <div className="alert alert-danger small py-2">{error}</div>}

                    <div className="d-grid">
                        <button className="btn btn-dark">Sign In</button>
                    </div>
                </form>
            </div>
        </div>
    );
}
