import { useEffect, useState } from 'react';
import { Plus, Pencil, Trash2, KeyRound } from 'lucide-react';
import api from '../../services/api';
import type { User, Profile } from '../../types';
import Button from '../../components/ui/Button';
import Input from '../../components/ui/Input';
import Select from '../../components/ui/Select';
import Modal from '../../components/ui/Modal';
import Badge from '../../components/ui/Badge';

interface FormData { name: string; email: string; password: string; role: string; profileId: string; active: boolean; }
const empty: FormData = { name: '', email: '', password: '', role: 'viewer', profileId: '', active: true };

export default function Users() {
  const [users, setUsers] = useState<User[]>([]);
  const [profiles, setProfiles] = useState<Profile[]>([]);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [pwdModalOpen, setPwdModalOpen] = useState(false);
  const [editing, setEditing] = useState<User | null>(null);
  const [form, setForm] = useState<FormData>(empty);
  const [newPwd, setNewPwd] = useState('');
  const [saving, setSaving] = useState(false);
  const [deleteId, setDeleteId] = useState<string | null>(null);

  async function load() {
    setLoading(true);
    try {
      const [usersRes, profRes] = await Promise.all([api.get<User[]>('/users'), api.get<Profile[]>('/profiles')]);
      setUsers(usersRes.data);
      setProfiles(profRes.data);
    } finally { setLoading(false); }
  }

  useEffect(() => { load(); }, []);

  function openCreate() { setEditing(null); setForm(empty); setModalOpen(true); }
  function openEdit(user: User) {
    setEditing(user);
    setForm({ name: user.name, email: user.email, password: '', role: user.role, profileId: user.profileId || '', active: user.active });
    setModalOpen(true);
  }

  async function handleSave() {
    setSaving(true);
    try {
      const payload = { ...form, profileId: form.profileId || null };
      if (editing) {
        const { password: _, ...rest } = payload;
        await api.put(`/users/${editing.id}`, rest);
      } else {
        await api.post('/users', payload);
      }
      setModalOpen(false);
      load();
    } finally { setSaving(false); }
  }

  async function handlePasswordChange() {
    if (!editing) return;
    setSaving(true);
    try {
      await api.patch(`/users/${editing.id}/password`, { newPassword: newPwd });
      setPwdModalOpen(false);
      setNewPwd('');
    } finally { setSaving(false); }
  }

  async function handleDelete(id: string) {
    await api.delete(`/users/${id}`);
    setDeleteId(null);
    load();
  }

  const set = (key: keyof FormData) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) =>
    setForm((prev) => ({ ...prev, [key]: e.target.type === 'checkbox' ? (e.target as HTMLInputElement).checked : e.target.value }));

  return (
    <div className="p-6">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Usuários</h1>
          <p className="text-gray-500 text-sm mt-1">Gerencie os usuários da plataforma</p>
        </div>
        <Button onClick={openCreate}><Plus size={16} /> Novo Usuário</Button>
      </div>

      {loading ? (
        <div className="flex justify-center py-12"><div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600" /></div>
      ) : (
        <div className="bg-white rounded-xl border border-gray-200 overflow-hidden">
          <table className="w-full">
            <thead className="bg-gray-50 border-b">
              <tr>
                {['Nome', 'Email', 'Perfil', 'Tipo', 'Status', 'Ações'].map((h) => (
                  <th key={h} className="px-4 py-3 text-left text-xs font-semibold text-gray-600 uppercase tracking-wider">{h}</th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {users.map((user) => (
                <tr key={user.id} className="hover:bg-gray-50">
                  <td className="px-4 py-3 font-medium text-gray-900">{user.name}</td>
                  <td className="px-4 py-3 text-gray-600 text-sm">{user.email}</td>
                  <td className="px-4 py-3 text-gray-600 text-sm">{user.profile?.name || <span className="text-gray-400">—</span>}</td>
                  <td className="px-4 py-3">
                    <Badge variant={user.role === 'admin' ? 'warning' : 'info'}>
                      {user.role === 'admin' ? 'Administrador' : 'Viewer'}
                    </Badge>
                  </td>
                  <td className="px-4 py-3">
                    <Badge variant={user.active ? 'success' : 'danger'}>
                      {user.active ? 'Ativo' : 'Inativo'}
                    </Badge>
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-1">
                      <Button variant="ghost" size="sm" onClick={() => openEdit(user)}><Pencil size={14} /></Button>
                      <Button variant="ghost" size="sm" onClick={() => { setEditing(user); setNewPwd(''); setPwdModalOpen(true); }}>
                        <KeyRound size={14} className="text-blue-500" />
                      </Button>
                      <Button variant="ghost" size="sm" onClick={() => setDeleteId(user.id)}><Trash2 size={14} className="text-red-500" /></Button>
                    </div>
                  </td>
                </tr>
              ))}
              {users.length === 0 && (
                <tr><td colSpan={6} className="px-4 py-8 text-center text-gray-400">Nenhum usuário cadastrado</td></tr>
              )}
            </tbody>
          </table>
        </div>
      )}

      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title={editing ? 'Editar Usuário' : 'Novo Usuário'} size="md">
        <div className="space-y-4">
          <Input label="Nome completo *" value={form.name} onChange={set('name')} />
          <Input label="Email *" type="email" value={form.email} onChange={set('email')} />
          {!editing && <Input label="Senha *" type="password" value={form.password} onChange={set('password')} />}
          <Select label="Tipo *" value={form.role} onChange={set('role')} options={[
            { value: 'viewer', label: 'Viewer' },
            { value: 'admin', label: 'Administrador' },
          ]} />
          <Select label="Perfil" value={form.profileId} onChange={set('profileId')} placeholder="Sem perfil" options={profiles.map((p) => ({ value: p.id, label: p.name }))} />
          {editing && (
            <label className="flex items-center gap-3 cursor-pointer">
              <input type="checkbox" checked={form.active} onChange={set('active')} className="rounded border-gray-300 text-blue-600 focus:ring-blue-500" />
              <span className="text-sm text-gray-700">Usuário ativo</span>
            </label>
          )}
          <div className="flex justify-end gap-2 pt-2">
            <Button variant="secondary" onClick={() => setModalOpen(false)}>Cancelar</Button>
            <Button onClick={handleSave} loading={saving}>Salvar</Button>
          </div>
        </div>
      </Modal>

      <Modal open={pwdModalOpen} onClose={() => setPwdModalOpen(false)} title={`Redefinir senha — ${editing?.name}`} size="sm">
        <div className="space-y-4">
          <Input label="Nova senha *" type="password" value={newPwd} onChange={(e) => setNewPwd(e.target.value)} />
          <div className="flex justify-end gap-2">
            <Button variant="secondary" onClick={() => setPwdModalOpen(false)}>Cancelar</Button>
            <Button onClick={handlePasswordChange} loading={saving} disabled={newPwd.length < 6}>Salvar</Button>
          </div>
        </div>
      </Modal>

      <Modal open={!!deleteId} onClose={() => setDeleteId(null)} title="Confirmar exclusão" size="sm">
        <p className="text-gray-600 mb-4">Deseja excluir este usuário permanentemente?</p>
        <div className="flex justify-end gap-2">
          <Button variant="secondary" onClick={() => setDeleteId(null)}>Cancelar</Button>
          <Button variant="danger" onClick={() => deleteId && handleDelete(deleteId)}>Excluir</Button>
        </div>
      </Modal>
    </div>
  );
}
