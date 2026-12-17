import React from 'react';
import { useAuth } from '../contexts/AuthContext';
import { StudentDashboard } from './dashboards/StudentDashboard';
import { TeacherDashboard } from './dashboards/TeacherDashboard';
import { FacultyDashboard } from './dashboards/FacultyDashboard';
import { InvestorDashboard } from './dashboards/InvestorDashboard';
import { AdminDashboard } from './dashboards/AdminDashboard';

export function DashboardPage() {
  const { activeRole } = useAuth();

  switch (activeRole) {
    case 'teacher':
      return <TeacherDashboard />;
    case 'faculty':
      return <FacultyDashboard />;
    case 'investor':
      return <InvestorDashboard />;
    case 'admin':
      return <AdminDashboard />;
    case 'student':
    default:
      return <StudentDashboard />;
  }
}
