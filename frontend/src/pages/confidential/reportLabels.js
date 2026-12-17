export const statuses = {
  received: 'Recibido por HALO',
  reviewing: 'En revisión',
  referred: 'Derivado',
  closed: 'Cerrado',
};

export const relationships = {
  self: 'Me pasó a mí',
  other: 'Me preocupa otra persona',
  undisclosed: 'Prefiero no decir',
};

export const channels = { phone: 'Llamada', email: 'Correo electrónico' };

export const priorities = {
  unassessed: 'Sin valorar',
  urgent: 'Urgente',
  high: 'Alta',
  normal: 'Normal',
};

export const formatFollowUpDate = (date) =>
  new Intl.DateTimeFormat('es-BO', { dateStyle: 'medium', timeZone: 'America/La_Paz' }).format(
    new Date(date + 'T12:00:00Z'),
  );

export const categories = {
  physical: 'Violencia física',
  psychological: 'Violencia psicológica',
  sexual: 'Violencia sexual',
  economic: 'Violencia económica o patrimonial',
  other: 'Otra situación',
  unspecified: 'No estoy segura/o',
};

export const formatCaseDate = (iso) =>
  new Intl.DateTimeFormat('es-BO', {
    dateStyle: 'medium',
    timeStyle: 'short',
    timeZone: 'America/La_Paz',
  }).format(new Date(iso));
