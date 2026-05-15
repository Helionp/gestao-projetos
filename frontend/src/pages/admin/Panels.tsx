import { useEffect, useState } from 'react';
import { Plus, Pencil, Trash2, Play } from 'lucide-react';
import api from '../../services/api';
import type { Panel, DbConnection, ChartType, PanelData } from '../../types';
import Button from '../../components/ui/Button';
import Input from '../../components/ui/Input';
import Select from '../../components/ui/Select';
import Modal from '../../components/ui/Modal';
import Badge from '../../components/ui/Badge';
import DynamicChart from '../../components/Charts/DynamicChart';

const CHART_TYPES = [
  { value: 'bar', label: 'Gráfico de Barras' },
  { value: 'line', label: 'Gráfico de Linha' },
  { value: 'area', label: 'Gráfico de Área' },
  { value: 'pie', label: 'Gráfico de Pizza' },
  { value: 'table', label: 'Tabela' },
  { value: 'kpi', label: 'KPI (Indicador)' },
];

interface FormData {
  name: string;
  description: string;
  sqlQuery: string;
  chartType: ChartType;
  connectionId: string;
  xField: string;
  yField: string;
  labelField: string;
  valueField: string;
  kpiValueField: string;
  kpiLabel: string;
  kpiPrefix: string;
  kpiSuffix: string;
  kpiFormat: string;
}

const empty: FormData = {
  name: '', description: '', sqlQuery: '', chartType: 'bar', connectionId: '',
  xField: '', yField: '', labelField: '', valueField: '',
  kpiValueField: '', kpiLabel: '', kpiPrefix: '', kpiSuffix: '', kpiFormat: 'number',
};

export default function Panels() {
  const [panels, setPanels] = useState<Panel[]>([]);
  const [connections, setConnections] = useState<DbConnection[]>([]);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [previewData, setPreviewData] = useState<PanelData | null>(null);
  const [previewOpen, setPreviewOpen] = useState(false);
  const [editing, setEditing] = useState<Panel | null>(null);
  const [form, setForm] = useState<FormData>(empty);
  const [saving, setSaving] = useState(false);
  const [previewing, setPreviewing] = useState(false);
  const [deleteId, setDeleteId] = useState<string | null>(null);

  async function load() {
    setLoading(true);
    try {
      const [panelsRes, connRes] = await Promise.all([api.get<Panel[]>('/panels'), api.get<DbConnection[]>('/connections')]);
      setPanels(panelsRes.data);
      setConnections(connRes.data);
    } finally { setLoading(false); }
  }

  useEffect(() => { load(); }, []);

  function buildPayload(f: FormData) {
    const chartConfig = f.chartType !== 'kpi' && f.chartType !== 'table'
      ? { xField: f.xField || undefined, yField: f.yField || undefined, labelField: f.labelField || undefined, valueField: f.valueField || undefined }
      : undefined;
    const kpiConfig = f.chartType === 'kpi'
      ? { valueField: f.kpiValueField, label: f.kpiLabel, prefix: f.kpiPrefix, suffix: f.kpiSuffix, format: f.kpiFormat }
      : undefined;
    return { name: f.name, description: f.description, sqlQuery: f.sqlQuery, chartType: f.chartType, connectionId: f.connectionId, chartConfig, kpiConfig };
  }

  function openCreate() {
    setEditing(null);
    setForm(empty);
    setModalOpen(true);
  }

  function openEdit(panel: Panel) {
    setEditing(panel);
    setForm({
      name: panel.name, description: panel.description || '', sqlQuery: panel.sqlQuery,
      chartType: panel.chartType, connectionId: panel.connectionId,
      xField: panel.chartConfig?.xField || '', yField: panel.chartConfig?.yField || '',
      labelField: panel.chartConfig?.labelField || '', valueField: panel.chartConfig?.valueField || '',
      kpiValueField: panel.kpiConfig?.valueField || '', kpiLabel: panel.kpiConfig?.label || '',
      kpiPrefix: panel.kpiConfig?.prefix || '', kpiSuffix: panel.kpiConfig?.suffix || '',
      kpiFormat: panel.kpiConfig?.format || 'number',
    });
    setModalOpen(true);
  }

  async function handleSave() {
    setSaving(true);
    try {
      const payload = buildPayload(form);
      if (editing) await api.put(`/panels/${editing.id}`, payload);
      else await api.post('/panels', payload);
      setModalOpen(false);
      load();
    } finally { setSaving(false); }
  }

  async function handlePreview() {
    if (!editing) return;
    setPreviewing(true);
    try {
      const { data } = await api.get<PanelData>(`/panels/${editing.id}/execute`);
      setPreviewData({ ...data, chartType: form.chartType,
        chartConfig: form.chartType !== 'kpi' && form.chartType !== 'table'
          ? { xField: form.xField, yField: form.yField, labelField: form.labelField, valueField: form.valueField }
          : null,
        kpiConfig: form.chartType === 'kpi'
          ? { valueField: form.kpiValueField, label: form.kpiLabel, prefix: form.kpiPrefix, suffix: form.kpiSuffix, format: form.kpiFormat as 'number' | 'currency' | 'percent' }
          : null,
      });
      setPreviewOpen(true);
    } finally { setPreviewing(false); }
  }

  async function handleDelete(id: string) {
    await api.delete(`/panels/${id}`);
    setDeleteId(null);
    load();
  }

  const f = form;
  const set = (key: keyof FormData) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) =>
    setForm((prev) => ({ ...prev, [key]: e.target.value }));

  return (
    <div className="p-6">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Painéis</h1>
          <p className="text-gray-500 text-sm mt-1">Configure os painéis do dashboard</p>
        </div>
        <Button onClick={openCreate}><Plus size={16} /> Novo Painel</Button>
      </div>

      {loading ? (
        <div className="flex justify-center py-12"><div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600" /></div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {panels.map((panel) => (
            <div key={panel.id} className="bg-white rounded-xl border border-gray-200 p-4">
              <div className="flex items-start justify-between mb-2">
                <div>
                  <h3 className="font-semibold text-gray-900">{panel.name}</h3>
                  {panel.description && <p className="text-gray-500 text-xs mt-0.5">{panel.description}</p>}
                </div>
                <div className="flex gap-1">
                  <Button variant="ghost" size="sm" onClick={() => openEdit(panel)}><Pencil size={14} /></Button>
                  <Button variant="ghost" size="sm" onClick={() => setDeleteId(panel.id)}><Trash2 size={14} className="text-red-500" /></Button>
                </div>
              </div>
              <div className="flex items-center gap-2 mt-3">
                <Badge variant="info">{CHART_TYPES.find((c) => c.value === panel.chartType)?.label}</Badge>
                <span className="text-xs text-gray-400">{panel.connection.name}</span>
              </div>
            </div>
          ))}
          {panels.length === 0 && (
            <div className="col-span-3 text-center py-12 text-gray-400">Nenhum painel cadastrado</div>
          )}
        </div>
      )}

      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title={editing ? 'Editar Painel' : 'Novo Painel'} size="xl">
        <div className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <Input label="Nome *" value={f.name} onChange={set('name')} />
            <Input label="Descrição" value={f.description} onChange={set('description')} />
          </div>
          <div className="grid grid-cols-2 gap-4">
            <Select label="Conexão *" value={f.connectionId} onChange={set('connectionId')} placeholder="Selecione..." options={connections.map((c) => ({ value: c.id, label: c.name }))} />
            <Select label="Tipo de Gráfico *" value={f.chartType} onChange={set('chartType')} options={CHART_TYPES} />
          </div>
          <div className="flex flex-col gap-1">
            <label className="text-sm font-medium text-gray-700">Consulta SQL *</label>
            <textarea
              className="px-3 py-2 border border-gray-300 rounded-lg text-sm font-mono focus:outline-none focus:ring-2 focus:ring-blue-500 h-32 resize-y"
              value={f.sqlQuery} onChange={set('sqlQuery')}
              placeholder="SELECT coluna_x, coluna_y FROM tabela WHERE ..."
            />
          </div>

          {(f.chartType === 'bar' || f.chartType === 'line' || f.chartType === 'area') && (
            <div className="grid grid-cols-2 gap-4 p-4 bg-gray-50 rounded-lg">
              <p className="col-span-2 text-sm font-medium text-gray-700">Configuração do Gráfico</p>
              <Input label="Campo Eixo X (categoria)" value={f.xField} onChange={set('xField')} placeholder="nome_coluna" />
              <Input label="Campo Eixo Y (valor)" value={f.yField} onChange={set('yField')} placeholder="nome_coluna" />
            </div>
          )}

          {f.chartType === 'pie' && (
            <div className="grid grid-cols-2 gap-4 p-4 bg-gray-50 rounded-lg">
              <p className="col-span-2 text-sm font-medium text-gray-700">Configuração do Gráfico de Pizza</p>
              <Input label="Campo de Rótulo" value={f.labelField} onChange={set('labelField')} placeholder="nome_coluna" />
              <Input label="Campo de Valor" value={f.valueField} onChange={set('valueField')} placeholder="nome_coluna" />
            </div>
          )}

          {f.chartType === 'kpi' && (
            <div className="grid grid-cols-2 gap-4 p-4 bg-blue-50 rounded-lg">
              <p className="col-span-2 text-sm font-medium text-blue-700">Configuração do KPI</p>
              <Input label="Campo de Valor *" value={f.kpiValueField} onChange={set('kpiValueField')} placeholder="nome_coluna" />
              <Input label="Rótulo" value={f.kpiLabel} onChange={set('kpiLabel')} placeholder="Ex: Total de Projetos" />
              <Input label="Prefixo" value={f.kpiPrefix} onChange={set('kpiPrefix')} placeholder="R$ " />
              <Input label="Sufixo" value={f.kpiSuffix} onChange={set('kpiSuffix')} placeholder=" dias" />
              <Select label="Formato" value={f.kpiFormat} onChange={set('kpiFormat')} options={[
                { value: 'number', label: 'Número' },
                { value: 'currency', label: 'Moeda (R$)' },
                { value: 'percent', label: 'Percentual (%)' },
              ]} />
            </div>
          )}

          <div className="flex justify-between pt-2">
            <Button variant="secondary" onClick={handlePreview} loading={previewing} disabled={!editing}>
              <Play size={16} /> Preview
            </Button>
            <div className="flex gap-2">
              <Button variant="secondary" onClick={() => setModalOpen(false)}>Cancelar</Button>
              <Button onClick={handleSave} loading={saving}>Salvar</Button>
            </div>
          </div>
        </div>
      </Modal>

      <Modal open={previewOpen} onClose={() => setPreviewOpen(false)} title="Preview do Painel" size="lg">
        {previewData && <DynamicChart panelData={previewData} />}
      </Modal>

      <Modal open={!!deleteId} onClose={() => setDeleteId(null)} title="Confirmar exclusão" size="sm">
        <p className="text-gray-600 mb-4">Deseja excluir este painel?</p>
        <div className="flex justify-end gap-2">
          <Button variant="secondary" onClick={() => setDeleteId(null)}>Cancelar</Button>
          <Button variant="danger" onClick={() => deleteId && handleDelete(deleteId)}>Excluir</Button>
        </div>
      </Modal>
    </div>
  );
}
