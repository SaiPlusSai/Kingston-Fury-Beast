import api from './api';

const path = '/confidential-reports';
const read = (request) => request.then(({ data }) => data.data);

export const getConfidentialSettings = (signal) => read(api.get(`${path}/settings`, { signal }));
export const getConfidentialPermission = (signal) => read(api.get(`${path}/reviewer`, { signal }));
export const submitConfidentialReport = (payload, signal) =>
  read(api.post(path, payload, { signal }));
export const getConfidentialStatus = (folio, signal) =>
  read(api.post(`${path}/status`, { folio }, { signal }));
export const listConfidentialCases = (cursor, signal) =>
  read(api.get(`${path}/cases`, { params: { cursor }, signal }));
export const getConfidentialCase = (folio, signal) =>
  read(api.get(`${path}/cases/${folio}`, { signal }));
export const updateConfidentialCase = (folio, action, signal) =>
  read(
    api.patch(
      `${path}/cases/${folio}`,
      { action, ...(action === 'refer' && { confirmed: true }) },
      { signal },
    ),
  );
export const saveConfidentialReview = (folio, review, signal) =>
  read(api.patch(`${path}/cases/${folio}/review`, review, { signal }));
