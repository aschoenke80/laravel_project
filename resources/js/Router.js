import React from 'react';
import { BrowserRouter, Routes, Route, Outlet } from 'react-router-dom';
import Sidebar from './components/Sidebar';
import Dashboard from './pages/Dashboard';
import Courses from './pages/Courses';
import Student from './pages/Student';
import Faculty from './pages/Faculty';
import Report from './pages/Report';
import MyProfile from './pages/MyProfile';
import Login from './pages/Login';
import Logout from './pages/Logout';

const Layout = () => (
    <div className="container-fluid p-4">
        <div className="row">
            <div className="col-auto pe-0"><Sidebar /></div>
            <div className="col">
                <Outlet />
            </div>
        </div>
    </div>
);

export default function Router() {
    return (
        <BrowserRouter>
            <Routes>
                <Route path="/login" element={<Login />} />
                <Route path="/logout" element={<Logout />} />
                <Route path="/" element={<Layout />}>
                    <Route index element={<Dashboard />} />
                    <Route path="dashboard" element={<Dashboard />} />
                    <Route path="courses" element={<Courses />} />
                    <Route path="students" element={<Student />} />
                    <Route path="faculty" element={<Faculty />} />
                    <Route path="reports" element={<Report />} />
                    <Route path="profile" element={<MyProfile />} />
                </Route>
            </Routes>
        </BrowserRouter>
    );
}
