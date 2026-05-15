import {
  BarChart, Bar, LineChart, Line, PieChart, Pie, AreaChart, Area,
  XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer, Cell,
} from 'recharts';
import type { PanelData } from '../../types';
import { TrendingUp } from 'lucide-react';

const COLORS = ['#3b82f6', '#10b981', '#f59e0b', '#ef4444', '#8b5cf6', '#06b6d4', '#f97316'];

function formatValue(val: unknown, format?: string): string {
  const num = Number(val);
  if (isNaN(num)) return String(val ?? '');
  if (format === 'currency') return `R$ ${num.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}`;
  if (format === 'percent') return `${num.toLocaleString('pt-BR', { minimumFractionDigits: 1 })}%`;
  return num.toLocaleString('pt-BR');
}

export default function DynamicChart({ panelData }: { panelData: PanelData }) {
  const { chartType, data, kpiConfig, chartConfig, name } = panelData;

  if (!data || data.length === 0) {
    return (
      <div className="flex items-center justify-center h-40 text-gray-400 text-sm">
        Sem dados para exibir
      </div>
    );
  }

  if (chartType === 'kpi' && kpiConfig) {
    const value = data[0]?.[kpiConfig.valueField];
    return (
      <div className="flex flex-col items-center justify-center h-40 gap-2">
        <div className="flex items-center gap-2 text-blue-600">
          <TrendingUp size={24} />
          <span className="text-sm text-gray-500">{kpiConfig.label || name}</span>
        </div>
        <p className="text-4xl font-bold text-gray-900">
          {kpiConfig.prefix}{formatValue(value, kpiConfig.format)}{kpiConfig.suffix}
        </p>
      </div>
    );
  }

  if (chartType === 'table') {
    const columns = Object.keys(data[0] || {});
    return (
      <div className="overflow-auto max-h-64">
        <table className="w-full text-xs">
          <thead className="sticky top-0 bg-gray-50">
            <tr>{columns.map((c) => <th key={c} className="px-3 py-2 text-left font-medium text-gray-600 border-b">{c}</th>)}</tr>
          </thead>
          <tbody>
            {data.map((row, i) => (
              <tr key={i} className={i % 2 === 0 ? 'bg-white' : 'bg-gray-50'}>
                {columns.map((c) => <td key={c} className="px-3 py-1.5 text-gray-700 border-b border-gray-100">{String(row[c] ?? '')}</td>)}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    );
  }

  const xField = chartConfig?.xField || Object.keys(data[0] || {})[0];
  const yField = chartConfig?.yField || Object.keys(data[0] || {})[1];
  const labelField = chartConfig?.labelField || xField;
  const valueField = chartConfig?.valueField || yField;
  const colors = chartConfig?.colors || COLORS;

  const commonProps = { data, margin: { top: 5, right: 20, left: 0, bottom: 5 } };

  if (chartType === 'bar') return (
    <ResponsiveContainer width="100%" height={220}>
      <BarChart {...commonProps}>
        <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
        <XAxis dataKey={xField} tick={{ fontSize: 11 }} />
        <YAxis tick={{ fontSize: 11 }} />
        <Tooltip />
        <Legend />
        <Bar dataKey={yField} fill={colors[0]} radius={[4, 4, 0, 0]} />
      </BarChart>
    </ResponsiveContainer>
  );

  if (chartType === 'line') return (
    <ResponsiveContainer width="100%" height={220}>
      <LineChart {...commonProps}>
        <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
        <XAxis dataKey={xField} tick={{ fontSize: 11 }} />
        <YAxis tick={{ fontSize: 11 }} />
        <Tooltip />
        <Legend />
        <Line type="monotone" dataKey={yField} stroke={colors[0]} strokeWidth={2} dot={false} />
      </LineChart>
    </ResponsiveContainer>
  );

  if (chartType === 'area') return (
    <ResponsiveContainer width="100%" height={220}>
      <AreaChart {...commonProps}>
        <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
        <XAxis dataKey={xField} tick={{ fontSize: 11 }} />
        <YAxis tick={{ fontSize: 11 }} />
        <Tooltip />
        <Legend />
        <Area type="monotone" dataKey={yField} stroke={colors[0]} fill={`${colors[0]}33`} strokeWidth={2} />
      </AreaChart>
    </ResponsiveContainer>
  );

  if (chartType === 'pie') return (
    <ResponsiveContainer width="100%" height={220}>
      <PieChart>
        <Pie data={data} dataKey={valueField} nameKey={labelField} cx="50%" cy="50%" outerRadius={80} label>
          {data.map((_, i) => <Cell key={i} fill={colors[i % colors.length]} />)}
        </Pie>
        <Tooltip />
        <Legend />
      </PieChart>
    </ResponsiveContainer>
  );

  return null;
}
