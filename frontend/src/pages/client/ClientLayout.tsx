import { Outlet } from 'react-router-dom';
import { CalendarPlus, CreditCard, Home, ListChecks, User } from 'lucide-react';
import { PanelLayout, NavItem } from '../../layouts/PanelLayout';

const CLIENT_ITEMS: NavItem[] = [
  { to: '/cliente', label: 'Inicio', icon: <Home className="w-4 h-4" />, end: true },
  { to: '/cliente/reservar', label: 'Reservar cancha', icon: <CalendarPlus className="w-4 h-4" /> },
  { to: '/cliente/mis-reservas', label: 'Mis reservas', icon: <ListChecks className="w-4 h-4" /> },
  { to: '/cliente/mis-pagos', label: 'Mis pagos', icon: <CreditCard className="w-4 h-4" /> },
  { to: '/cliente/perfil', label: 'Mi perfil', icon: <User className="w-4 h-4" /> },
];

export function ClientLayout() {
  return (
    <PanelLayout title="Panel del Cliente" items={CLIENT_ITEMS}>
      <Outlet />
    </PanelLayout>
  );
}
