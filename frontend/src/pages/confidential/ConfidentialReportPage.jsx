import { useCallback, useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowUpRight, ShieldAlert, Send } from 'lucide-react';
import Card, { CardHeader, CardTitle, CardContent } from '../../components/ui/Card';
import Button from '../../components/ui/Button';
import ConfidentialLocationPicker from './ConfidentialLocationPicker';
import {
  getConfidentialSettings,
  getConfidentialStatus,
  submitConfidentialReport,
} from '../../services/confidentialReportsApi';
import { categories, channels, formatCaseDate, relationships, statuses } from './reportLabels';
import './confidentialReports.css';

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
      {submitted && <p>Guarda el folio solo si es seguro. Puedes consultarlo con esta cuenta.</p>}
    </div>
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
      <Button type="submit" className="self-start" isLoading={loading}>
        Consultar estado
      </Button>
      {feedback && (
        <p role="alert" className="cr-error">
          {feedback}
        </p>
      )}
      {result && <Receipt item={result} />}
    </form>
  );
}

const emptyDraft = {
  title: '',
  category: '',
  description: '',
  relationship: 'undisclosed',
  reference: '',
  channel: '',
  destination: '',
  safeTime: '',
};

function ReportForm({ settings }) {
  const [draft, setDraft] = useState(emptyDraft);
  const [location, setLocation] = useState(null);
  const [confirmed, setConfirmed] = useState(false);
  const [sending, setSending] = useState(false);
  const [locked, setLocked] = useState(false);
  const [error, setError] = useState('');
  const [receipt, setReceipt] = useState(null);
  const [followUp, setFollowUp] = useState(false);
  const [formKey, setFormKey] = useState(0);
  const requestId = useRef(null);
  const pending = useRef(null);

  useEffect(() => () => pending.current?.abort(), []);

  const changeLocation = useCallback((point) => {
    setLocation(point);
    setConfirmed(false);
    requestId.current = null;
  }, []);

  function change(event) {
    const { name, value } = event.target;
    setDraft((current) => ({
      ...current,
      [name]: value,
      ...(name === 'channel' && { destination: '', safeTime: '' }),
    }));
    setError('');
    requestId.current = null;
  }

  async function submit(event) {
    event.preventDefault();
    if (pending.current || !location || !confirmed) return;
    if (draft.title.trim().length < 5 || draft.description.trim().length < 10) {
      setError('Escribe un título de al menos 5 caracteres y una descripción de al menos 10.');
      return;
    }
    const controller = new AbortController();
    pending.current = controller;
    setSending(true);
    setError('');
    try {
      requestId.current ??= crypto.randomUUID();
      const result = await submitConfidentialReport(
        {
          requestId: requestId.current,
          title: draft.title.trim(),
          category: draft.category,
          description: draft.description.trim(),
          relationship: draft.relationship,
          reference: draft.reference.trim() || undefined,
          contact: draft.channel
            ? {
                channel: draft.channel,
                destination: draft.destination.trim(),
                safeTime: draft.safeTime.trim(),
              }
            : undefined,
          location,
          acknowledged: true,
        },
        controller.signal,
      );
      setReceipt(result);
      setLocked(false);
      setDraft(emptyDraft);
      setLocation(null);
      setConfirmed(false);
    } catch (failure) {
      if (controller.signal.aborted) return;
      const status = failure.response?.status;
      setLocked(![401, 403, 422].includes(status));
      setError(
        status === 422
          ? 'Revisa los datos y la ubicación antes de enviar.'
          : status === 401 || status === 403
            ? 'Tu sesión no permite enviar este reporte. Inicia sesión de nuevo.'
            : 'No pudimos confirmar el envío. Reintenta para evitar duplicados.',
      );
    } finally {
      pending.current = null;
      if (!controller.signal.aborted) setSending(false);
    }
  }

  if (receipt)
    return (
      <Card>
        <CardContent className="cr-flow">
          <h2>Reporte recibido</h2>
          <Receipt item={receipt} submitted />
          <Button
            variant="secondary"
            className="cr-fit"
            onClick={() => {
              setReceipt(null);
              setError('');
              requestId.current = null;
              setFormKey((key) => key + 1);
            }}
          >
            Crear otro reporte
          </Button>
        </CardContent>
      </Card>
    );

  return (
    <>
      <form className="cr-flow" onSubmit={submit} autoComplete="off">
        <Card>
          <CardHeader>
            <CardTitle>Datos del reporte</CardTitle>
          </CardHeader>
          <CardContent>
            <fieldset className="cr-flow" disabled={sending || locked}>
              <label className="cr-field">
                Título del reporte
                <input
                  name="title"
                  value={draft.title}
                  onChange={change}
                  minLength={5}
                  maxLength={120}
                  placeholder="Ej. Agresión en una parada de transporte"
                  required
                />
              </label>
              <label className="cr-field">
                Tipo de violencia
                <select name="category" value={draft.category} onChange={change} required>
                  <option value="">Selecciona una opción</option>
                  {Object.entries(categories).map(([value, label]) => (
                    <option key={value} value={value}>
                      {label}
                    </option>
                  ))}
                </select>
              </label>
              <label className="cr-field">
                Descripción de lo ocurrido
                <span>
                  Cuenta lo que consideres seguro. Evita nombres completos y datos de
                  identificación.
                </span>
                <textarea
                  name="description"
                  value={draft.description}
                  onChange={change}
                  minLength={10}
                  maxLength={3000}
                  rows={5}
                  required
                />
              </label>
              <label className="cr-field">
                ¿A quién le ocurrió?
                <select name="relationship" value={draft.relationship} onChange={change}>
                  {Object.entries(relationships).map(([value, label]) => (
                    <option key={value} value={value}>
                      {label}
                    </option>
                  ))}
                </select>
              </label>
            </fieldset>
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle>Ubicación del hecho</CardTitle>
          </CardHeader>
          <CardContent className="cr-flow">
            <ConfidentialLocationPicker
              key={formKey}
              value={location}
              onChange={changeLocation}
              disabled={sending || locked}
            />
            <label className="cr-field">
              Referencia del lugar (opcional)
              <input
                name="reference"
                value={draft.reference}
                onChange={change}
                maxLength={160}
                placeholder="Ej. Cerca de la parada de transporte"
                disabled={sending || locked}
              />
            </label>
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle>Contacto seguro</CardTitle>
          </CardHeader>
          <CardContent>
            <fieldset className="cr-flow" disabled={sending || locked}>
              <p>Solo añade un medio de contacto si es seguro para ti.</p>
              <label className="cr-field">
                Medio de contacto
                <select name="channel" value={draft.channel} onChange={change}>
                  <option value="">No deseo compartir contacto</option>
                  {Object.entries(channels).map(([value, label]) => (
                    <option key={value} value={value}>
                      {label}
                    </option>
                  ))}
                </select>
              </label>
              {draft.channel && (
                <>
                  <label className="cr-field">
                    {draft.channel === 'phone' ? 'Número seguro' : 'Correo seguro'}
                    <input
                      name="destination"
                      type={draft.channel === 'phone' ? 'tel' : 'email'}
                      value={draft.destination}
                      onChange={change}
                      maxLength={draft.channel === 'phone' ? 24 : 254}
                      pattern={
                        draft.channel === 'phone'
                          ? String.raw`\+?[0-9][0-9 \-]{5,22}[0-9]`
                          : undefined
                      }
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
            </fieldset>
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle>Revisar y enviar</CardTitle>
          </CardHeader>
          <CardContent className="cr-flow">
            <p>
              Revisa el título, la descripción y el punto seleccionado antes de compartirlos con el
              equipo autorizado.
            </p>
            <p>Este reporte no sustituye una denuncia ni un servicio de emergencia.</p>
            <p>
              Horario de revisión {settings.hours}. Conservación de {settings.retentionDays}{' '}
              {settings.retentionDays === 1 ? 'día' : 'días'}.
            </p>
            <label className="cr-check">
              <input
                type="checkbox"
                checked={confirmed}
                onChange={(event) => setConfirmed(event.target.checked)}
                disabled={!location || sending || locked}
                required
              />
              Confirmo que el punto seleccionado corresponde al lugar del hecho.
            </label>
            {error && (
              <p role="alert" className="cr-error">
                {error}
              </p>
            )}
            <Button
              type="submit"
              className="cr-fit"
              leftIcon={<Send size={17} />}
              disabled={!location || !confirmed || sending}
              isLoading={sending}
            >
              {locked ? 'Reintentar envío' : 'Enviar reporte'}
            </Button>
          </CardContent>
        </Card>
      </form>
      {!locked && !sending && (
        <Card className="mt-4">
          <CardContent>
            <Button variant="ghost" onClick={() => setFollowUp(!followUp)}>
              {followUp ? 'Cerrar consulta de folio' : 'Consultar con mi folio'}
            </Button>
            {followUp && <FollowUp />}
          </CardContent>
        </Card>
      )}
    </>
  );
}

export default function ConfidentialReportPage() {
  const navigate = useNavigate();
  const [settings, setSettings] = useState(null);
  useEffect(() => {
    const controller = new AbortController();
    getConfidentialSettings(controller.signal)
      .then(setSettings)
      .catch(() => {
        if (!controller.signal.aborted) setSettings({ acceptingReports: false });
      });
    return () => controller.abort();
  }, []);
  return (
    <div className="cr max-w-3xl mx-auto py-6 sm:py-10 px-4">
      <div className="mb-8 flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <div className="h-12 w-12 shrink-0 rounded-2xl bg-pink-500/10 border border-pink-500/20 flex items-center justify-center">
            <ShieldAlert className="h-6 w-6 text-pink-600 dark:text-pink-300" aria-hidden="true" />
          </div>
          <div>
            <h1 className="text-2xl sm:text-3xl font-bold text-text-primary font-display tracking-tight">
              Reportar violencia contra la mujer
            </h1>
            <p className="text-sm text-text-secondary">
              Describe el hecho y confirma su ubicación de forma confidencial.
            </p>
          </div>
        </div>
        <Button
          variant="secondary"
          onClick={() => navigate('/dashboard', { replace: true })}
          rightIcon={<ArrowUpRight size={16} />}
        >
          Salir rápido
        </Button>
      </div>
      {!settings ? (
        <p role="status">Verificando disponibilidad…</p>
      ) : settings.acceptingReports ? (
        <ReportForm settings={settings} />
      ) : (
        <Card>
          <CardContent>
            <p role="status">La recepción de reportes está temporalmente deshabilitada.</p>
          </CardContent>
        </Card>
      )}
      <p className="cr-privacy">
        Salir rápido vuelve al panel. El historial del navegador puede conservar la visita.
      </p>
    </div>
  );
}
