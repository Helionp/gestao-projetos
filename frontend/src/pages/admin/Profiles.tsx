import { useEffect, useState } from 'react';
import { Plus, Pencil, Trash2, Users } from 'lucide-react';
import api from '../../services/api';
import type { Profile, Panel } from '../../types';
import Button from '../../components/ui/Button';
import Input from '../../components/ui/Input';
import Modal from '../../components/ui/Modal';
import Badge from '../../components/ui/Badge';

export default function Profiles() {
  const [profiles, setProfiles] = useState<Profile[]>([]);
  const [panels, setPanels] = useState<Panel[]>([]);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<Profile | null>(null);
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [selectedPanels, setSelectedPanels] = useState<string[]>([]);
  const [saving, setSaving] = useState(false);
  const [deleteId, setDeleteId] = useState<string | null>(null);

  async function load() {
    setLoading(true);
    try {
      const [profRes, panRes] = await Promise.all([api.get<Profile[]>('/profiles'), api.get<Panel[]>('/panels')]);
      setProfiles(profRes.data);
      setPanels(panRes.data);
    } finally { setLoading(false); }
  }

  useEffect(() => { load(); }, []);

  function openCreate() {
    setEditing(null);
    setName('');
    setDescription('');
    setSelectedPanels([]);
    setModalOpen(true);
  }

  function openEdit(profile: Profile) {
    setEditing(profile);
    setName(profile.name);
    setDescription(profile.description || '');
    setSelectedPanels(profile.panels?.map((pp) => pp.panelId) || []);
    setModalOpen(true);
  }

  function togglePanel(id: string) {
    setSelectedPanels((prev) => prev.includes(id) ? prev.filter((p) => p !== id) : [...prev, id]);
  }

  async function handleSave() {
    setSaving(true);
    try {
      if (editing) await api.put(`/profiles/${editing.id}`, { name, description, panelIds: selectedPanels });
      else await api.post('/profiles', { name, description, panelIds: selectedPanels });
      setModalOpen(false);
      load();
    } finally { setSaving(false); }
  }

  async function handleDelete(id: string) {
    await api.delete(`/profiles/${id}`);
    setDeleteId(null);
    load();
  }

  return (
    <div className="p-6">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Perfis</h1>
          <p className="text-gray-500 text-sm mt-1">Defina quais painéis cada perfil visualiza</p>
        </div>
        <Button onClick={openCreate}><Plus size={16} /> Novo Perfil</Button>
      </div>

      {loading ? (
        <div className="flex justify-center py-12"><div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600" /></div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {profiles.map((profile) => (
            <div key={profile.id} className="bg-white rounded-xl border border-gray-200 p-5">
              <div className="flex items-start justify-between">
                <div>
                  <h3 className="font-semibold text-gray-900">{profile.name}</h3>
                  {profile.description && <p className="text-gray-500 text-xs mt-0.5">{profile.description}</p>}
                </div>
                <div className="flex gap-1">
                  <Button variant="ghost" size="sm" onClick={() => openEdit(profile)}><Pencil size={14} /></Button>
                  <Button variant="ghost" size="sm" onClick={() => setDeleteId(profile.id)}><Trash2 size={14} className="text-red-500" /></Button>
                </div>
              </div>
              <div className="mt-3 flex items-center gap-2 flex-wrap">
                <div className="flex items-center gap-1 text-xs text-gray-500">
                  <Users size={12} />
                  {profile._count?.users || 0} usuário(s)
                </div>
                <span className="text-gray-300">•</span>
                <span className="text-xs text-gray-500">{profile.panels?.length || 0} painel(is)</span>
              </div>
              {(profile.panels?.length || 0) > 0 && (
                <div className="mt-3 flex flex-wrap gap-1">
                  {profile.panels?.slice(0, 4).map((pp) => (
                    <Badge key={pp.panelId} variant="info">{pp.panel.name}</Badge>
                  ))}
                  {(profile.panels?.length || 0) > 4 && (
                    <Badge variant="default">+{(profile.panels?.length || 0) - 4}</Badge>
                  )}
                </div>
              )}
            </div>
          ))}
          {profiles.length === 0 && (
            <div className="col-span-3 text-center py-12 text-gray-400">Nenhum perfil cadastrado</div>
          )}
        </div>
      )}

      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title={editing ? 'Editar Perfil' : 'Novo Perfil'} size="lg">
        <div className="space-y-4">
          <Input label="Nome do perfil *" value={name} onChange={(e) => setName(e.target.value)} />
          <Input label="Descrição" value={description} onChange={(e) => setDescription(e.target.value)} />

          <div>
            <p className="text-sm font-medium text-gray-700 mb-3">Painéis disponíveis</p>
            {panels.length === 0 ? (
              <p className="text-gray-400 text-sm">Nenhum painel cadastrado ainda.</p>
            ) : (
              <div className="space-y-2 max-h-64 overflow-y-auto pr-1">
                {panels.map((panel) => (
                  <label
                    key={panel.id}
                    className="flex items-center gap-3 p-3 rounded-lg border border-gray-200 cursor-pointer hover:bg-gray-50 transition-colors"
                  >
                    <input
                      type="checkbox"
                      checked={selectedPanels.includes(panel.id)}
                      onChange={() => togglePanel(panel.id)}
                      className="rounded border-gray-300 text-blue-600 focus:ring-blue-500"
                    />
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium text-gray-900">{panel.name}</p>
                      {panel.description && <p className="text-xs text-gray-500 truncate">{panel.description}</p>}
                    </div>
                    <Badge variant="info">{panel.chartType}</Badge>
                  </label>
                ))}
              </div>
            )}
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <Button variant="secondary" onClick={() => setModalOpen(false)}>Cancelar</Button>
            <Button onClick={handleSave} loading={saving}>Salvar</Button>
          </div>
        </div>
      </Modal>

      <Modal open={!!deleteId} onClose={() => setDeleteId(null)} title="Confirmar exclusão" size="sm">
        <p className="text-gray-600 mb-4">Deseja excluir este perfil? Os usuários vinculados perderão acesso aos painéis.</p>
        <div className="flex justify-end gap-2">
          <Button variant="secondary" onClick={() => setDeleteId(null)}>Cancelar</Button>
          <Button variant="danger" onClick={() => deleteId && handleDelete(deleteId)}>Excluir</Button>
        </div>
      </Modal>
    </div>
  );
}
