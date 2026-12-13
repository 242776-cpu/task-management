import { useAuth } from '../../context/AuthContext';
import { DashboardPage } from '../../pages/DashboardPage';
import { TeamLeadDashboard } from '../../pages/team-lead/TeamLeadDashboard';
import { EmployeeKanbanDashboard } from '../../pages/employee/EmployeeKanbanDashboard';

export function RoleBasedHome() {
  const { user } = useAuth();
  
  if (user?.role === 'DEPARTMENT_HEAD') {
    return <TeamLeadDashboard />;
  }

  if (user?.role === 'EMPLOYEE') {
    return <EmployeeKanbanDashboard />;
  }
  
  // Default to admin dashboard for Admin
  return <DashboardPage />;
}
