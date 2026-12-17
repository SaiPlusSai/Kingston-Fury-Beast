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
  const { requestId, relationship, description, municipality, contact } = input;
  const data = {
    relationship,
    description,
    municipality,
    contact: contact && {
      channel: contact.channel,
      destination: contact.destination,
      safeTime: contact.safeTime,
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
  const { relationship, municipality, description, contact } = item;
  return { ...receipt(item), relationship, municipality, description, contact };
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

module.exports = { create, status, list, detail, transition };
