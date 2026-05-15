import { useEffect, useState, useCallback } from 'react';
import { RefreshCw, LayoutDashboard } from 'lucide-react';
import api from '../services/api';
import { useAuthStore } from '../store/auth.store';
import type { PanelData } from '../types';
import DynamicChart from '../components/Charts/DynamicChart';
import Button from '../components/ui/Button';

interface ProfilePanel {
  panelId: string;
  displayOrder: number;
  panel: { id: string; name: string; description: string | null };
}

export default function Dashboard() {
  const { user } = useAuthStore();
  const [panels, setPanels] = useState<PanelData[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState<string[]>([]);

  const loadProfile = useCallback(async () => {
    setLoading(true);
    try {
      const { data } = await api.get('/auth/me');
      const profilePanels: ProfilePanel[] = data.profile?.panels || [];

      const results = await Promise.allSettled(
        profilePanels.map((pp) => api.get<PanelData>(`/panels/${pp.panelId}/execute`))
      );

      const loaded: PanelData[] = [];
      for (const r of results) {
        if (r.status === 'fulfilled') loaded.push(r.value.data);
      }
      setPanels(loaded);
    } finally {
      setLoading(false);
    }
  }, []);

  async function refreshPanel(panelId: string) {
    setRefreshing((prev) => [...prev, panelId]);
    try {
      const { data } = await api.get<PanelData>(`/panels/${panelId}/execute`);
      setPanels((prev) => prev.map((p) => (p.panelId === panelId ? data : p)));
    } finally {
      setRefreshing((prev) => prev.filter((id) => id !== panelId));
    }
  }

  useEffect(() => { loadProfile(); }, [loadProfile]);

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600" />
      </div>
    );
  }

  if (panels.length === 0) {
    return (
      <div className="p-8">
        <div className="flex flex-col items-center justify-center h-64 text-gray-400 gap-4">
          <LayoutDashboard size={48} className="text-gray-300" />
          <div className="text-center">
            <p className="font-medium text-gray-600">Nenhum painel configurado</p>
            <p className="text-sm mt-1">
              {user?.role === 'admin'
                ? 'Crie painéis em Administração → Painéis e vincule-os ao seu perfil.'
                : 'Entre em contato com o administrador para configurar seus painéis.'}
            </p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="p-6">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Dashboard</h1>
          <p className="text-gray-500 text-sm mt-1">Olá, {user?.name}</p>
        </div>
        <Button variant="secondary" size="sm" onClick={loadProfile}>
          <RefreshCw size={16} />
          Atualizar tudo
        </Button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
        {panels.map((panel) => (
          <div key={panel.panelId} className="bg-white rounded-xl border border-gray-200 shadow-sm overflow-hidden">
            <div className="flex items-center justify-between px-5 py-4 border-b border-gray-100">
              <h3 className="font-semibold text-gray-900 text-sm">{panel.name}</h3>
              <button
                onClick={() => refreshPanel(panel.panelId)}
                className="text-gray-400 hover:text-blue-600 transition-colors"
                disabled={refreshing.includes(panel.panelId)}
              >
                <RefreshCw size={15} className={refreshing.includes(panel.panelId) ? 'animate-spin' : ''} />
              </button>
            </div>
            <div className="p-4">
              <DynamicChart panelData={panel} />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
