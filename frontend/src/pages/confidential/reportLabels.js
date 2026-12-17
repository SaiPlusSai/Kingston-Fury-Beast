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

export const formatCaseDate = (iso) =>
  new Intl.DateTimeFormat('es-BO', {
    dateStyle: 'medium',
    timeStyle: 'short',
    timeZone: 'America/La_Paz',
  }).format(new Date(iso));
