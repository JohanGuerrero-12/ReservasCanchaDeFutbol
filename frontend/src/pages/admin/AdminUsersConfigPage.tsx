import { useEffect, useState } from 'react';
import { api } from '../../services/api';
import { AuditLogItem, SystemConfigItem, UserProfile } from '../../types';
import { StatusBadge } from '../../components/StatusBadge';

export function AdminUsersConfigPage() {
  const [users, setUsers] = useState<UserProfile[]>([]);
  const [configs, setConfigs] = useState<SystemConfigItem[]>([]);
  const [audit, setAudit] = useState<AuditLogItem[]>([]);

  const loadAll = async () => {
    const [uRes, cRes, aRes] = await Promise.all([
      api.get<UserProfile[]>('/admin/usuarios'),
      api.get<SystemConfigItem[]>('/admin/configuracion'),
      api.get<{ content: AuditLogItem[] }>('/admin/auditoria?page=0&size=20'),
    ]);
    setUsers(uRes.data);
    setConfigs(cRes.data);
    setAudit(aRes.data.content);
  };

  useEffect(() => {
    void loadAll();
  }, []);

  const toggleUser = async (id: number, activo: boolean) => {
    await api.patch(`/admin/usuarios/${id}/estado`, { activo: !activo });
    await loadAll();
  };

  const saveConfig = async (clave: string, valor: string) => {
    await api.put(`/admin/configuracion/${clave}`, { valor });
    await loadAll();
  };

  return (
    <div className="space-y-8">
      <h1 className="text-2xl font-black text-black uppercase tracking-tight">Usuarios, configuración y auditoría</h1>

      {/* Usuarios */}
      <div className="bg-white rounded-2xl border border-neutral-200 p-6 space-y-4">
        <h2 className="text-lg font-extrabold uppercase">Usuarios y clientes registrados</h2>
        <div className="overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead className="bg-[#F3F3F3] border-b border-neutral-200 text-[#171717]">
              <tr>
                <th className="px-3 py-2.5 font-bold">Nombre</th>
                <th className="px-3 py-2.5 font-bold">Correo</th>
                <th className="px-3 py-2.5 font-bold">Teléfono</th>
                <th className="px-3 py-2.5 font-bold">Rol</th>
                <th className="px-3 py-2.5 font-bold">Estado</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-neutral-100">
              {users.map((u) => (
                <tr key={u.id}>
                  <td className="px-3 py-2.5 font-bold">{u.nombreCompleto}</td>
                  <td className="px-3 py-2.5">{u.email}</td>
                  <td className="px-3 py-2.5">{u.telefono}</td>
                  <td className="px-3 py-2.5">{u.rol}</td>
                  <td className="px-3 py-2.5">
                    <button
                      type="button"
                      onClick={() => void toggleUser(u.id, u.activo)}
                      className="cursor-pointer"
                    >
                      <StatusBadge status={u.activo ? 'ACTIVA' : 'INACTIVA'} />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Configuración del sistema */}
      <div className="bg-white rounded-2xl border border-neutral-200 p-6 space-y-3">
        <h2 className="text-lg font-extrabold uppercase">Parámetros del sistema</h2>
        {configs.map((cfg) => (
          <div key={cfg.clave} className="grid sm:grid-cols-4 gap-2 items-center py-2 border-b border-neutral-100 text-sm">
            <div className="sm:col-span-2">
              <p className="font-bold">{cfg.clave}</p>
              <p className="text-xs text-[#525252]">{cfg.descripcion}</p>
            </div>
            <input
              type="text"
              value={cfg.valor}
              onChange={(e) =>
                setConfigs((prev) => prev.map((c) => (c.clave === cfg.clave ? { ...c, valor: e.target.value } : c)))
              }
              className="px-3 py-1.5 rounded-lg border border-neutral-300"
            />
            <button
              type="button"
              onClick={() => void saveConfig(cfg.clave, cfg.valor)}
              className="px-3 py-1.5 rounded-lg bg-black text-white text-xs font-bold cursor-pointer"
            >
              Actualizar
            </button>
          </div>
        ))}
      </div>

      {/* Auditoría */}
      <div className="bg-white rounded-2xl border border-neutral-200 p-6 space-y-3">
        <h2 className="text-lg font-extrabold uppercase">Registro de auditoría reciente</h2>
        <div className="overflow-x-auto">
          <table className="w-full text-xs text-left">
            <thead className="bg-[#F3F3F3] border-b border-neutral-200 text-[#171717]">
              <tr>
                <th className="px-3 py-2 font-bold">Fecha</th>
                <th className="px-3 py-2 font-bold">Usuario ID</th>
                <th className="px-3 py-2 font-bold">Acción</th>
                <th className="px-3 py-2 font-bold">Entidad</th>
                <th className="px-3 py-2 font-bold">Detalle</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-neutral-100">
              {audit.map((a) => (
                <tr key={a.id}>
                  <td className="px-3 py-2">{a.createdAt.replace('T', ' ').slice(0, 19)}</td>
                  <td className="px-3 py-2">{a.usuarioId ?? '-'}</td>
                  <td className="px-3 py-2 font-bold">{a.accion}</td>
                  <td className="px-3 py-2">{a.entidad} #{a.entidadId}</td>
                  <td className="px-3 py-2 text-[#525252]">{a.detalleJson ?? '-'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
