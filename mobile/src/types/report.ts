export type ReportStatus =
  | 'pending'
  | 'in_progress'
  | 'dispatched'
  | 'resolved'
  | 'cancelled'
  | 'deleted'
  | 'verified';

export type ReportPriority = 'low' | 'medium' | 'high' | 'critical';

export type ReportItem = {
  reportId: string;
  userId: string;
  title: string;
  category: string;
  description: string;
  latitude: number;
  longitude: number;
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
