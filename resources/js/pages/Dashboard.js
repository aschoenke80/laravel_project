import React, { useEffect, useState } from 'react';

const StatCard = ({ label, value }) => (
    <div className="col col-sm-6 col-md-3">
        <div className="card p-3 h-100 border-light shadow-sm">
            <div className="card-body">
                <h6 className="text-uppercase text-muted mb-2" style={{ fontSize: 12 }}>{label}</h6>
                <h3 className="mb-0" style={{ fontWeight: 600 }}>{value}</h3>
            </div>
        </div>
    </div>
);

const BarChart = ({ labels, values }) => {
    // Darker bar chart using SVG - easier to read on white background
    // Use a fixed maximum corresponding to the max students allowed in a course
    const MAX_STUDENTS = 30;
    const max = MAX_STUDENTS;
    const width = 600;
    const height = 220;
    const gap = 22;
    const barWidth = Math.floor((width - 60 - gap * (values.length - 1)) / values.length);
    // ticks for left axis (0..max). Use smaller step so labels are clearer up to 30.
    const ticks = [0, 5, 10, 15, 20, 25, 30];

    return (
        <svg width="100%" viewBox={`0 0 ${width} ${height}`} preserveAspectRatio="xMidYMid meet">
            {/* left axis labels and grid lines */}
            {ticks.map((t, i) => {
                const y = 20 + (1 - t / max) * (height - 60);
                return (
                    <g key={i}>
                        <line x1={30} x2={width - 10} y1={y} y2={y} stroke="#f1f3f5" strokeWidth="1" />
                        <text x={18} y={y + 4} fontSize="11" fill="#9aa0a6" textAnchor="end">{t}</text>
                    </g>
                );
            })}

            {values.map((vRaw, i) => {
                const v = Number(vRaw) || 0;
                // Clamp value to the visual maximum so the chart always scales 0..50
                const barHeight = Math.max((Math.min(v, max) / max) * (height - 80), v > 0 ? 6 : 0);
                const x = 30 + i * (barWidth + gap);
                const y = height - barHeight - 30;
                return (
                    <g key={i}>
                        <rect x={x} y={y} width={barWidth} height={barHeight} fill="#111" rx="3" />
                        {/* numeric value above bar */}
                        <text x={x + barWidth / 2} y={y - 6} fontSize="11" fill="#333" textAnchor="middle">{v}</text>
                        {/* rotated label */}
                        <text x={x + barWidth / 2} y={height - 8} fontSize="11" fill="#666" textAnchor="middle" transform={`rotate(-40 ${x + barWidth / 2} ${height - 8})`}>{labels[i]}</text>
                    </g>
                );
            })}
        </svg>
    );
};

const PieChart = ({ items }) => {
    // Donut chart with legend
    const total = items.reduce((s, it) => s + it.value, 0) || 1;
    const radius = 52;
    const circumference = 2 * Math.PI * radius;
    let offset = 0;

    return (
        <div className="d-flex align-items-center">
            <svg width="140" height="140" viewBox="0 0 140 140">
                <g transform="translate(70,70)">
                    {items.map((it, i) => {
                        const portion = it.value / total;
                        const dash = portion * circumference;
                        const circle = (
                            <circle key={i}
                                r={radius}
                                cx={0} cy={0}
                                fill="transparent"
                                stroke={it.color || ['#7c4dff','#56ccf2','#ff8a65','#66bb6a','#ffcc80'][i % 5]}
                                strokeWidth={28}
                                strokeDasharray={`${dash} ${circumference - dash}`}
                                strokeDashoffset={-offset}
                                transform="rotate(-90)"
                            />
                        );
                        offset += dash;
                        return circle;
                    })}
                    <circle r={30} fill="#fff" cx={0} cy={0} />
                </g>
            </svg>

            <ul className="list-unstyled ms-3 mb-0">
                {items.map((it, i) => (
                    <li key={i} className="small mb-2 d-flex align-items-center">
                        <span style={{ width: 10, height: 10, background: it.color || ['#7c4dff','#56ccf2','#ff8a65','#66bb6a','#ffcc80'][i % 5], display: 'inline-block', borderRadius: 4, marginRight: 8 }}></span>
                        <span style={{ color: '#666' }}>{it.label}:</span>
                        <span className="ms-2" style={{ color: it.color || '#000' }}>{it.value}</span>
                    </li>
                ))}
            </ul>
        </div>
    );
};

const ProgressRow = ({ title, students, percent }) => (
    <div className="card mb-3">
        <div className="card-body">
            <div className="d-flex justify-content-between">
                <div>
                    <strong>{title}</strong>
                    <div className="text-muted small">Course Progress</div>
                </div>
                <div className="text-right">
                    <div className="small text-muted">{students} students</div>
                    <div className="small text-muted">{percent}%</div>
                </div>
            </div>

            <div className="progress mt-2" style={{ height: 8 }}>
                <div className="progress-bar bg-dark" role="progressbar" style={{ width: `${percent}%` }} aria-valuenow={percent} aria-valuemin="0" aria-valuemax="100"></div>
            </div>
        </div>
    </div>
);

export default function Dashboard() {
    const [studentCount, setStudentCount] = useState(0);
    const [courseCount, setCourseCount] = useState(0);
    const [facultyCount, setFacultyCount] = useState(0);
    const [studentsList, setStudentsList] = useState([]);
    const [coursesList, setCoursesList] = useState([]);
    const [facultyList, setFacultyList] = useState([]);
    const [enrollmentsList, setEnrollmentsList] = useState([]);
    // Derived data (prefer stored lists; fall back to mocks)
    const barLabels = coursesList.length ? coursesList.map(c => c.title || `Course ${c.id || ''}`) : ['React Basics', 'JavaScript', 'Web Dev', 'Database', 'Python'];
    // compute values from enrollments (authoritative) falling back to course.students or mocks
    const barValues = coursesList.length ? coursesList.map(c => {
        try {
            const cnt = enrollmentsList.filter(e => Number(e.courseId) === Number(c.id)).length;
            if (cnt > 0) return cnt;
        } catch (err) {}
        return Number(c.students || 0);
    }) : [45, 35, 55, 30, 40];

    const pieItems = facultyList.length ? (() => {
        const map = {};
        facultyList.forEach(f => {
            const dept = (f.dept || 'Other').trim();
            map[dept] = (map[dept] || 0) + 1;
        });
        const colors = ['#7c4dff','#56ccf2','#ff8a65','#66bb6a','#ffcc80','#9fa8da','#b2dfdb'];
        return Object.keys(map).map((dept, i) => ({ label: dept, value: map[dept], color: colors[i % colors.length] }));
    })() : [
        { label: 'Computer Science', value: 12, color: '#7c4dff' },
        { label: 'Biology', value: 7, color: '#56ccf2' },
        { label: 'Chemistry', value: 5, color: '#ff8a65' },
        { label: 'Physics', value: 6, color: '#ffcc80' },
        { label: 'Mathematics', value: 8, color: '#66bb6a' },
    ];

    const courses = coursesList.length ? coursesList.map(c => ({ title: c.title || 'Untitled', students: (enrollmentsList.filter(e => Number(e.courseId) === Number(c.id)).length || Number(c.students || 0)), percent: Number(c.percent || 0) })) : [
        { title: 'Introduction to React', students: 45, percent: 75 },
        { title: 'Advanced JavaScript', students: 38, percent: 60 },
        { title: 'Web Development', students: 52, percent: 85 },
    ];

    function readCountFromStorage(key) {
        try {
            const raw = localStorage.getItem(key);
            if (!raw) return 0;
            const arr = JSON.parse(raw);
            if (Array.isArray(arr)) return arr.length;
            return 0;
        } catch (err) {
            return 0;
        }
    }

    useEffect(() => {
        // initial counts
        setStudentCount(readCountFromStorage('angelo_students_v1'));
        setCourseCount(readCountFromStorage('angelo_courses_v1'));
        setFacultyCount(readCountFromStorage('angelo_faculty_v1'));
        try { setStudentsList(JSON.parse(localStorage.getItem('angelo_students_v1') || '[]')); } catch (err) { setStudentsList([]); }
        try { setCoursesList(JSON.parse(localStorage.getItem('angelo_courses_v1') || '[]')); } catch (err) { setCoursesList([]); }
    try { setFacultyList(JSON.parse(localStorage.getItem('angelo_faculty_v1') || '[]')); } catch (err) { setFacultyList([]); }
    try { setEnrollmentsList(JSON.parse(localStorage.getItem('angelo_enrollments_v1') || '[]')); } catch (err) { setEnrollmentsList([]); }

        // handler for storage events (other tabs)
        function onStorage(e) {
            if (!e) return;
            if (e.key === 'angelo_students_v1') {
                setStudentCount(readCountFromStorage('angelo_students_v1'));
                try { setStudentsList(JSON.parse(e.newValue || '[]')); } catch (err) { setStudentsList([]); }
            }
            if (e.key === 'angelo_courses_v1') {
                setCourseCount(readCountFromStorage('angelo_courses_v1'));
                try { setCoursesList(JSON.parse(e.newValue || '[]')); } catch (err) { setCoursesList([]); }
            }
            if (e.key === 'angelo_enrollments_v1') {
                try { setEnrollmentsList(JSON.parse(e.newValue || '[]')); } catch (err) { setEnrollmentsList([]); }
            }
            if (e.key === 'angelo_faculty_v1') {
                setFacultyCount(readCountFromStorage('angelo_faculty_v1'));
                try { setFacultyList(JSON.parse(e.newValue || '[]')); } catch (err) { setFacultyList([]); }
            }
        }

        // handler for same-window updates via custom event
        function onCustom(e) {
            const key = e && e.detail && e.detail.key;
            if (!key) return;
            if (key === 'angelo_students_v1') {
                setStudentCount(readCountFromStorage('angelo_students_v1'));
                try { setStudentsList(JSON.parse(localStorage.getItem('angelo_students_v1') || '[]')); } catch (err) { setStudentsList([]); }
            }
            if (key === 'angelo_courses_v1') {
                setCourseCount(readCountFromStorage('angelo_courses_v1'));
                try { setCoursesList(JSON.parse(localStorage.getItem('angelo_courses_v1') || '[]')); } catch (err) { setCoursesList([]); }
            }
            if (key === 'angelo_enrollments_v1') {
                try { setEnrollmentsList(JSON.parse(localStorage.getItem('angelo_enrollments_v1') || '[]')); } catch (err) { setEnrollmentsList([]); }
            }
            if (key === 'angelo_faculty_v1') {
                setFacultyCount(readCountFromStorage('angelo_faculty_v1'));
                try { setFacultyList(JSON.parse(localStorage.getItem('angelo_faculty_v1') || '[]')); } catch (err) { setFacultyList([]); }
            }
        }

        window.addEventListener('storage', onStorage);
        window.addEventListener('angelo:storage-updated', onCustom);

        return () => {
            window.removeEventListener('storage', onStorage);
            window.removeEventListener('angelo:storage-updated', onCustom);
        };
    }, []);

    return (
        <div className="container-fluid p-4">
            <div className="row">
                <div className="col">
                    <div className="row g-3 mb-3">
                        <StatCard label="Total Students" value={studentCount.toLocaleString()} />
                        <StatCard label="Total Faculty" value={facultyCount.toLocaleString()} />
                        <StatCard label="Active Courses" value={courseCount.toLocaleString()} />
                        <div className="col col-sm-6 col-md-3">
                            <div className="card p-3 h-100 border-light shadow-sm">
                                <div className="card-body text-end">
                                    <h6 className="text-uppercase text-muted mb-2" style={{ fontSize: 12 }}>This Semester</h6>
                                    <h3 className="mb-0">Year 2025</h3>
                                </div>
                            </div>
                        </div>
                    </div>

                    <div className="row">
                        <div className="col-lg-8 mb-4">
                            <div className="card h-100 shadow-sm">
                                <div className="card-body">
                                    <h5>Students per Course</h5>
                                    <p className="text-muted small">Enrollment numbers across active courses</p>
                                    <div style={{ width: '100%', overflow: 'auto' }}>
                                        <BarChart labels={barLabels} values={barValues} />
                                    </div>
                                </div>
                            </div>
                        </div>

                        <div className="col-lg-4 mb-4">
                            <div className="card h-100 shadow-sm">
                                <div className="card-body">
                                    <h5>Faculty per Department</h5>
                                    <p className="text-muted small">Distribution of faculty across departments</p>
                                    <PieChart items={pieItems} />
                                </div>
                            </div>
                        </div>
                    </div>

                    <div className="row">
                        <div className="col-12">
                            <div className="card shadow-sm">
                                <div className="card-body">
                                    <h5>Your Courses</h5>
                                    <p className="text-muted small">Course progress and student enrollment</p>
                                    {courses.map((c, i) => (
                                        <div key={i} className="mb-3">
                                            <div className="card border-0">
                                                <div className="card-body d-flex justify-content-between align-items-center">
                                                    <div>
                                                        <strong>{c.title}</strong>
                                                        <div className="small text-muted">Course Progress</div>
                                                    </div>
                                                    <div className="text-end small text-muted">
                                                        <div>{c.students} students</div>
                                                        <div>{c.percent}%</div>
                                                    </div>
                                                </div>
                                                <div className="progress" style={{ height: 10 }}>
                                                    <div className="progress-bar bg-dark" role="progressbar" style={{ width: `${c.percent}%` }} aria-valuenow={c.percent} aria-valuemin="0" aria-valuemax="100"></div>
                                                </div>
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
}
