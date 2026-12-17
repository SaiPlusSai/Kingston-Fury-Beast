export type ReportStatus =
  | 'pending'
  | 'in_progress'
  | 'dispatched'
  | 'resolved'
  | 'cancelled'
  | 'deleted'
  | 'verified';

export type ReportPriority = 'low' | 'medium' | 'high' | 'critical';

export const categories = [
  ['incendio', 'Incendio'],
  ['inundacion', 'Inundación'],
  ['delito', 'Delito / robo'],
  ['accidente', 'Accidente'],
  ['bloqueo', 'Bloqueo vial'],
  ['infraestructura', 'Infraestructura urbana'],
  ['otros', 'Otros'],
] as const;

export type ReportActivity = {
  id: string;
  action:
    | 'REPORT_CREATED'
    | 'STATUS_UPDATED'
    | 'AUTHORITY_ASSIGNED'
    | 'REPORT_COMMENTED';
  createdAt: string;
  status?: ReportStatus;
  authorityName?: string;
  comment?: string;
  authorRole?: 'admin' | 'citizen';
};

export type ReportItem = {
  reportId: string;
  userId: string;
  title: string;
  category: string;
  description: string;
  latitude: number;
  longitude: number;
  distanceKm?: number;
  location?: string | null;
  exactZone?: string | null;
  imageUrl?: string | null;
  imageUrls?: string[];
  status: ReportStatus;
  priority: ReportPriority;
  adminNotes?: string | null;
  createdAt: string;
  updatedAt?: string;
  resolvedAt?: string | null;
  reporterName?: string;
  activityLog?: ReportActivity[];
};

export type PaginatedReports = {
  data: ReportItem[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
    hasNextPage: boolean;
    hasPrevPage: boolean;
  };
};

export const STATUS_LABELS: Record<string, string> = {
  pending: 'Pendiente',
  in_progress: 'En Progreso',
  dispatched: 'Despachado',
  resolved: 'Resuelto',
  cancelled: 'Cancelado',
  verified: 'Verificado',
  deleted: 'Eliminado',
};

export const PRIORITY_LABELS: Record<string, string> = {
  low: 'Baja',
  medium: 'Media',
  high: 'Alta',
  critical: 'Crítica',
};
