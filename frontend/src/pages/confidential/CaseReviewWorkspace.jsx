import { useEffect, useRef, useState } from 'react';
import { saveConfidentialReview } from '../../services/confidentialReportsApi';
import Button from '../../components/ui/Button';
import { formatCaseDate, formatFollowUpDate, priorities } from './reportLabels';

export default function CaseReviewWorkspace({ detail, status, onSaved, onRefresh }) {
  const [priority, setPriority] = useState(detail.review.priority);
  const [nextAction, setNextAction] = useState(detail.review.nextAction);
  const [followUpDate, setFollowUpDate] = useState(detail.review.followUpDate || '');
  const [note, setNote] = useState('');
  const [error, setError] = useState('');
  const [saved, setSaved] = useState(false);
  const [saving, setSaving] = useState(false);
  const pending = useRef(null);
  useEffect(() => () => pending.current?.abort(), []);

  async function submit(event) {
    event.preventDefault();
    if (pending.current || nextAction.trim().length < 3) return;
    const controller = new AbortController();
    pending.current = controller;
    setSaving(true);
    setError('');
    setSaved(false);
    try {
      const result = await saveConfidentialReview(
        detail.folio,
        {
          revision: detail.revision,
          priority,
          nextAction: nextAction.trim(),
          followUpDate,
          note: note.trim(),
        },
        controller.signal,
      );
      onSaved(result);
      setNote('');
      setSaved(true);
    } catch (failure) {
      if (controller.signal.aborted) return;
      setError(
        failure.response?.status === 409
          ? 'El reporte cambió o alcanzó el límite de notas. Actualiza la bandeja.'
          : 'No pudimos guardar la revisión. Actualiza la bandeja antes de reintentar.',
      );
    } finally {
      pending.current = null;
      if (!controller.signal.aborted) setSaving(false);
    }
  }

  const notes = detail.review.notes;
  return (
    <section className="cr-panel cr-flow" aria-label="Seguimiento interno">
      <h3>Seguimiento interno</h3>
      <p>
        Valora el caso según el protocolo de tu institución. El plan se registra en la bandeja y no
        ejecuta acciones automáticamente.
      </p>
      {status === 'closed' && (
        <dl className="cr-summary">
          <div>
            <dt>Prioridad</dt>
            <dd>{priorities[detail.review.priority]}</dd>
          </div>
          {detail.review.nextAction && (
            <div>
              <dt>Última acción prevista</dt>
              <dd>{detail.review.nextAction}</dd>
            </div>
          )}
          {detail.review.followUpDate && (
            <div>
              <dt>Fecha de seguimiento</dt>
              <dd>{formatFollowUpDate(detail.review.followUpDate)}</dd>
            </div>
          )}
        </dl>
      )}
      {status !== 'closed' && (
        <form className="cr-flow" onSubmit={submit}>
          <fieldset disabled={saving} className="cr-flow">
            <label className="cr-field">
              Prioridad de revisión
              <select
                value={priority}
                onChange={(event) => {
                  setPriority(event.target.value);
                  setSaved(false);
                }}
                required
              >
                <option value="unassessed" disabled>
                  Selecciona una prioridad
                </option>
                {['urgent', 'high', 'normal'].map((value) => (
                  <option key={value} value={value}>
                    {priorities[value]}
                  </option>
                ))}
              </select>
            </label>
            <label className="cr-field">
              Próxima acción
              <input
                value={nextAction}
                onChange={(event) => {
                  setNextAction(event.target.value);
                  setSaved(false);
                }}
                minLength={3}
                maxLength={300}
                placeholder="Ej. Valorar contacto seguro según protocolo"
                required
              />
            </label>
            <div className="cr-actions" aria-label="Sugerencias de próxima acción">
              {[
                'Revisar información disponible',
                'Valorar contacto seguro',
                'Coordinar atención según protocolo',
                'Dar seguimiento',
              ].map((action) => (
                <button
                  type="button"
                  className="cr-suggestion"
                  key={action}
                  onClick={() => {
                    setNextAction(action);
                    setSaved(false);
                  }}
                >
                  {action}
                </button>
              ))}
            </div>
            <label className="cr-field">
              Fecha de seguimiento (opcional)
              <input
                type="date"
                value={followUpDate}
                onChange={(event) => {
                  setFollowUpDate(event.target.value);
                  setSaved(false);
                }}
              />
              <span>Se muestra en la bandeja. HALO no envía recordatorios automáticos.</span>
            </label>
            <label className="cr-field">
              Nota interna (opcional)
              <textarea
                value={note}
                onChange={(event) => {
                  setNote(event.target.value);
                  setSaved(false);
                }}
                maxLength={1500}
                rows={3}
                disabled={notes.length >= 50}
                placeholder="Registra la gestión realizada sin añadir datos innecesarios."
              />
              {notes.length >= 50 && <span>Se alcanzó el límite de notas de este reporte.</span>}
            </label>
            <Button type="submit" className="cr-fit" isLoading={saving}>
              Guardar seguimiento
            </Button>
          </fieldset>
        </form>
      )}
      {error && (
        <div role="alert" className="cr-error">
          <p>{error}</p>
          <Button variant="secondary" onClick={onRefresh}>
            Actualizar bandeja
          </Button>
        </div>
      )}
      {saved && <p role="status">Seguimiento guardado.</p>}
      <h3>Notas internas</h3>
      {!notes.length && <p>No hay notas registradas.</p>}
      {notes.length > 0 && (
        <ol className="cr-flow">
          {[...notes].reverse().map((entry, index) => (
            <li className="cr-summary" key={entry.createdAt + '-' + index}>
              <p>
                <time dateTime={entry.createdAt}>{formatCaseDate(entry.createdAt)}</time> · Operador{' '}
                {entry.actorId}
              </p>
              <p className="cr-narrative">{entry.text}</p>
            </li>
          ))}
        </ol>
      )}
    </section>
  );
}
