import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import './App.css';
import { AuthProvider, useAuth } from './context/AuthContext.jsx';
import AppLayout from './layout/AppLayout.jsx';
import LoginPage from './pages/LoginPage.jsx';
import RegisterPage from './pages/RegisterPage.jsx';
import OnboardingPage from './pages/OnboardingPage.jsx';
import UserDashboard from './pages/UserDashboard.jsx';
import AdminDashboard from './pages/AdminDashboard.jsx';
import AuthorityDashboard from './pages/AuthorityDashboard.jsx';
import ResourceRequestsPage from './pages/ResourceRequestsPage.jsx';
import NotificationsPage from './pages/NotificationsPage.jsx';
import AuditLogsPage from './pages/AuditLogsPage.jsx';
import SettingsPage from './pages/SettingsPage.jsx';
import FullScreenLoader from './components/FullScreenLoader.jsx';

function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <AppRoutes />
      </BrowserRouter>
    </AuthProvider>
  );
}

function AppRoutes() {
  const { isAuthenticated, user, isOnboardingPending, isAuthReady } = useAuth();

  if (!isAuthReady) {
    return <FullScreenLoader />;
  }

  return (
    <Routes>
      <Route
        path="/login"
        element={
          isAuthenticated ? <Navigate to={user ? '/dashboard' : '/'} replace /> : <LoginPage />
        }
      />
      <Route
        path="/register"
        element={isAuthenticated ? <Navigate to="/dashboard" replace /> : <RegisterPage />}
      />
      <Route
        path="/onboarding"
        element={
          <ProtectedRoute>
            {isOnboardingPending ? <OnboardingPage /> : <Navigate to="/dashboard" replace />}
          </ProtectedRoute>
        }
      />
      <Route
        path="/"
        element={
          <ProtectedRoute>
            <AppLayout />
          </ProtectedRoute>
        }
      >
        <Route index element={<Navigate to="/dashboard" replace />} />
        <Route path="dashboard" element={<DashboardRouter />} />
        <Route path="resources" element={<ResourceRequestsPage />} />
        <Route path="notifications" element={<NotificationsPage />} />
        <Route
          path="audit"
          element={
            <RoleRoute roles={["admin", "authority"]}>
              <AuditLogsPage />
            </RoleRoute>
          }
        />
        <Route
          path="settings"
          element={
            <RoleRoute roles={["admin"]}>
              <SettingsPage />
            </RoleRoute>
          }
        />
      </Route>
      <Route path="*" element={<Navigate to={isAuthenticated ? '/dashboard' : '/login'} replace />} />
    </Routes>
  );
}

function DashboardRouter() {
  const { user, isOnboardingPending } = useAuth();

  if (!user) {
    return <Navigate to="/login" replace />;
  }

  if (isOnboardingPending) {
    return <Navigate to="/onboarding" replace />;
  }

  if (user.role === 'admin') {
    return <AdminDashboard />;
  }

  if (user.role === 'authority') {
    return <AuthorityDashboard />;
  }

  return <UserDashboard />;
}

function ProtectedRoute({ children }) {
  const { isAuthenticated } = useAuth();

  if (!isAuthenticated) {
    return <Navigate to="/login" replace />;
  }

  return children;
}

function RoleRoute({ roles, children }) {
  const { user } = useAuth();

  if (!user || !roles.includes(user.role)) {
    return <Navigate to="/dashboard" replace />;
  }

  return children;
}

export default App;
