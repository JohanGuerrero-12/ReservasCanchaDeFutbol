import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import { ProtectedRoute } from './routes/ProtectedRoute';
import { HomePage } from './pages/public/HomePage';
import { LoginPage } from './pages/auth/LoginPage';
import { RegisterPage } from './pages/auth/RegisterPage';
import { ForgotPasswordPage } from './pages/auth/ForgotPasswordPage';
import { ClientLayout } from './pages/client/ClientLayout';
import { ClientHomePage } from './pages/client/ClientHomePage';
import { ClientBookingPage } from './pages/client/ClientBookingPage';
import { MyBookingsPage } from './pages/client/MyBookingsPage';
import { MyPaymentsPage } from './pages/client/MyPaymentsPage';
import { ProfilePage } from './pages/client/ProfilePage';
import { AdminLayout } from './pages/admin/AdminLayout';
import { AdminDashboardPage } from './pages/admin/AdminDashboardPage';
import { AdminCalendarPage } from './pages/admin/AdminCalendarPage';
import { AdminBookingsPage } from './pages/admin/AdminBookingsPage';
import { AdminCourtPage } from './pages/admin/AdminCourtPage';
import { AdminPaymentsPage } from './pages/admin/AdminPaymentsPage';
import { AdminReportsPage } from './pages/admin/AdminReportsPage';
import { AdminUsersConfigPage } from './pages/admin/AdminUsersConfigPage';

export function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Routes>
          <Route path="/" element={<HomePage />} />
          <Route path="/login" element={<LoginPage />} />
          <Route path="/register" element={<RegisterPage />} />
          <Route path="/forgot-password" element={<ForgotPasswordPage />} />

          <Route element={<ProtectedRoute allowedRoles={['CLIENTE']} />}>
            <Route path="/cliente" element={<ClientLayout />}>
              <Route index element={<ClientHomePage />} />
              <Route path="reservar" element={<ClientBookingPage />} />
              <Route path="mis-reservas" element={<MyBookingsPage />} />
              <Route path="mis-pagos" element={<MyPaymentsPage />} />
              <Route path="perfil" element={<ProfilePage />} />
            </Route>
          </Route>

          <Route element={<ProtectedRoute allowedRoles={['ADMIN']} />}>
            <Route path="/admin" element={<AdminLayout />}>
              <Route index element={<AdminDashboardPage />} />
              <Route path="calendario" element={<AdminCalendarPage />} />
              <Route path="reservas" element={<AdminBookingsPage />} />
              <Route path="cancha" element={<AdminCourtPage />} />
              <Route path="pagos" element={<AdminPaymentsPage />} />
              <Route path="reportes" element={<AdminReportsPage />} />
              <Route path="configuracion" element={<AdminUsersConfigPage />} />
            </Route>
          </Route>

          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  );
}

export default App;
