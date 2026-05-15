import { useEffect, useState } from 'react';
import { Plus, Pencil, Trash2, CheckCircle, XCircle, TestTube } from 'lucide-react';
import api from '../../services/api';
import type { DbConnection } from '../../types';
import Button from '../../components/ui/Button';
import Input from '../../components/ui/Input';
import Modal from '../../components/ui/Modal';
import Badge from '../../components/ui/Badge';

interface FormData {
  name: string; host: string; port: string; database: string; username: string; password: string;
}

const empty: FormData = { name: '', host: '', port: '1433', database: '', username: '', password: '' };

export default function Connections() {
  const [connections, setConnections] = useState<DbConnection[]>([]);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<DbConnection | null>(null);
  const [form, setForm] = useState<FormData>(empty);
  const [saving, setSaving] = useState(false);
  const [testing, setTesting] = useState(false);
  const [testResult, setTestResult] = useState<{ success: boolean; message: string } | null>(null);
  const [deleteId, setDeleteId] = useState<string | null>(null);

  async function load() {
    setLoading(true);
    try {
      const { data } = await api.get<DbConnection[]>('/connections');
      setConnections(data);
    } finally { setLoading(false); }
  }

  useEffect(() => { load(); }, []);

  function openCreate() {
    setEditing(null);
    setForm(empty);
    setTestResult(null);
    setModalOpen(true);
  }

  function openEdit(conn: DbConnection) {
    setEditing(conn);
    setForm({ name: conn.name, host: conn.host, port: String(conn.port), database: conn.database, username: conn.username, password: '' });
    setTestResult(null);
    setModalOpen(true);
  }

  async function handleSave() {
    setSaving(true);
    try {
      const payload = { ...form, port: Number(form.port) };
      if (editing) {
        await api.put(`/connections/${editing.id}`, payload);
      } else {
        await api.post('/connections', payload);
      }
      setModalOpen(false);
      load();
    } finally { setSaving(false); }
  }

  async function handleTest() {
    setTesting(true);
    setTestResult(null);
    try {
      const { data } = await api.post('/connections/test', {
        host: form.host, port: Number(form.port), database: form.database,
        username: form.username, password: form.password,
      });
      setTestResult(data);
    } catch (err: unknown) {
      const msg = (err as { response?: { data?: { message?: string } } })?.response?.data?.message || 'Falha na conexão';
      setTestResult({ success: false, message: msg });
    } finally { setTesting(false); }
  }

  async function handleDelete(id: string) {
    await api.delete(`/connections/${id}`);
    setDeleteId(null);
    load();
  }

  return (
    <div className="p-6">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Conexões de Banco de Dados</h1>
          <p className="text-gray-500 text-sm mt-1">Gerencie as conexões MSSQL utilizadas nos painéis</p>
        </div>
        <Button onClick={openCreate}><Plus size={16} /> Nova Conexão</Button>
      </div>

      {loading ? (
        <div className="flex justify-center py-12"><div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600" /></div>
      ) : (
        <div className="bg-white rounded-xl border border-gray-200 overflow-hidden">
          <table className="w-full">
            <thead className="bg-gray-50 border-b">
              <tr>
                {['Nome', 'Servidor', 'Banco', 'Usuário', 'Porta', 'Ações'].map((h) => (
                  <th key={h} className="px-4 py-3 text-left text-xs font-semibold text-gray-600 uppercase tracking-wider">{h}</th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {connections.map((conn) => (
                <tr key={conn.id} className="hover:bg-gray-50">
                  <td className="px-4 py-3 font-medium text-gray-900">{conn.name}</td>
                  <td className="px-4 py-3 text-gray-600 text-sm">{conn.host}</td>
                  <td className="px-4 py-3 text-gray-600 text-sm">{conn.database}</td>
                  <td className="px-4 py-3 text-gray-600 text-sm">{conn.username}</td>
                  <td className="px-4 py-3"><Badge variant="info">{conn.port}</Badge></td>
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-2">
                      <Button variant="ghost" size="sm" onClick={() => openEdit(conn)}><Pencil size={14} /></Button>
                      <Button variant="ghost" size="sm" onClick={() => setDeleteId(conn.id)}><Trash2 size={14} className="text-red-500" /></Button>
                    </div>
                  </td>
                </tr>
              ))}
              {connections.length === 0 && (
                <tr><td colSpan={6} className="px-4 py-8 text-center text-gray-400">Nenhuma conexão cadastrada</td></tr>
              )}
            </tbody>
          </table>
        </div>
      )}

      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title={editing ? 'Editar Conexão' : 'Nova Conexão'} size="md">
        <div className="space-y-4">
          <Input label="Nome da conexão *" value={form.name} onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))} placeholder="Ex: TOTVS Produção" />
          <div className="grid grid-cols-3 gap-3">
            <div className="col-span-2">
              <Input label="Servidor (Host) *" value={form.host} onChange={(e) => setForm((f) => ({ ...f, host: e.target.value }))} placeholder="192.168.1.100" />
            </div>
            <Input label="Porta" value={form.port} onChange={(e) => setForm((f) => ({ ...f, port: e.target.value }))} type="number" />
          </div>
          <Input label="Banco de dados *" value={form.database} onChange={(e) => setForm((f) => ({ ...f, database: e.target.value }))} placeholder="CORPORERM" />
          <Input label="Usuário *" value={form.username} onChange={(e) => setForm((f) => ({ ...f, username: e.target.value }))} />
          <Input label={editing ? 'Nova senha (deixe vazio para manter)' : 'Senha *'} type="password" value={form.password} onChange={(e) => setForm((f) => ({ ...f, password: e.target.value }))} />

          {testResult && (
            <div className={`flex items-center gap-2 p-3 rounded-lg text-sm ${testResult.success ? 'bg-green-50 text-green-700' : 'bg-red-50 text-red-700'}`}>
              {testResult.success ? <CheckCircle size={16} /> : <XCircle size={16} />}
              {testResult.message}
            </div>
          )}

          <div className="flex justify-between pt-2">
            <Button variant="secondary" onClick={handleTest} loading={testing} disabled={!form.host || !form.database || !form.username}>
              <TestTube size={16} /> Testar conexão
            </Button>
            <div className="flex gap-2">
              <Button variant="secondary" onClick={() => setModalOpen(false)}>Cancelar</Button>
              <Button onClick={handleSave} loading={saving}>Salvar</Button>
            </div>
          </div>
        </div>
      </Modal>

      <Modal open={!!deleteId} onClose={() => setDeleteId(null)} title="Confirmar exclusão" size="sm">
        <p className="text-gray-600 mb-4">Deseja excluir esta conexão? Os painéis que a utilizam serão afetados.</p>
        <div className="flex justify-end gap-2">
          <Button variant="secondary" onClick={() => setDeleteId(null)}>Cancelar</Button>
          <Button variant="danger" onClick={() => deleteId && handleDelete(deleteId)}>Excluir</Button>
        </div>
      </Modal>
    </div>
  );
}
