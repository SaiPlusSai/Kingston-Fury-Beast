import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowLeft, ArrowRight, ArrowUpRight, LockKeyhole, Phone, Shield } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import {
  getConfidentialSettings,
  getConfidentialStatus,
  submitConfidentialReport,
} from '../../services/confidentialReportsApi';
import { channels, formatCaseDate, relationships, statuses } from './reportLabels';
import './confidentialReports.css';

const steps = ['Situación', 'Contacto seguro', 'Revisar y enviar'];
const initialDraft = {
  relationship: '',
  description: '',
  municipality: '',
  channel: '',
  destination: '',
  safeTime: '',
};

function HelpChannels() {
  return (
    <>
      <p>Si hay peligro inmediato, llama a la Policía cuando puedas hacerlo de forma segura.</p>
      <ul className="cr-resources">
        <li>
          <a href="tel:110" className="cr-control cr-urgent">
            <Phone size={18} aria-hidden="true" /> Policía Boliviana · 110
          </a>
        </li>
        <li>
          <a href="tel:800140348" className="cr-control">
            <Phone size={18} aria-hidden="true" /> FELCV · 800 14 0348
          </a>
        </li>
        <li>
          <strong>SLIM de tu municipio</strong>
          <p>Consulta orientación y servicios de apoyo cercanos.</p>
          <a href="https://mujersegura.org.bo/" rel="noreferrer" className="cr-text-link">
            Ver directorio de Mujer Segura
          </a>
        </li>
      </ul>
    </>
  );
}

function SituationFields({ draft, change }) {
  return (
    <>
      <fieldset className="cr-fields">
        <legend>¿A quién le ocurrió?</legend>
        {Object.entries(relationships).map(([value, label]) => (
          <label key={value} className="cr-choice">
            <input
              type="radio"
              name="relationship"
              value={value}
              checked={draft.relationship === value}
              onChange={change}
              required
            />
            {label}
          </label>
        ))}
      </fieldset>
      <label className="cr-field">
        Cuéntanos qué pasó
        <span>
          Comparte solo lo que consideres seguro. Evita nombres completos, documentos y direcciones
          exactas.
        </span>
        <textarea
          name="description"
          value={draft.description}
          onChange={change}
          minLength={10}
          maxLength={3000}
          rows={4}
          required
        />
      </label>
      <label className="cr-field">
        Municipio (opcional)
        <input name="municipality" value={draft.municipality} onChange={change} maxLength={100} />
      </label>
    </>
  );
}

function ContactFields({ draft, change }) {
  return (
    <>
      <fieldset className="cr-fields">
        <legend>¿Es seguro que el equipo se comunique contigo?</legend>
        {Object.entries({ '': 'No es seguro contactarme', ...channels }).map(([value, label]) => (
          <label key={value} className="cr-choice">
            <input
              type="radio"
              name="channel"
              value={value}
              checked={draft.channel === value}
              onChange={change}
            />
            {label}
          </label>
        ))}
      </fieldset>
      {draft.channel && (
        <>
          <label className="cr-field">
            {draft.channel === 'phone' ? 'Número seguro' : 'Correo seguro'}
            <input
              name="destination"
              type={draft.channel === 'phone' ? 'tel' : 'email'}
              pattern={
                draft.channel === 'phone' ? String.raw`\+?[0-9][0-9 \-]{5,22}[0-9]` : undefined
              }
              value={draft.destination}
              onChange={change}
              maxLength={draft.channel === 'phone' ? 24 : 254}
              required
            />
          </label>
          <label className="cr-field">
            Horario o indicaciones de contacto seguro
            <input
              name="safeTime"
              value={draft.safeTime}
              onChange={change}
              minLength={3}
              maxLength={120}
              required
            />
          </label>
        </>
      )}
    </>
  );
}

function Receipt({ item, submitted }) {
  return (
    <div className="cr-summary" role="status">
      <dl>
        <div>
          <dt>Estado</dt>
          <dd>{statuses[item.status]}</dd>
        </div>
        <div>
          <dt>Folio</dt>
          <dd className="cr-folio">{item.folio}</dd>
        </div>
        <div>
          <dt>Última actualización</dt>
          <dd>{formatCaseDate(item.updatedAt)}</dd>
        </div>
      </dl>
      {submitted && (
        <p>
          Guarda el folio solo si es seguro. Puedes usarlo con esta misma cuenta para consultar el
          estado.
        </p>
      )}
    </div>
  );
}

function ReportForm({ settings, onReceipt, onBack }) {
  const [step, setStep] = useState(0);
  const [draft, setDraft] = useState(initialDraft);
  const [acknowledged, setAcknowledged] = useState(false);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState('');
  const [locked, setLocked] = useState(false);
  const requestId = useRef(null);
  const pending = useRef(null);
  const stepHeading = useRef(null);

  useEffect(() => {
    stepHeading.current?.focus();
  }, [step]);
  useEffect(() => () => pending.current?.abort(), []);

  function change(event) {
    const { name, value } = event.target;
    setDraft((current) => ({
      ...current,
      [name]: value,
      ...(name === 'channel' && { destination: '', safeTime: '' }),
    }));
  }

  async function advance(event) {
    event.preventDefault();
    if (step < 2) {
      if (step === 0 && draft.description.trim().length < 10) {
        setError('Escribe al menos 10 caracteres sobre lo ocurrido.');
        return;
      }
      if (step === 1 && draft.channel && draft.safeTime.trim().length < 3) {
        setError('Indica un horario o instrucciones de contacto.');
        return;
      }
      setError('');
      setStep(step + 1);
      return;
    }
    if (pending.current) return;
    const controller = new AbortController();
    pending.current = controller;
    setSending(true);
    setError('');
    try {
      requestId.current ??= crypto.randomUUID();
      const result = await submitConfidentialReport(
        {
          requestId: requestId.current,
          relationship: draft.relationship,
          description: draft.description.trim(),
          municipality: draft.municipality.trim() || undefined,
          contact: draft.channel
            ? {
                channel: draft.channel,
                destination: draft.destination.trim(),
                safeTime: draft.safeTime.trim(),
              }
            : undefined,
          acknowledged,
        },
        controller.signal,
      );
      onReceipt(result);
    } catch (failure) {
      if (controller.signal.aborted) return;
      const status = failure.response?.status;
      setLocked(![401, 403, 422].includes(status));
      setError(
        status === 422
          ? 'Revisa el relato y los datos de contacto.'
          : status === 401 || status === 403
            ? 'Vuelve a iniciar sesión con tu cuenta ciudadana.'
            : 'No pudimos confirmar el envío. Puedes reintentarlo sin duplicar el reporte.',
      );
    } finally {
      pending.current = null;
      if (!controller.signal.aborted) setSending(false);
    }
  }

  return (
    <>
      <p className="cr-progress">
        Paso {step + 1} de {steps.length}
      </p>
      <h2 ref={stepHeading} tabIndex={-1}>
        {steps[step]}
      </h2>
      <form key={step} onSubmit={advance} autoComplete="off" className="cr-flow">
        {step === 0 && <SituationFields draft={draft} change={change} />}
        {step === 1 && <ContactFields draft={draft} change={change} />}
        {step === 2 && (
          <>
            <dl className="cr-summary">
              <div>
                <dt>Situación</dt>
                <dd>{relationships[draft.relationship]}</dd>
              </div>
              {draft.municipality && (
                <div>
                  <dt>Municipio</dt>
                  <dd>{draft.municipality}</dd>
                </div>
              )}
              <div>
                <dt>Relato</dt>
                <dd className="cr-narrative">{draft.description}</dd>
              </div>
              <div>
                <dt>Preferencia de contacto</dt>
                <dd>
                  {draft.channel
                    ? `${channels[draft.channel]} · ${draft.destination} · ${draft.safeTime}`
                    : 'No es seguro contactarme'}
                </dd>
              </div>
            </dl>
            <div>
              <p>
                Tu reporte lo revisará el equipo autorizado de HALO. Horario de revisión:{' '}
                {settings.hours}.
              </p>
              <p>
                El reporte se conserva durante {settings.retentionDays}{' '}
                {settings.retentionDays === 1 ? 'día' : 'días'}.
              </p>
            </div>
            <label className="cr-choice">
              <input
                type="checkbox"
                checked={acknowledged}
                onChange={(event) => setAcknowledged(event.target.checked)}
                required
                disabled={sending || locked}
              />
              Entiendo que este envío se registra en HALO y que las emergencias y denuncias formales
              se atienden por los canales oficiales.
            </label>
          </>
        )}
        {error && (
          <p role="alert" className="cr-error">
            {error}
          </p>
        )}
        <div className="cr-actions">
          <button
            className="cr-control"
            type="button"
            disabled={sending || locked}
            onClick={() => {
              setError('');
              if (step === 0) onBack();
              else setStep(step - 1);
            }}
          >
            Atrás
          </button>
          <button className="cr-control cr-primary" type="submit" disabled={sending}>
            {sending ? 'Enviando…' : step === 2 ? 'Enviar reporte' : 'Continuar'}{' '}
            <ArrowRight size={17} aria-hidden="true" />
          </button>
        </div>
      </form>
    </>
  );
}

function FollowUp() {
  const [folio, setFolio] = useState('');
  const [result, setResult] = useState(null);
  const [feedback, setFeedback] = useState('');
  const [loading, setLoading] = useState(false);
  const pending = useRef(null);
  useEffect(() => () => pending.current?.abort(), []);

  async function lookup(event) {
    event.preventDefault();
    if (pending.current) return;
    const controller = new AbortController();
    pending.current = controller;
    setResult(null);
    setFeedback('');
    setLoading(true);
    try {
      setResult(await getConfidentialStatus(folio.trim(), controller.signal));
    } catch (failure) {
      if (controller.signal.aborted) return;
      setFeedback(
        failure.response?.status === 404
          ? 'No encontramos un reporte con ese folio en tu cuenta.'
          : 'No pudimos consultar el estado. Inténtalo de nuevo.',
      );
    } finally {
      pending.current = null;
      if (!controller.signal.aborted) setLoading(false);
    }
  }

  return (
    <form onSubmit={lookup} autoComplete="off" className="cr-flow">
      <label className="cr-field">
        Folio del reporte
        <input
          value={folio}
          onChange={(event) => setFolio(event.target.value)}
          pattern="[a-fA-F0-9]{32}"
          maxLength={32}
          spellCheck={false}
          autoCapitalize="none"
          required
        />
      </label>
      <button className="cr-control cr-primary cr-fit" type="submit" disabled={loading}>
        {loading ? 'Consultando…' : 'Consultar estado'}
      </button>
      {feedback && (
        <p role="alert" className="cr-error">
          {feedback}
        </p>
      )}
      {result && <Receipt item={result} />}
    </form>
  );
}

export default function ConfidentialReportPage() {
  const { loading, isAuthenticated, isCitizen } = useAuth();
  const navigate = useNavigate();
  const [view, setView] = useState('home');
  const [settings, setSettings] = useState(null);
  const [receipt, setReceipt] = useState(null);
  const viewHeading = useRef(null);

  useEffect(() => {
    const controller = new AbortController();
    getConfidentialSettings(controller.signal)
      .then(setSettings)
      .catch(() => {
        if (!controller.signal.aborted) setSettings({ acceptingReports: false });
      });
    return () => controller.abort();
  }, []);
  useEffect(() => {
    viewHeading.current?.focus();
  }, [view]);

  function home() {
    setReceipt(null);
    setView('home');
  }

  function renderAccountAction(form) {
    if (loading) return <p role="status">Verificando tu sesión…</p>;
    if (!isAuthenticated)
      return (
        <Link
          className="cr-control cr-primary cr-fit"
          to="/login"
          state={{ from: { pathname: '/apoyo' } }}
        >
          Iniciar sesión
        </Link>
      );
    if (!isCitizen) return <p>Usa una cuenta ciudadana para acceder a esta opción.</p>;
    return form;
  }

  const titles = {
    home: 'Violencia contra la mujer',
    help: 'Necesito ayuda ahora',
    report: 'Reporte confidencial',
    status: 'Consultar mi reporte',
    receipt: 'Reporte recibido',
  };
  const hasFormNavigation =
    view === 'report' && settings?.acceptingReports && isCitizen && !loading;
  return (
    <div className="cr cr-page">
      <header className="cr-header">
        <Link to="/" replace className="cr-brand">
          <Shield size={20} aria-hidden="true" /> HALO
        </Link>
        <button
          className="cr-control"
          type="button"
          onClick={() => navigate('/', { replace: true })}
        >
          Salir rápido <ArrowUpRight size={17} aria-hidden="true" />
        </button>
      </header>
      <main className="cr-container">
        <div className="cr-panel">
          {view !== 'home' && !hasFormNavigation && (
            <button type="button" className="cr-back" onClick={home}>
              <ArrowLeft size={17} aria-hidden="true" /> Volver al inicio de ayuda
            </button>
          )}
          <h1 tabIndex={-1} ref={viewHeading}>
            {titles[view]}
          </h1>
          {view === 'home' && (
            <>
              <p>Encuentra ayuda o envía un reporte confidencial.</p>
              <div className="cr-options">
                <button
                  type="button"
                  className="cr-option cr-urgent"
                  onClick={() => setView('help')}
                >
                  <Phone aria-hidden="true" />
                  <span>
                    <strong>Necesito ayuda ahora</strong>
                    <small>Ver canales oficiales en Bolivia</small>
                  </span>
                  <ArrowRight size={18} aria-hidden="true" />
                </button>
                <button
                  type="button"
                  className="cr-option cr-accent"
                  onClick={() => setView('report')}
                >
                  <LockKeyhole aria-hidden="true" />
                  <span>
                    <strong>Enviar un reporte confidencial</strong>
                    <small>Tú eliges si podemos contactarte</small>
                  </span>
                  <ArrowRight size={18} aria-hidden="true" />
                </button>
              </div>
              <button type="button" className="cr-back" onClick={() => setView('status')}>
                Consultar un reporte con mi folio <ArrowRight size={16} aria-hidden="true" />
              </button>
            </>
          )}
          {view === 'help' && <HelpChannels />}
          {view === 'report' &&
            (!settings ? (
              <p role="status">Verificando disponibilidad…</p>
            ) : settings.acceptingReports ? (
              renderAccountAction(
                <ReportForm
                  settings={settings}
                  onBack={home}
                  onReceipt={(item) => {
                    setReceipt(item);
                    setView('receipt');
                  }}
                />,
              )
            ) : (
              <div className="cr-flow">
                <p>
                  La recepción de reportes en HALO está deshabilitada. Puedes consultar los canales
                  oficiales.
                </p>
                <button
                  type="button"
                  className="cr-control cr-urgent cr-fit"
                  onClick={() => setView('help')}
                >
                  Ver canales de atención
                </button>
              </div>
            ))}
          {view === 'status' && renderAccountAction(<FollowUp />)}
          {view === 'receipt' && <Receipt item={receipt} submitted />}
        </div>
        <p className="cr-privacy">
          Salir rápido te lleva al inicio de HALO. El historial del navegador puede conservar la
          visita.
        </p>
      </main>
    </div>
  );
}
