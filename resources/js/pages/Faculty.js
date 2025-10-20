import React, { useEffect, useMemo, useState } from 'react';

const STORAGE_KEY = 'angelo_faculty_v1';

function readFaculty() {
    try {
        const raw = localStorage.getItem(STORAGE_KEY);
        if (!raw) return [];
        return JSON.parse(raw);
    } catch (err) {
        console.warn('readFaculty', err);
        return [];
    }
}

function writeFaculty(list) {
    try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(list));
        try {
            window.dispatchEvent(new CustomEvent('angelo:storage-updated', { detail: { key: STORAGE_KEY } }));
        } catch (err) {}
    } catch (err) {
        console.warn('writeFaculty', err);
    }
}

export default function Faculty() {
    const [faculty, setFaculty] = useState([]);
    const [showForm, setShowForm] = useState(false);
    const [editing, setEditing] = useState(null);
    const [form, setForm] = useState({ name: '', dept: '', title: '', specialization: '', email: '', phone: '', courses: 0, students: 0 });
    const [query, setQuery] = useState('');
    const [deptFilter, setDeptFilter] = useState('All Departments');
    const [showArchived, setShowArchived] = useState(false);

    function resetForm() {
        setEditing(null);
        setForm({ name: '', dept: '', title: '', specialization: '', email: '', phone: '', courses: 0, students: 0 });
        setShowForm(false);
    }

    useEffect(() => {
        const list = readFaculty();
        if (!list || !list.length) {
            const seed = [
                { id: 1, name: 'Dr. John Smith', dept: 'Computer Science', title: 'Professor', specialization: 'Artificial Intelligence', email: 'john.smith@university.edu', phone: '+1 (555) 123-4567', courses: 3, students: 89, status: 'active' },
                { id: 2, name: 'Dr. Sarah Wilson', dept: 'Computer Science', title: 'Associate Professor', specialization: 'Web Development', email: 'sarah.wilson@university.edu', phone: '+1 (555) 234-5678', courses: 2, students: 67, status: 'active' },
                { id: 3, name: 'Dr. Mike Johnson', dept: 'Mathematics', title: 'Professor', specialization: 'Statistics', email: 'mike.johnson@university.edu', phone: '+1 (555) 345-6789', courses: 4, students: 112, status: 'active' },
                { id: 4, name: 'Dr. Lisa Anderson', dept: 'Physics', title: 'Assistant Professor', specialization: 'Quantum Physics', email: 'lisa.anderson@university.edu', phone: '+1 (555) 456-7890', courses: 2, students: 45, status: 'active' },
                { id: 5, name: 'Dr. Old Member', dept: 'Chemistry', title: 'Professor', specialization: 'Organic Chemistry', email: 'old@university.edu', phone: '+1 (555) 000-0000', courses: 0, students: 0, status: 'archived' },
            ];
            writeFaculty(seed);
            setFaculty(seed);
        } else {
            setFaculty(list);
        }
    }, []);

    const departments = useMemo(() => {
        const map = {};
        faculty.forEach(f => map[f.dept] = true);
        return ['All Departments', ...Object.keys(map).sort()];
    }, [faculty]);

    const activeCount = faculty.filter(f => f.status !== 'archived').length;
    const archivedCount = faculty.filter(f => f.status === 'archived').length;
    const deptCount = new Set(faculty.map(f => f.dept)).size;
    const totalCourses = faculty.reduce((s, f) => s + Number(f.courses || 0), 0);

    const filtered = faculty.filter(f => {
        if (!showArchived && f.status === 'archived') return false;
        if (deptFilter !== 'All Departments' && f.dept !== deptFilter) return false;
        if (!query) return true;
        const q = query.trim().toLowerCase();
        return f.name.toLowerCase().includes(q) || (f.dept || '').toLowerCase().includes(q) || (f.specialization || '').toLowerCase().includes(q);
    });

    function openCreate() {
        setEditing(null);
        resetForm();
        setShowForm(true);
    }

    function openEdit(f) {
        setEditing(f);
        setForm({ name: f.name || '', dept: f.dept || '', title: f.title || '', specialization: f.specialization || '', email: f.email || '', phone: f.phone || '', courses: f.courses || 0, students: f.students || 0 });
        setShowForm(true);
    }

    function handleSave(e) {
        e.preventDefault();
        if (!form.name || !form.name.trim()) return alert('Name required');
        if (!form.dept || !form.dept.trim()) return alert('Department required');

        if (editing) {
            const updated = { ...editing, ...form };
            const list = faculty.map(f => (f.id === updated.id ? updated : f));
            writeFaculty(list);
            setFaculty(list);
            resetForm();
            return;
        }

        const newF = { id: Date.now(), ...form, status: 'active' };
        const list = [newF, ...faculty];
        writeFaculty(list);
        setFaculty(list);
        resetForm();
    }

    function handleDelete(id) {
        if (!confirm('Delete this faculty member?')) return;
        const list = faculty.filter(f => f.id !== id);
        writeFaculty(list);
        setFaculty(list);
    }

    function toggleArchive(f) {
        const updated = { ...f, status: f.status === 'archived' ? 'active' : 'archived' };
        const list = faculty.map(it => (it.id === f.id ? updated : it));
        writeFaculty(list);
        setFaculty(list);
    }

    return (
        <div className="container-fluid p-4">
            <div className="row">
                <div className="col">
                    <div className="card mb-3">
                        <div className="card-body">
                            <h4 className="mb-0">Faculty Management</h4>
                            <div className="small text-muted">Manage faculty members and their information</div>
                        </div>
                    </div>

                    <div className="row g-3 mb-3">
                        <div className="col-sm-6 col-md-3">
                            <div className="card p-3 h-100 border-light shadow-sm text-center">
                                <div className="small text-muted">Active Faculty</div>
                                <div className="h4 mb-0">{activeCount}</div>
                            </div>
                        </div>
                        <div className="col-sm-6 col-md-3">
                            <div className="card p-3 h-100 border-light shadow-sm text-center">
                                <div className="small text-muted">Departments</div>
                                <div className="h4 mb-0">{deptCount}</div>
                            </div>
                        </div>
                        <div className="col-sm-6 col-md-3">
                            <div className="card p-3 h-100 border-light shadow-sm text-center">
                                <div className="small text-muted">Total Courses</div>
                                <div className="h4 mb-0">{totalCourses}</div>
                            </div>
                        </div>
                        <div className="col-sm-6 col-md-3">
                            <div className="card p-3 h-100 border-light shadow-sm text-center">
                                <div className="small text-muted">Archived Faculty</div>
                                <div className="h4 mb-0">{archivedCount}</div>
                            </div>
                        </div>
                    </div>

                    <div className="d-flex align-items-center gap-2 mb-3">
                        <input className="form-control form-control-sm" placeholder="Search faculty..." value={query} onChange={e => setQuery(e.target.value)} style={{ minWidth: 260 }} />
                        <select className="form-select form-select-sm" value={deptFilter} onChange={e => setDeptFilter(e.target.value)} style={{ width: 220 }}>
                            {departments.map(d => <option key={d} value={d}>{d}</option>)}
                        </select>
                        <div className="ms-auto d-flex align-items-center gap-2">
                            <div className="form-check form-switch">
                                <input className="form-check-input" type="checkbox" id="showArchived" checked={showArchived} onChange={e => setShowArchived(e.target.checked)} />
                                <label className="form-check-label small" htmlFor="showArchived">Show Archived</label>
                            </div>
                            <button className="btn btn-dark btn-sm" onClick={openCreate}>+ Add Faculty</button>
                        </div>
                    </div>

                    {showForm && (
                        <div className="card mb-3">
                            <div className="card-body">
                                <form className="row g-2" onSubmit={handleSave}>
                                    <div className="col-md-4">
                                        <input className="form-control" placeholder="Full name" value={form.name} onChange={e => setForm(f => ({ ...f, name: e.target.value }))} />
                                    </div>
                                    <div className="col-md-3">
                                        <input className="form-control" placeholder="Department" value={form.dept} onChange={e => setForm(f => ({ ...f, dept: e.target.value }))} />
                                    </div>
                                    <div className="col-md-2">
                                        <input className="form-control" placeholder="Title" value={form.title} onChange={e => setForm(f => ({ ...f, title: e.target.value }))} />
                                    </div>
                                    <div className="col-md-3">
                                        <input className="form-control" placeholder="Specialization" value={form.specialization} onChange={e => setForm(f => ({ ...f, specialization: e.target.value }))} />
                                    </div>
                                    <div className="col-md-3">
                                        <input className="form-control" placeholder="Email" value={form.email} onChange={e => setForm(f => ({ ...f, email: e.target.value }))} />
                                    </div>
                                    <div className="col-md-3">
                                        <input className="form-control" placeholder="Phone" value={form.phone} onChange={e => setForm(f => ({ ...f, phone: e.target.value }))} />
                                    </div>
                                    <div className="col-md-2">
                                        <input type="number" className="form-control" placeholder="Courses" value={form.courses} onChange={e => setForm(f => ({ ...f, courses: Number(e.target.value) }))} />
                                    </div>
                                    <div className="col-md-2">
                                        <input type="number" className="form-control" placeholder="Students" value={form.students} onChange={e => setForm(f => ({ ...f, students: Number(e.target.value) }))} />
                                    </div>
                                    <div className="col-md-2 text-end">
                                        <button type="button" className="btn btn-secondary me-2" onClick={resetForm}>Cancel</button>
                                        <button className="btn btn-dark" type="submit">{editing ? 'Update' : 'Create'}</button>
                                    </div>
                                </form>
                            </div>
                        </div>
                    )}

                    <div className="card">
                        <div className="card-body">
                            <h6 className="mb-3">Active Faculty Members</h6>
                            <div className="small text-muted mb-3">{filtered.length} faculty members found</div>

                            <div className="list-group">
                                {filtered.map(f => (
                                    <div key={f.id} className="list-group-item d-flex justify-content-between align-items-center">
                                        <div className="d-flex align-items-start">
                                            <div style={{ width: 56, height: 56, borderRadius: 28, background: '#f1f3f5', display: 'flex', alignItems: 'center', justifyContent: 'center', marginRight: 12 }}>
                                                <div className="text-muted" style={{ fontWeight: 700 }}>{(f.name || '??').split(' ').map(n => n[0]).slice(0,3).join('').toUpperCase()}</div>
                                            </div>
                                            <div>
                                                <div className="d-flex align-items-center">
                                                    <strong className="me-2">{f.name}</strong>
                                                    {f.title && <span className="badge bg-light text-dark small me-2" style={{ borderRadius: 6 }}>{f.title}</span>}
                                                    <span className={`badge ${f.status === 'active' ? 'bg-success' : 'bg-secondary'} small`}>{f.status === 'active' ? 'active' : 'archived'}</span>
                                                </div>
                                                <div className="small text-muted">{f.dept}</div>
                                                <div className="small text-muted">Specialization: {f.specialization || '—'}</div>
                                                <div className="small text-muted mt-1">
                                                    {f.email && <span className="me-3"><i className="bi bi-envelope"></i> {f.email}</span>}
                                                    {f.phone && <span><i className="bi bi-telephone"></i> {f.phone}</span>}
                                                </div>
                                            </div>
                                        </div>

                                        <div className="text-end">
                                            <div className="small text-muted">{f.courses} courses</div>
                                            <div className="small text-muted">{f.students} students</div>
                                            <div className="mt-2">
                                                <button className="btn btn-sm btn-outline-secondary me-2" onClick={() => openEdit(f)}>Edit</button>
                                                <button className="btn btn-sm btn-outline-danger me-2" onClick={() => handleDelete(f.id)}>Delete</button>
                                                <button className="btn btn-sm btn-outline-primary" onClick={() => toggleArchive(f)}>{f.status === 'archived' ? 'Restore' : 'Archive'}</button>
                                            </div>
                                        </div>
                                    </div>
                                ))}
                                {filtered.length === 0 && <div className="text-muted small p-3">No faculty found.</div>}
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
}
