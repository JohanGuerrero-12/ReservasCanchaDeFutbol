import { Outlet } from 'react-router-dom';
import {
  BarChart3,
  CalendarDays,
  CreditCard,
  LayoutDashboard,
  ListChecks,
  Settings,
  Wrench,
} from 'lucide-react';
import { PanelLayout, NavItem } from '../../layouts/PanelLayout';

const ADMIN_ITEMS: NavItem[] = [
  { to: '/admin', label: 'Dashboard', icon: <LayoutDashboard className="w-4 h-4" />, end: true },
  { to: '/admin/calendario', label: 'Calendario', icon: <CalendarDays className="w-4 h-4" /> },
  { to: '/admin/reservas', label: 'Reservas', icon: <ListChecks className="w-4 h-4" /> },
  { to: '/admin/cancha', label: 'Cancha y Tarifas', icon: <Wrench className="w-4 h-4" /> },
  { to: '/admin/pagos', label: 'Pagos', icon: <CreditCard className="w-4 h-4" /> },
  { to: '/admin/reportes', label: 'Reportes', icon: <BarChart3 className="w-4 h-4" /> },
  { to: '/admin/configuracion', label: 'Usuarios y Config', icon: <Settings className="w-4 h-4" /> },
];

export function AdminLayout() {
  return (
    <PanelLayout title="Administración" items={ADMIN_ITEMS}>
      <Outlet />
    </PanelLayout>
  );
}
