const { createHash } = require('node:crypto');
const repository = require('../repositories/confidentialReport.repository');
const config = require('../config/confidentialReporting');
const { AppError, ConflictError, NotFoundError } = require('../errors/AppError');

const hash = (value) => createHash('sha256').update(JSON.stringify(value)).digest('hex');
const epoch = (date) => Math.floor(date.getTime() / 1000);
const receipt = ({ recordId, status, createdAt, updatedAt }) => ({
  folio: recordId,
  status,
  createdAt,
  updatedAt,
});

async function activeCase(folio, date) {
  const item = await repository.get(folio);
  if (!item || item.expiresAt <= epoch(date)) throw new NotFoundError('Reporte no disponible');
  return item;
}

async function create(input, ownerId) {
  const { requestId, title, category, description, relationship, reference, contact, location } =
    input;
  const data = {
    title,
    category,
    description,
    relationship,
    ...(reference && { reference }),
    ...(contact && { contact }),
    location: {
      latitude: location.latitude,
      longitude: location.longitude,
      source: location.source,
      ...(location.source === 'device' && { accuracy: location.accuracy }),
    },
  };
  const recordId = hash([ownerId, requestId]).slice(0, 32);
  const fingerprint = hash(data);
  const now = new Date();
  const replay = (item) => {
    if (item.ownerId !== ownerId || item.fingerprint !== fingerprint) {
      throw new ConflictError('La solicitud original contiene datos diferentes');
    }
    return receipt(item);
  };
  const previous = await repository.get(recordId);
  if (previous) {
    if (previous.expiresAt <= epoch(now)) throw new NotFoundError('Reporte no disponible');
    return replay(previous);
  }
  if (!config.acceptingReports) throw new AppError('Recepción temporalmente deshabilitada', 503);
  const item = {
    ...data,
    recordId,
    ownerId,
    fingerprint,
    status: 'received',
    revision: 1,
    acknowledgedAt: now.toISOString(),
    createdAt: now.toISOString(),
    updatedAt: now.toISOString(),
    expiresAt: epoch(now) + config.retentionDays * 86400,
  };
  if (await repository.create(item)) return receipt(item);
  return replay(await activeCase(recordId, now));
}

async function status(folio, ownerId) {
  const item = await activeCase(folio, new Date());
  if (item.ownerId !== ownerId) throw new NotFoundError('Reporte no disponible');
  return receipt(item);
}

async function list(cursor, reviewerId) {
  const page = await repository.list(cursor, epoch(new Date()));
  return {
    items: page.items.map((item) => ({
      ...receipt(item),
      ...(item.title && { title: item.title }),
      ...(item.category && { category: item.category }),
      priority: item.priority || 'unassessed',
      ...(item.followUpDate && { followUpDate: item.followUpDate }),
      ...(item.location && { location: item.location }),
      assignment: item.assignedTo
        ? item.assignedTo === reviewerId
          ? 'mine'
          : 'other'
        : 'available',
    })),
    cursor: page.cursor,
  };
}

async function detail(folio, reviewerId) {
  const now = new Date();
  const item = await activeCase(folio, now);
  if (item.assignedTo !== reviewerId) throw new NotFoundError('Reporte no disponible');
  if (!(await repository.audit(item, reviewerId, 'read', now)))
    throw new ConflictError('El caso cambió');
  const { title, category, location, relationship, municipality, reference, description, contact } =
    item;
  return {
    ...receipt(item),
    title,
    category,
    location,
    relationship,
    municipality,
    reference,
    description,
    contact,
    revision: item.revision,
    review: item.review || { priority: 'unassessed', nextAction: '', notes: [] },
  };
}

async function saveReview(folio, input, reviewerId) {
  const now = new Date();
  const item = await activeCase(folio, now);
  if (item.assignedTo !== reviewerId) throw new NotFoundError('Reporte no disponible');
  if (!['reviewing', 'referred'].includes(item.status) || item.revision !== input.revision) {
    throw new ConflictError('El caso cambió. Actualiza la bandeja.');
  }
  const notes = item.review?.notes || [];
  if (input.note && notes.length >= 50)
    throw new ConflictError('El reporte alcanzó el límite de notas');
  const review = {
    priority: input.priority,
    nextAction: input.nextAction,
    ...(input.followUpDate && { followUpDate: input.followUpDate }),
    notes: input.note
      ? [...notes, { text: input.note, actorId: reviewerId, createdAt: now.toISOString() }]
      : notes,
  };
  if (!(await repository.audit(item, reviewerId, 'review', now, { review }))) {
    throw new ConflictError('El caso cambió. Actualiza la bandeja.');
  }
  return { review, revision: item.revision + 1 };
}

const transitions = {
  claim: { from: ['received'], to: 'reviewing', assigns: true },
  release: { from: ['reviewing'], to: 'received', clears: true },
  refer: { from: ['reviewing'], to: 'referred' },
  close: { from: ['reviewing', 'referred'], to: 'closed' },
};

async function transition(folio, action, reviewerId) {
  const now = new Date();
  const item = await activeCase(folio, now);
  const { from, to, assigns, clears } = transitions[action];
  if (!assigns && item.assignedTo !== reviewerId) throw new NotFoundError('Reporte no disponible');
  if (!from.includes(item.status) || (assigns && item.assignedTo)) {
    throw new ConflictError('El caso cambió. Actualiza la bandeja.');
  }
  const assignedTo = clears ? null : reviewerId;
  if (!(await repository.audit(item, reviewerId, action, now, { status: to, assignedTo }))) {
    throw new ConflictError('El caso cambió. Actualiza la bandeja.');
  }
  return receipt({ ...item, status: to, updatedAt: now.toISOString() });
}

module.exports = { create, status, list, detail, transition, saveReview };
