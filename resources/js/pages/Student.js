import React, { useEffect, useState, useMemo } from 'react';

const STORAGE_KEY = 'angelo_students_v1';

function readStudents() {
    try {
        const raw = localStorage.getItem(STORAGE_KEY);
        if (!raw) return [];
        return JSON.parse(raw);
    } catch (err) {
        console.warn('readStudents', err);
        return [];
    }
}

function writeStudents(list) {
    try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(list));
        try {
            window.dispatchEvent(new CustomEvent('angelo:storage-updated', { detail: { key: STORAGE_KEY } }));
        } catch (err) {
            // ignore
        }
    } catch (err) {
        console.warn('writeStudents', err);
    }
}

export default function Student() {
    const [students, setStudents] = useState([]);
    const [query, setQuery] = useState('');
    const [showForm, setShowForm] = useState(false);
    const [editing, setEditing] = useState(null);
    const [saving, setSaving] = useState(false);
    const [form, setForm] = useState({ name: '', major: '' });
    const [viewStudent, setViewStudent] = useState(null);

    useEffect(() => {
        const list = readStudents();
        if (!list || !list.length) {
            const seed = [
                { id: 1, idNumber: '2025001', name: 'Alice Johnson', major: 'Computer Science' },
                { id: 2, idNumber: '2025002', name: 'Bob Smith', major: 'Biology' },
                { id: 3, idNumber: '2025003', name: 'Carlos Ruiz', major: 'Mathematics' },
            ];
            writeStudents(seed);
            setStudents(seed);
        } else {
            setStudents(list);
        }
    }, []);

    const filtered = useMemo(() => {
        if (!query) return students;
        const q = query.trim().toLowerCase();
        // If query is mostly digits, match idNumber prefix; otherwise search name substring
        const isDigits = /^\d+$/.test(q);
        if (isDigits) {
            return students.filter(s => String(s.idNumber || '').toLowerCase().startsWith(q));
        }
        return students.filter(s => s.name.toLowerCase().includes(q));
    }, [students, query]);

    function openCreate() {
        setEditing(null);
        setForm({ idNumber: '', name: '', major: '' });
        setShowForm(true);
    }

    function openEdit(s) {
        setEditing(s);
        setForm({ idNumber: s.idNumber || '', name: s.name, major: s.major });
        setShowForm(true);
    }

    function openView(s) {
        setViewStudent(s);
    }

    function closeView() {
        setViewStudent(null);
    }

    function handlePhotoFile(file, student) {
        return new Promise((resolve, reject) => {
            const reader = new FileReader();
            reader.onload = () => resolve(reader.result);
            reader.onerror = reject;
            reader.readAsDataURL(file);
        });
    }

    async function handlePhotoUpload(e, student) {
        const file = e.target.files && e.target.files[0];
        if (!file) return;
        try {
            const dataUrl = await handlePhotoFile(file, student);
            const updated = { ...student, photo: dataUrl };
            const list = students.map(s => (s.id === updated.id ? updated : s));
            writeStudents(list);
            setStudents(list);
            setViewStudent(updated);
            // attempt API upload (best-effort)
            fetch(`/api/students/${updated.id}/photo`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ photo: dataUrl }) }).catch(() => {});
        } catch (err) {
            console.warn('photo upload', err);
            alert('Failed to read photo file');
        }
    }

    async function handleSave(e) {
        e.preventDefault();
        if (!form.name || !form.name.trim()) return alert('Name required');
        if (!form.idNumber || !String(form.idNumber).trim()) return alert('ID Number required');
        setSaving(true);
        try {
            if (editing) {
                const updated = { ...editing, idNumber: String(form.idNumber).trim(), name: form.name.trim(), major: form.major };
                const list = students.map(s => (s.id === updated.id ? updated : s));
                writeStudents(list);
                setStudents(list);
                // attempt API update
                fetch(`/api/students/${updated.id}`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(updated) }).catch(() => {});
            } else {
                const newStudent = { id: Date.now(), idNumber: String(form.idNumber).trim(), name: form.name.trim(), major: form.major };
                const list = [newStudent, ...students];
                writeStudents(list);
                setStudents(list);
                // attempt API create
                fetch('/api/students', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(newStudent) }).catch(() => {});
            }
        } catch (err) {
            console.warn('save student', err);
        } finally {
            setSaving(false);
            setShowForm(false);
            setEditing(null);
        }
    }

    async function handleDelete(id) {
        if (!confirm('Delete this student?')) return;
        try {
            const list = students.filter(s => s.id !== id);
            writeStudents(list);
            setStudents(list);
            // attempt API delete
            fetch(`/api/students/${id}`, { method: 'DELETE' }).catch(() => {});
        } catch (err) {
            console.warn('delete student', err);
        }
    }

    return (
        <div className="container-fluid p-4">
            <div className="row">
                <div className="col">
                    <div className="card">
                        <div className="card-body">
                            <div className="d-flex justify-content-between align-items-center mb-3">
                                <div>
                                    <h4 className="mb-0">Students</h4>
                                    <div className="small text-muted">Manage student records and enrollment.</div>
                                </div>
                                <div className="d-flex gap-2 align-items-center">
                                    <input value={query} onChange={e => setQuery(e.target.value)} placeholder="Search by name..." className="form-control form-control-sm" style={{ minWidth: 220 }} />
                                    <button className="btn btn-dark btn-sm" onClick={openCreate}>+ Create</button>
                                </div>
                            </div>

                            {showForm && (
                                <div className="card mb-3">
                                    <div className="card-body">
                                        <form onSubmit={handleSave} className="row g-2">
                                            <div className="col-md-3">
                                                <input className="form-control" placeholder="ID Number" value={form.idNumber} onChange={e => setForm(f => ({ ...f, idNumber: e.target.value }))} />
                                            </div>
                                            <div className="col-md-5">
                                                <input className="form-control" placeholder="Full name" value={form.name} onChange={e => setForm(f => ({ ...f, name: e.target.value }))} />
                                            </div>
                                            <div className="col-md-3">
                                                <input className="form-control" placeholder="Major" value={form.major} onChange={e => setForm(f => ({ ...f, major: e.target.value }))} />
                                            </div>
                                            <div className="col-md-1 text-end">
                                                <button type="button" className="btn btn-secondary me-2" onClick={() => { setShowForm(false); setEditing(null); }}>Cancel</button>
                                                <button className="btn btn-dark" type="submit" disabled={saving}>{saving ? 'Saving...' : (editing ? 'Update' : 'Create')}</button>
                                            </div>
                                        </form>
                                    </div>
                                </div>
                            )}

                            <div className="list-group mt-3">
                                {filtered.length === 0 && <div className="text-muted small">No students found.</div>}
                                {filtered.map(s => (
                                    <div key={s.id} className="list-group-item d-flex justify-content-between align-items-center">
                                        <div>
                                            <strong>{s.name} <small className="text-muted">({s.idNumber})</small></strong>
                                            <div className="small text-muted">{s.major}</div>
                                        </div>
                                        <div>
                                            <button className="btn btn-sm btn-outline-primary me-2" onClick={() => openView(s)}>View</button>
                                            <button className="btn btn-sm btn-outline-secondary me-2" onClick={() => openEdit(s)}>Edit</button>
                                            <button className="btn btn-sm btn-outline-danger" onClick={() => handleDelete(s.id)}>Delete</button>
                                        </div>
                                    </div>
                                ))}
                            </div>
                            
                            {/* View modal */}
                            {viewStudent && (
                                <div className="position-fixed top-0 start-0 w-100 h-100 d-flex align-items-center justify-content-center" style={{ background: 'rgba(0,0,0,0.4)', zIndex: 2000 }} onClick={closeView}>
                                    <div className="card p-3" style={{ width: 640 }} onClick={e => e.stopPropagation()}>
                                        <div className="d-flex align-items-start">
                                            <div style={{ width: 140 }} className="me-3 text-center">
                                                {viewStudent.photo ? (
                                                    <img src={viewStudent.photo} alt="student" style={{ width: 120, height: 120, objectFit: 'cover', borderRadius: 8 }} />
                                                ) : (
                                                    <div style={{ width: 120, height: 120, background: '#f1f3f5', borderRadius: 8 }} className="d-flex align-items-center justify-content-center text-muted">No Photo</div>
                                                )}
                                                <div className="mt-2 small text-muted">Upload Photo</div>
                                                <input type="file" accept="image/*" className="form-control form-control-sm mt-1" onChange={e => handlePhotoUpload(e, viewStudent)} />
                                            </div>

                                            <div className="flex-grow-1">
                                                <h5 className="mb-1">{viewStudent.name}</h5>
                                                <div className="small text-muted mb-2">ID: {viewStudent.idNumber}</div>
                                                <div className="mb-2"><strong>Major:</strong> {viewStudent.major || '—'}</div>
                                                {viewStudent.email && <div className="mb-2"><strong>Email:</strong> {viewStudent.email}</div>}
                                                {viewStudent.phone && <div className="mb-2"><strong>Phone:</strong> {viewStudent.phone}</div>}
                                                <div className="mt-3">
                                                    <button className="btn btn-secondary me-2" onClick={() => { closeView(); openEdit(viewStudent); }}>Edit</button>
                                                    <button className="btn btn-outline-secondary" onClick={closeView}>Close</button>
                                                </div>
                                            </div>
                                        </div>
                                    </div>
                                </div>
                            )}
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
}
