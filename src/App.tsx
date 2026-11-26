import type { ReactNode } from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AppProvider } from './context/AppContext';
import { AuthProvider, useAuth } from './context/AuthContext';
import { ThemeProvider } from './context/ThemeContext';
import { ToastProvider } from './context/ToastContext';
import AppLayout from './components/layout/AppLayout';
import Login from './pages/Login';
import Dashboard from './pages/Dashboard';
import ComplainantDashboard from './pages/ComplainantDashboard';
import WorkerDashboard from './pages/WorkerDashboard';
import AdminWorkers from './pages/AdminWorkers';
import NewReport from './pages/NewReport';
import Reports from './pages/Reports';
import WorkOrders from './pages/WorkOrders';
import Duplicates from './pages/Duplicates';
import Verification from './pages/Verification';
import Analytics from './pages/Analytics';
import FeedbackPage from './pages/Feedback';
import SettingsPage from './pages/Settings';
import type { UserRole } from './types';

function ProtectedRoute({ allowedRoles, children }: { allowedRoles?: UserRole[]; children: ReactNode }) {
  const { currentUser } = useAuth();
  if (!currentUser) {
    return <Navigate to="/login" replace />;
  }
  if (allowedRoles && !allowedRoles.includes(currentUser.role)) {
    return <Navigate to="/" replace />;
  }
  return <>{children}</>;
}

function RoleHomeDashboard() {
  const { currentUser } = useAuth();
  if (!currentUser) return <Navigate to="/login" replace />;
  if (currentUser.role === 'admin') return <Dashboard />;
  if (currentUser.role === 'worker') return <WorkerDashboard />;
  return <ComplainantDashboard />;
}

function LoginGuard() {
  const { currentUser } = useAuth();
  if (currentUser) return <Navigate to="/" replace />;
  return <Login />;
}

export default function App() {
  return (
    <BrowserRouter>
      <AppProvider>
        <AuthProvider>
          <ThemeProvider>
            <ToastProvider>
              <Routes>
                <Route path="/login" element={<LoginGuard />} />
                <Route
                  element={
                    <ProtectedRoute>
                      <AppLayout />
                    </ProtectedRoute>
                  }
                >
                  <Route path="/" element={<RoleHomeDashboard />} />

                  {/* Student, Teacher, Admin complaint submission */}
                  <Route
                    path="/new-report"
                    element={
                      <ProtectedRoute allowedRoles={['student', 'teacher', 'admin']}>
                        <NewReport />
                      </ProtectedRoute>
                    }
                  />

                  {/* Student & Teacher own complaints */}
                  <Route
                    path="/my-complaints"
                    element={
                      <ProtectedRoute allowedRoles={['student', 'teacher']}>
                        <ComplainantDashboard listOnly />
                      </ProtectedRoute>
                    }
                  />

                  {/* Worker tasks */}
                  <Route
                    path="/worker-tasks"
                    element={
                      <ProtectedRoute allowedRoles={['worker']}>
                        <WorkerDashboard tasksOnly />
                      </ProtectedRoute>
                    }
                  />

                  {/* Student, Teacher, Admin feedback */}
                  <Route
                    path="/feedback"
                    element={
                      <ProtectedRoute allowedRoles={['student', 'teacher', 'admin']}>
                        <FeedbackPage />
                      </ProtectedRoute>
                    }
                  />

                  {/* Admin-only oversight routes */}
                  <Route
                    path="/reports"
                    element={
                      <ProtectedRoute allowedRoles={['admin']}>
                        <Reports />
                      </ProtectedRoute>
                    }
                  />
                  <Route
                    path="/reports/:id"
                    element={
                      <ProtectedRoute allowedRoles={['admin']}>
                        <Reports />
                      </ProtectedRoute>
                    }
                  />
                  <Route
                    path="/work-orders"
                    element={
                      <ProtectedRoute allowedRoles={['admin']}>
                        <WorkOrders />
                      </ProtectedRoute>
                    }
                  />
                  <Route
                    path="/work-orders/:id"
                    element={
                      <ProtectedRoute allowedRoles={['admin']}>
                        <WorkOrders />
                      </ProtectedRoute>
                    }
                  />
                  <Route
                    path="/workers"
                    element={
                      <ProtectedRoute allowedRoles={['admin']}>
                        <AdminWorkers />
                      </ProtectedRoute>
                    }
                  />
                  <Route
                    path="/duplicates"
                    element={
                      <ProtectedRoute allowedRoles={['admin']}>
                        <Duplicates />
                      </ProtectedRoute>
                    }
                  />
                  <Route
                    path="/verification"
                    element={
                      <ProtectedRoute allowedRoles={['admin']}>
                        <Verification />
                      </ProtectedRoute>
                    }
                  />
                  <Route
                    path="/analytics"
                    element={
                      <ProtectedRoute allowedRoles={['admin']}>
                        <Analytics />
                      </ProtectedRoute>
                    }
                  />
                  <Route
                    path="/settings"
                    element={
                      <ProtectedRoute allowedRoles={['admin']}>
                        <SettingsPage />
                      </ProtectedRoute>
                    }
                  />
                </Route>
                <Route path="*" element={<Navigate to="/" replace />} />
              </Routes>
            </ToastProvider>
          </ThemeProvider>
        </AuthProvider>
      </AppProvider>
    </BrowserRouter>
  );
}
