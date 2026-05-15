export type UserRole = 'admin' | 'viewer';

export interface User {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  active: boolean;
  profileId: string | null;
  profile: Profile | null;
  createdAt: string;
  updatedAt: string;
}

export interface Profile {
  id: string;
  name: string;
  description: string | null;
  panels?: ProfilePanel[];
  _count?: { users: number };
  createdAt: string;
  updatedAt: string;
}

export interface ProfilePanel {
  profileId: string;
  panelId: string;
  displayOrder: number;
  panel: Panel;
}

export interface DbConnection {
  id: string;
  name: string;
  host: string;
  port: number;
  database: string;
  username: string;
  createdAt: string;
  updatedAt: string;
}

export type ChartType = 'bar' | 'line' | 'pie' | 'area' | 'table' | 'kpi';

export interface KpiConfig {
  valueField: string;
  label: string;
  prefix?: string;
  suffix?: string;
  format?: 'number' | 'currency' | 'percent';
}

export interface ChartConfig {
  xField?: string;
  yField?: string;
  labelField?: string;
  valueField?: string;
  colors?: string[];
  title?: string;
}

export interface Panel {
  id: string;
  name: string;
  description: string | null;
  sqlQuery: string;
  chartType: ChartType;
  kpiConfig: KpiConfig | null;
  chartConfig: ChartConfig | null;
  connectionId: string;
  connection: { id: string; name: string };
  createdAt: string;
  updatedAt: string;
}

export interface PanelData {
  panelId: string;
  name: string;
  chartType: ChartType;
  kpiConfig: KpiConfig | null;
  chartConfig: ChartConfig | null;
  data: Record<string, unknown>[];
}

export interface AuthState {
  token: string | null;
  user: Partial<User> | null;
  isAuthenticated: boolean;
  isAdmin: boolean;
}
