import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useOutletContext } from 'react-router-dom';
import { LockKeyhole, RefreshCw } from 'lucide-react';
import AwsLocationMap from '../../components/common/AwsLocationMap';
import MapAvailabilityBoundary from '../../components/common/MapAvailabilityBoundary';
import CaseLocationMap from './CaseLocationMap';
import CaseReviewWorkspace from './CaseReviewWorkspace';
import {
  getConfidentialCase,
  listConfidentialCases,
  updateConfidentialCase,
} from '../../services/confidentialReportsApi';
import {
  categories,
  channels,
  formatCaseDate,
  formatFollowUpDate,
  priorities,
  relationships,
  statuses,
} from './reportLabels';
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

function ConfidentialCasesMap({ items, onSelect }) {
  const [map, setMap] = useState(null);
  const markers = useMemo(
    () =>
      items
        .filter(
          ({ location }) =>
            location && Number.isFinite(location.latitude) && Number.isFinite(location.longitude),
        )
        .map((item) => ({
          latitude: Math.max(-85.0511, Math.min(85.0511, item.location.latitude)),
          longitude: item.location.longitude,
          color: '#a32c67',
          rawData: item,
        })),
    [items],
  );
  const select = useCallback(
    (item) => {
      if (item.assignment !== 'other') onSelect(item.folio);
    },
    [onSelect],
  );

  useEffect(() => {
    if (!map || !markers.length) return;
    const points = markers.map(({ longitude, latitude }) => [longitude, latitude]);
    if (points.length === 1) map.jumpTo({ center: points[0], zoom: 15 });
    else {
      const bounds = points.reduce(
        (box, point) => [
          [Math.min(box[0][0], point[0]), Math.min(box[0][1], point[1])],
          [Math.max(box[1][0], point[0]), Math.max(box[1][1], point[1])],
        ],
        [points[0], points[0]],
      );
      map.fitBounds(bounds, { padding: 45, maxZoom: 16, duration: 0 });
    }
  }, [map, markers]);

  return (
    <section className="cr-panel cr-flow" aria-label="Mapa privado de casos">
      <h2>Mapa privado de casos</h2>
      <p>
        Los puntos rosas corresponden a los reportes visibles. Solo el equipo autorizado puede
        verlos.
      </p>
      <div className="h-80 rounded-xl overflow-hidden border border-border-light">
        <MapAvailabilityBoundary
          fallback={
            <p role="alert">
              El mapa no está disponible. Los reportes siguen accesibles en la lista.
            </p>
          }
        >
          <AwsLocationMap
            centerOnUserLocation={false}
            showUserLocationMarker={false}
            markers={markers}
            onMapReady={setMap}
            onMarkerClick={select}
          />
        </MapAvailabilityBoundary>
      </div>
      {!markers.length && <p>No hay ubicaciones disponibles en esta página.</p>}
    </section>
  );
}

function CaseDetail({ summary, onChange, onBack, onRefresh }) {
  const [detail, setDetail] = useState(null);
  const [error, setError] = useState('');
  const [confirm, setConfirm] = useState(null);
  const [working, setWorking] = useState(false);
  const [detailVersion, refreshDetail] = useState(0);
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
  }, [folio, assignment, detailVersion]);

  async function change(action) {
    if (pending.current) return;
    const controller = new AbortController();
    pending.current = controller;
    setWorking(true);
    setError('');
    try {
      const result = await updateConfidentialCase(folio, action, controller.signal);
      setDetail(null);
      refreshDetail((version) => version + 1);
      onChange({
        ...result,
        assignment: action === 'release' ? 'available' : 'mine',
      });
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
        Detalle del reporte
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
          <p>Toma el caso para abrir sus detalles.</p>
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
          <CaseLocationMap location={detail.location} reference={detail.reference} />
          <dl className="cr-summary">
            {detail.title && (
              <div>
                <dt>Título del reporte</dt>
                <dd>{detail.title}</dd>
              </div>
            )}
            {detail.category && (
              <div>
                <dt>Tipo de violencia</dt>
                <dd>{categories[detail.category]}</dd>
              </div>
            )}
            {detail.relationship && (
              <div>
                <dt>Situación</dt>
                <dd>{relationships[detail.relationship]}</dd>
              </div>
            )}
            {detail.municipality && (
              <div>
                <dt>Municipio</dt>
                <dd>{detail.municipality}</dd>
              </div>
            )}
            {detail.description && (
              <div>
                <dt>Relato</dt>
                <dd className="cr-narrative">{detail.description}</dd>
              </div>
            )}
            {detail.description && (
              <div>
                <dt>Contacto seguro</dt>
                <dd>
                  {detail.contact
                    ? `${channels[detail.contact.channel]} · ${detail.contact.destination} · ${detail.contact.safeTime}`
                    : 'No se compartió un contacto seguro'}
                </dd>
              </div>
            )}
          </dl>
          <CaseReviewWorkspace
            detail={detail}
            status={status}
            onRefresh={onRefresh}
            onSaved={(result) => {
              setDetail((current) => ({ ...current, ...result }));
              onChange({
                folio,
                priority: result.review.priority,
                followUpDate: result.review.followUpDate || null,
              });
            }}
          />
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
  const [filter, setFilter] = useState('all');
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
  const today = new Date().toLocaleDateString('sv-SE', { timeZone: 'America/La_Paz' });
  const filters = [
    ['received', 'Recibidos', (item) => item.status === 'received'],
    ['reviewing', 'En revisión', (item) => item.status === 'reviewing'],
    [
      'urgent',
      'Prioridad urgente',
      (item) => item.priority === 'urgent' && item.status !== 'closed',
    ],
    [
      'due',
      'Seguimientos para hoy o vencidos',
      (item) => item.followUpDate && item.followUpDate <= today && item.status !== 'closed',
    ],
  ];
  const matches = filters.find(([key]) => key === filter)?.[2];
  const visibleItems = matches ? (page?.items || []).filter(matches) : page?.items || [];
  return (
    <div className="cr cr-inbox">
      <header className="cr-inbox-header">
        <div>
          <h1>
            <LockKeyhole size={23} aria-hidden="true" /> Reportes de violencia contra la mujer
          </h1>
          <p>Bandeja privada para personal autorizado.</p>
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
          onRefresh={() => refresh((value) => value + 1)}
          onChange={(next) => {
            setPage((current) => ({
              ...current,
              items: current.items.map((item) =>
                item.folio === next.folio ? { ...item, ...next } : item,
              ),
            }));
          }}
        />
      ) : (
        page && (
          <>
            <section className="cr-panel cr-flow" aria-label="Resumen de la página">
              <h2>Resumen de esta página</h2>
              <p>Selecciona una categoría para filtrar el mapa y la lista de esta página.</p>
              <div className="cr-overview">
                {filters.map(([key, label, predicate]) => (
                  <button
                    type="button"
                    key={key}
                    aria-pressed={filter === key}
                    onClick={() => setFilter(filter === key ? 'all' : key)}
                  >
                    <strong>{page.items.filter(predicate).length}</strong>
                    <span>{label}</span>
                  </button>
                ))}
              </div>
              {filter !== 'all' && (
                <button type="button" className="cr-back cr-fit" onClick={() => setFilter('all')}>
                  Mostrar todos
                </button>
              )}
            </section>
            <ConfidentialCasesMap items={visibleItems} onSelect={setSelected} />
            <section className="cr-panel cr-flow" aria-label="Bandeja de casos">
              {!visibleItems.length && <p>No hay casos que coincidan en esta página.</p>}
              <ul className="cr-case-list">
                {visibleItems.map((item) => (
                  <li key={item.folio}>
                    <div className="cr-case-meta">
                      <span className="cr-badge">{statuses[item.status]}</span>
                      <strong>{item.title || 'Reporte anterior sin título'}</strong>
                      {item.category && <span>{categories[item.category]}</span>}
                      <span>Prioridad · {priorities[item.priority] || priorities.unassessed}</span>
                      {item.followUpDate && (
                        <span>Seguimiento · {formatFollowUpDate(item.followUpDate)}</span>
                      )}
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
          </>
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
