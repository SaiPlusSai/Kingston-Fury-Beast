import { useEffect, useRef, useState } from 'react';
import { useOutletContext } from 'react-router-dom';
import { LockKeyhole, RefreshCw } from 'lucide-react';
import {
  getConfidentialCase,
  listConfidentialCases,
  updateConfidentialCase,
} from '../../services/confidentialReportsApi';
import { channels, formatCaseDate, relationships, statuses } from './reportLabels';
import './confidentialReports.css';

const labels = {
  claim: 'Tomar caso',
  release: 'Devolver a la bandeja',
  refer: 'Marcar como derivado',
  close: 'Cerrar caso',
};
const explanations = {
  release: 'Otro operador autorizado podrá tomar este caso.',
  refer:
    'Confirma que la institución receptora recibió la derivación y que se siguió el protocolo de consentimiento. HALO solo registrará el cambio de estado.',
  close: 'El estado que verá la persona que reportó cambiará a «Cerrado».',
};

function CaseDetail({ summary, onChange, onBack }) {
  const [detail, setDetail] = useState(null);
  const [error, setError] = useState('');
  const [confirm, setConfirm] = useState(null);
  const [working, setWorking] = useState(false);
  const pending = useRef(null);
  const heading = useRef(null);
  const { folio, assignment, status } = summary;

  useEffect(() => {
    heading.current?.focus();
  }, []);
  useEffect(() => () => pending.current?.abort(), []);
  useEffect(() => {
    if (assignment !== 'mine') return undefined;
    const controller = new AbortController();
    setError('');
    getConfidentialCase(folio, controller.signal)
      .then(setDetail)
      .catch(() => {
        if (!controller.signal.aborted) setError('No pudimos abrir el caso. Actualiza la bandeja.');
      });
    return () => controller.abort();
  }, [folio, assignment]);

  async function change(action) {
    if (pending.current) return;
    const controller = new AbortController();
    pending.current = controller;
    setWorking(true);
    setError('');
    try {
      const result = await updateConfidentialCase(folio, action, controller.signal);
      if (action === 'release') setDetail(null);
      onChange({ ...result, assignment: action === 'release' ? 'available' : 'mine' });
      setConfirm(null);
    } catch (failure) {
      if (controller.signal.aborted) return;
      setError(
        failure.response?.status === 409
          ? 'El caso cambió. Actualiza la bandeja.'
          : 'No pudimos confirmar el cambio. Actualiza la bandeja.',
      );
    } finally {
      pending.current = null;
      if (!controller.signal.aborted) setWorking(false);
    }
  }

  return (
    <section className="cr-panel cr-flow" aria-labelledby="cr-case-title">
      <button type="button" className="cr-back cr-fit" onClick={onBack}>
        Volver a la bandeja
      </button>
      <h2 id="cr-case-title" ref={heading} tabIndex={-1}>
        Detalle del caso
      </h2>
      <p className="cr-folio">{folio}</p>
      <p role="status">{statuses[status]}</p>
      {error && (
        <p role="alert" className="cr-error">
          {error}
        </p>
      )}
      {assignment === 'available' && (
        <>
          <p>Toma el caso para abrir el relato y la preferencia de contacto.</p>
          <button
            type="button"
            className="cr-control cr-primary cr-fit"
            disabled={working}
            onClick={() => change('claim')}
          >
            {labels.claim}
          </button>
        </>
      )}
      {assignment === 'mine' && !detail && !error && <p role="status">Abriendo caso…</p>}
      {assignment === 'mine' && detail && (
        <>
          <dl className="cr-summary">
            <div>
              <dt>Situación</dt>
              <dd>{relationships[detail.relationship]}</dd>
            </div>
            {detail.municipality && (
              <div>
                <dt>Municipio</dt>
                <dd>{detail.municipality}</dd>
              </div>
            )}
            <div>
              <dt>Relato</dt>
              <dd className="cr-narrative">{detail.description}</dd>
            </div>
            <div>
              <dt>Contacto seguro</dt>
              <dd>
                {detail.contact
                  ? `${channels[detail.contact.channel]} · ${detail.contact.destination} · ${detail.contact.safeTime}`
                  : 'No es seguro contactarle'}
              </dd>
            </div>
          </dl>
          {!confirm && status !== 'closed' && (
            <div className="cr-actions">
              {status === 'reviewing' &&
                ['release', 'refer'].map((action) => (
                  <button
                    type="button"
                    key={action}
                    className="cr-control"
                    onClick={() => setConfirm(action)}
                  >
                    {labels[action]}
                  </button>
                ))}
              <button type="button" className="cr-control" onClick={() => setConfirm('close')}>
                {labels.close}
              </button>
            </div>
          )}
          {confirm && (
            <div className="cr-summary cr-flow">
              <p>{explanations[confirm]}</p>
              <div className="cr-actions">
                <button
                  type="button"
                  className="cr-control"
                  disabled={working}
                  onClick={() => setConfirm(null)}
                >
                  Cancelar
                </button>
                <button
                  type="button"
                  className="cr-control cr-primary"
                  disabled={working}
                  onClick={() => change(confirm)}
                >
                  {working ? 'Guardando…' : labels[confirm]}
                </button>
              </div>
            </div>
          )}
        </>
      )}
    </section>
  );
}

function CaseInbox() {
  const [cursorStack, setCursorStack] = useState([undefined]);
  const [page, setPage] = useState(null);
  const [selected, setSelected] = useState(null);
  const [version, refresh] = useState(0);
  const [error, setError] = useState('');
  const cursor = cursorStack.at(-1);

  useEffect(() => {
    const controller = new AbortController();
    setSelected(null);
    setPage(null);
    setError('');
    listConfidentialCases(cursor, controller.signal)
      .then(setPage)
      .catch((failure) => {
        if (!controller.signal.aborted)
          setError(
            failure.response?.status === 403
              ? 'Tu cuenta no tiene permiso para consultar la bandeja.'
              : 'No pudimos cargar la bandeja. Inténtalo de nuevo.',
          );
      });
    return () => controller.abort();
  }, [cursor, version]);

  const selectedCase = page?.items.find((item) => item.folio === selected);
  return (
    <div className="cr cr-inbox">
      <header className="cr-inbox-header">
        <div>
          <h1>
            <LockKeyhole size={23} aria-hidden="true" /> Casos confidenciales
          </h1>
          <p>Reportes de violencia contra la mujer.</p>
        </div>
        <button className="cr-control" type="button" onClick={() => refresh((value) => value + 1)}>
          <RefreshCw size={16} aria-hidden="true" /> Actualizar
        </button>
      </header>
      {!page &&
        (error ? (
          <p role="alert" className="cr-error">
            {error}
          </p>
        ) : (
          <p role="status">Cargando bandeja…</p>
        ))}
      {selectedCase ? (
        <CaseDetail
          key={selectedCase.folio}
          summary={selectedCase}
          onBack={() => setSelected(null)}
          onChange={(next) => {
            setPage((current) => ({
              ...current,
              items: current.items.map((item) => (item.folio === next.folio ? next : item)),
            }));
          }}
        />
      ) : (
        page && (
          <section className="cr-panel cr-flow" aria-label="Bandeja de casos">
            {!page.items.length && <p>No hay casos en esta página.</p>}
            <ul className="cr-case-list">
              {page.items.map((item) => (
                <li key={item.folio}>
                  <div className="cr-case-meta">
                    <span className="cr-badge">{statuses[item.status]}</span>
                    <time dateTime={item.createdAt}>{formatCaseDate(item.createdAt)}</time>
                    <span className="cr-folio">{item.folio}</span>
                  </div>
                  {item.assignment === 'other' ? (
                    <span>Asignado a otro operador</span>
                  ) : (
                    <button
                      type="button"
                      className="cr-control"
                      onClick={() => setSelected(item.folio)}
                    >
                      {item.assignment === 'mine' ? 'Abrir mi caso' : 'Ver caso disponible'}
                    </button>
                  )}
                </li>
              ))}
            </ul>
            {(page.cursor || cursorStack.length > 1) && (
              <div className="cr-actions">
                <button
                  type="button"
                  className="cr-control"
                  disabled={cursorStack.length === 1}
                  onClick={() => setCursorStack((stack) => stack.slice(0, -1))}
                >
                  Anterior
                </button>
                <button
                  type="button"
                  className="cr-control"
                  disabled={!page.cursor}
                  onClick={() => setCursorStack((stack) => [...stack, page.cursor])}
                >
                  Siguiente
                </button>
              </div>
            )}
          </section>
        )
      )}
    </div>
  );
}

export default function AdminConfidentialReports() {
  const { canReview } = useOutletContext();
  if (canReview === null) return <p role="status">Verificando permisos…</p>;
  if (!canReview) return <p role="alert">Tu cuenta no tiene permiso para consultar la bandeja.</p>;
  return <CaseInbox />;
}
