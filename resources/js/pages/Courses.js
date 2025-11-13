import React, { useEffect, useState } from 'react';

const STORAGE_KEY = 'angelo_courses_v1';
const STUDENTS_KEY = 'angelo_students_v1';
const ENROLL_KEY = 'angelo_enrollments_v1';

const CourseCard = ({ course, onEdit, onDelete, onStudents }) => {
    const { title, students, weeks, percent, status } = course;
    return (
        <div className="col-md-6 col-lg-4 mb-4">
            <div className="card h-100 shadow-sm rounded-3">
                <div className="card-body d-flex flex-column">
                    <div className="d-flex justify-content-between align-items-start mb-3">
                        <div>
                            <h5 className="mb-1">{title}</h5>
                            <div className="small text-muted">
                                <span className="me-3"><i className="bi bi-people" /> {students}</span>
                                <span><i className="bi bi-clock" /> {weeks} weeks</span>
                            </div>
                        </div>
                        {status && (
                            <span className={`badge bg-${status === 'completed' ? 'secondary' : 'dark'}`}>{status}</span>
                        )}
                    </div>

                    <div className="small text-muted mb-2">Progress</div>
                    <div className="progress mb-3" style={{ height: 10 }}>
                        <div className="progress-bar bg-dark" role="progressbar" style={{ width: `${percent}%` }} aria-valuenow={percent} aria-valuemin="0" aria-valuemax="100"></div>
                    </div>

                    <div className="mt-auto d-flex gap-2">
                        <button className="btn btn-outline-primary btn-sm" onClick={() => onEdit(course)}>Manage</button>
                        <button className="btn btn-outline-secondary btn-sm flex-grow-1" onClick={() => onStudents && onStudents(course)}>Students</button>
                        <button className="btn btn-outline-danger btn-sm" onClick={() => onDelete(course.id)}>Delete</button>
                    </div>
                </div>
            </div>
        </div>
    );
};


function readStorage() {
    try {
        const raw = localStorage.getItem(STORAGE_KEY);
        if (!raw) return [];
        return JSON.parse(raw);
    } catch (err) {
        console.warn('readStorage', err);
        return [];
    }
}

function writeStorage(list) {
    try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(list));
        try {
            window.dispatchEvent(new CustomEvent('angelo:storage-updated', { detail: { key: STORAGE_KEY } }));
        } catch (err) {
            // ignore
        }
    } catch (err) {
        console.warn('writeStorage', err);
    }
}

function readEnrollments() {
    try {
        const raw = localStorage.getItem(ENROLL_KEY);
        if (!raw) return [];
        return JSON.parse(raw);
    } catch (err) {
        console.warn('readEnrollments', err);
        return [];
    }
}

function writeEnrollments(list) {
    try {
        localStorage.setItem(ENROLL_KEY, JSON.stringify(list));
        try {
            window.dispatchEvent(new CustomEvent('angelo:storage-updated', { detail: { key: ENROLL_KEY } }));
        } catch (err) {}
    } catch (err) {
        console.warn('writeEnrollments', err);
    }
}

function readStudentsRaw() {
    try {
        return JSON.parse(localStorage.getItem(STUDENTS_KEY) || '[]');
    } catch (err) {
        return [];
    }
}

export default function Courses() {
    const [courses, setCourses] = useState([]);
    const [enrollments, setEnrollments] = useState([]);
    const [viewCourse, setViewCourse] = useState(null);
    const [viewStudents, setViewStudents] = useState([]);
    const [allStudents, setAllStudents] = useState([]);
    const [selectedStudentId, setSelectedStudentId] = useState('');
    const [showForm, setShowForm] = useState(false);
    const [editing, setEditing] = useState(null); // course being edited or null
    const [saving, setSaving] = useState(false);
    const [form, setForm] = useState({ title: '', students: '', weeks: '', percent: 0, status: 'active' });
    const [errors, setErrors] = useState({});
    const [alert, setAlert] = useState(null);

    useEffect(() => {
        // load all students for enroll UI
        try { setAllStudents(readStudentsRaw()); } catch (err) { setAllStudents([]); }

        const list = readStorage();
        if (!list || !list.length) {
            const seed = [
                { id: 1, title: 'Introduction to React', students: 45, weeks: 8, percent: 75, status: 'active' },
                { id: 2, title: 'Advanced JavaScript', students: 38, weeks: 10, percent: 60, status: 'active' },
                { id: 3, title: 'Web Development Fundamentals', students: 52, weeks: 6, percent: 85, status: 'active' },
                { id: 4, title: 'Database Systems', students: 28, weeks: 12, percent: 100, status: 'completed' },
            ];
            writeStorage(seed);
            setCourses(seed);
            // seed enrollments if students exist
            try {
                const studs = readStudentsRaw();
                if (studs && studs.length) {
                    const en = [];
                    // assign first few students to courses round-robin
                    studs.forEach((s, idx) => {
                        const course = seed[idx % seed.length];
                        en.push({ courseId: course.id, studentId: s.id });
                    });
                    writeEnrollments(en);
                    setEnrollments(en);
                }
            } catch (err) {}
        } else {
            setCourses(list);
            // load enrollments
            try {
                const en = readEnrollments();
                setEnrollments(en);
            } catch (err) {}
        }
    }, []);

    function showStudents(course) {
        const studs = readStudentsRaw();
        const en = readEnrollments();
        const matched = en.filter(e => e.courseId === course.id).map(e => studs.find(s => s.id === e.studentId)).filter(Boolean);
        setViewCourse(course);
        setViewStudents(matched);
        // try to fetch from server if available
        fetch(`/api/courses/${course.id}/students`).then(res => {
            if (!res.ok) throw new Error('no api');
            return res.json();
        }).then(serverStudents => {
            if (Array.isArray(serverStudents)) {
                setViewStudents(serverStudents);
            }
        }).catch(() => {
            // ignore, local view remains
        });
        // refresh allStudents and reset select
        try { setAllStudents(readStudentsRaw()); } catch (err) { setAllStudents([]); }
        setSelectedStudentId('');
    }

    function closeStudentsView() {
        setViewCourse(null);
        setViewStudents([]);
    }

    function removeStudentFromCourse(studentId, courseId) {
        const en = readEnrollments().filter(e => !(e.courseId === courseId && e.studentId === studentId));
        writeEnrollments(en);
        setEnrollments(en);
        // update courses students count if present
        const updatedCourses = courses.map(c => c.id === courseId ? { ...c, students: Math.max(0, (c.students || 0) - 1) } : c);
        writeStorage(updatedCourses);
        setCourses(updatedCourses);
        // update view
        setViewStudents(vs => vs.filter(s => s.id !== studentId));

        // best-effort server call
        fetch(`/api/courses/${courseId}/students/${studentId}`, { method: 'DELETE' }).catch(() => {});
    }

    function addStudentToCourse(studentId, courseId) {
        if (!studentId) return alert('Select a student to add');
        const sid = Number(studentId);
        const existing = readEnrollments().some(e => e.courseId === courseId && e.studentId === sid);
        if (existing) return alert('Student already enrolled');
        const en = [{ courseId, studentId: sid }, ...readEnrollments()];
        writeEnrollments(en);
        setEnrollments(en);

        // increment course count
        const updatedCourses = courses.map(c => c.id === courseId ? { ...c, students: (Number(c.students) || 0) + 1 } : c);
        writeStorage(updatedCourses);
        setCourses(updatedCourses);

        // update viewStudents to include the new student
        const studs = readStudentsRaw();
        const added = studs.find(s => s.id === sid);
        if (added) setViewStudents(vs => [added, ...vs]);
        setSelectedStudentId('');

        // best-effort server call to attach
        fetch(`/api/courses/${courseId}/students`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ student_id: sid }) }).catch(() => {});
    }

    function validate() {
        const e = {};
        if (!form.title || form.title.trim().length < 3) e.title = 'Title is required (min 3 chars)';
        if (form.students === '' || isNaN(Number(form.students)) || Number(form.students) < 0) e.students = 'Students must be a number >= 0';
        if (form.weeks === '' || isNaN(Number(form.weeks)) || Number(form.weeks) <= 0) e.weeks = 'Weeks must be a number > 0';
        if (form.percent === '' || isNaN(Number(form.percent)) || Number(form.percent) < 0 || Number(form.percent) > 100) e.percent = 'Percent must be 0-100';
        return e;
    }

    async function handleCreate(e) {
        e.preventDefault();
        const eobj = validate();
        setErrors(eobj);
        if (Object.keys(eobj).length) return;

        const newCourse = {
            id: Date.now(),
            title: form.title.trim(),
            students: Number(form.students),
            weeks: Number(form.weeks),
            percent: Number(form.percent),
            status: form.status,
        };

        setSaving(true);
        try {
            // optimistic local persistence
            const list = [newCourse, ...courses];
            writeStorage(list);
            setCourses(list);

            // attempt API
            const res = await fetch('/api/courses', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(newCourse) });
            if (res.ok) {
                const data = await res.json();
                if (data && data.id) {
                    const updated = list.map(c => (c.id === newCourse.id ? { ...c, id: data.id } : c));
                    writeStorage(updated);
                    setCourses(updated);
                }
                setAlert({ type: 'success', message: 'Course created' });
            } else {
                setAlert({ type: 'warning', message: 'Created locally (server rejected)' });
            }
        } catch (err) {
            console.warn('create failed', err);
            setAlert({ type: 'warning', message: 'Created locally (no server)' });
        } finally {
            setSaving(false);
            setShowForm(false);
            setForm({ title: '', students: '', weeks: '', percent: 0, status: 'active' });
            setTimeout(() => setAlert(null), 3500);
        }
    }

    function openEdit(course) {
        setEditing(course);
        setForm({ title: course.title, students: course.students, weeks: course.weeks, percent: course.percent, status: course.status });
        setShowForm(true);
    }

    async function handleUpdate(e) {
        e.preventDefault();
        if (!editing) return;
        const eobj = validate();
        setErrors(eobj);
        if (Object.keys(eobj).length) return;

        const updated = { ...editing, title: form.title.trim(), students: Number(form.students), weeks: Number(form.weeks), percent: Number(form.percent), status: form.status };
        setSaving(true);
        try {
            const list = courses.map(c => (c.id === updated.id ? updated : c));
            writeStorage(list);
            setCourses(list);

            // attempt API update
            await fetch(`/api/courses/${updated.id}`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(updated) }).catch(() => {});
            setAlert({ type: 'success', message: 'Course updated' });
        } catch (err) {
            console.warn('update failed', err);
            setAlert({ type: 'warning', message: 'Updated locally (no server)' });
        } finally {
            setSaving(false);
            setShowForm(false);
            setEditing(null);
            setForm({ title: '', students: '', weeks: '', percent: 0, status: 'active' });
            setTimeout(() => setAlert(null), 3500);
        }
    }

    async function handleDelete(id) {
        if (!confirm('Delete this course?')) return;
        try {
            const list = courses.filter(c => c.id !== id);
            writeStorage(list);
            setCourses(list);
            // attempt API
            await fetch(`/api/courses/${id}`, { method: 'DELETE' }).catch(() => {});
            setAlert({ type: 'success', message: 'Course deleted' });
            setTimeout(() => setAlert(null), 2500);
        } catch (err) {
            console.warn('delete failed', err);
            setAlert({ type: 'warning', message: 'Deleted locally (no server)' });
        }
    }

    return (
        <div className="container-fluid p-4">
            <div className="d-flex justify-content-between align-items-center mb-4">
                <div>
                    <h4 className="mb-1">Your Courses</h4>
                    <div className="small text-muted">Manage your teaching courses</div>
                </div>
                <div>
                    <button className="btn btn-dark btn-sm" onClick={() => { setShowForm(s => !s); setEditing(null); }}>{showForm ? 'Cancel' : '+ Create Course'}</button>
                </div>
            </div>

            {alert && (
                <div className={`alert alert-${alert.type === 'success' ? 'success' : 'warning'} py-2`} role="alert">
                    {alert.message}
                </div>
            )}

            {showForm && (
                <div className="card mb-4">
                    <div className="card-body">
                        <form onSubmit={editing ? handleUpdate : handleCreate}>
                            <div className="row g-3">
                                <div className="col-md-6">
                                    <label className="form-label">Title</label>
                                    <input className={`form-control ${errors.title ? 'is-invalid' : ''}`} value={form.title} onChange={e => setForm(f => ({ ...f, title: e.target.value }))} />
                                    {errors.title && <div className="invalid-feedback">{errors.title}</div>}
                                </div>

                                <div className="col-md-2">
                                    <label className="form-label">Students</label>
                                    <input type="number" className={`form-control ${errors.students ? 'is-invalid' : ''}`} value={form.students} onChange={e => setForm(f => ({ ...f, students: e.target.value }))} />
                                    {errors.students && <div className="invalid-feedback">{errors.students}</div>}
                                </div>

                                <div className="col-md-2">
                                    <label className="form-label">Weeks</label>
                                    <input type="number" className={`form-control ${errors.weeks ? 'is-invalid' : ''}`} value={form.weeks} onChange={e => setForm(f => ({ ...f, weeks: e.target.value }))} />
                                    {errors.weeks && <div className="invalid-feedback">{errors.weeks}</div>}
                                </div>

                                <div className="col-md-2">
                                    <label className="form-label">Progress %</label>
                                    <input type="number" className={`form-control ${errors.percent ? 'is-invalid' : ''}`} value={form.percent} onChange={e => setForm(f => ({ ...f, percent: e.target.value }))} />
                                    {errors.percent && <div className="invalid-feedback">{errors.percent}</div>}
                                </div>

                                <div className="col-md-3">
                                    <label className="form-label">Status</label>
                                    <select className="form-select" value={form.status} onChange={e => setForm(f => ({ ...f, status: e.target.value }))}>
                                        <option value="active">Active</option>
                                        <option value="completed">Completed</option>
                                    </select>
                                </div>

                                <div className="col-12 text-end">
                                    <button className="btn btn-secondary me-2" type="button" onClick={() => { setShowForm(false); setErrors({}); setEditing(null); setForm({ title: '', students: '', weeks: '', percent: 0, status: 'active' }); }}>Cancel</button>
                                    <button className="btn btn-dark" type="submit" disabled={saving}>{saving ? 'Saving...' : (editing ? 'Update Course' : 'Create Course')}</button>
                                </div>
                            </div>
                        </form>
                    </div>
                </div>
            )}

            <div className="row">
                {courses.map(c => (
                    <CourseCard key={c.id} course={c} onEdit={openEdit} onDelete={handleDelete} onStudents={showStudents} />
                ))}
            </div>

            {/* Students view modal */}
            {viewCourse && (
                <div className="position-fixed top-0 start-0 w-100 h-100 d-flex align-items-center justify-content-center" style={{ background: 'rgba(0,0,0,0.4)', zIndex: 2000 }} onClick={closeStudentsView}>
                    <div className="card p-3" style={{ width: 720 }} onClick={e => e.stopPropagation()}>
                        <div className="d-flex justify-content-between align-items-center mb-2">
                            <div>
                                <h5 className="mb-0">Students in "{viewCourse.title}"</h5>
                                <div className="small text-muted">Enrolled students ({viewStudents.length})</div>
                            </div>
                            <div>
                                <button className="btn btn-secondary btn-sm" onClick={closeStudentsView}>Close</button>
                            </div>
                        </div>

                        {/* enroll controls */}
                        <div className="d-flex gap-2 align-items-center mb-2">
                            <select className="form-select form-select-sm" style={{ minWidth: 320 }} value={selectedStudentId} onChange={e => setSelectedStudentId(e.target.value)}>
                                <option value="">Select student to enroll</option>
                                {allStudents && allStudents.length > 0 && allStudents
                                    .filter(s => !enrollments.some(en => en.courseId === viewCourse.id && en.studentId === s.id))
                                    .map(s => (
                                        <option key={s.id} value={s.id}>{s.name} {s.idNumber ? `(${s.idNumber})` : ''}</option>
                                    ))}
                            </select>
                            <button className="btn btn-dark btn-sm" onClick={() => addStudentToCourse(selectedStudentId, viewCourse.id)}>Add</button>
                            <button className="btn btn-outline-secondary btn-sm" onClick={() => { window.location.href = '/students'; }}>Create</button>
                        </div>

                        <div className="list-group mt-2">
                            {viewStudents.length === 0 && <div className="text-muted small p-3">No students enrolled in this course.</div>}
                            {viewStudents.map(s => (
                                <div key={s.id} className="list-group-item d-flex justify-content-between align-items-center">
                                    <div>
                                        <strong>{s.name} <small className="text-muted">({s.idNumber})</small></strong>
                                        <div className="small text-muted">{s.major}</div>
                                    </div>
                                    <div>
                                        <button className="btn btn-sm btn-outline-danger" onClick={() => removeStudentFromCourse(s.id, viewCourse.id)}>Remove</button>
                                    </div>
                                </div>
                            ))}
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}
