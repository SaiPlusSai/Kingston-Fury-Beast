import { cleanLocationReference, summarizeProblem } from './reportDraft';
import { categories, type ReportItem } from '../types/report';

const normalize = (value: string) =>
  value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim();

// Older chat drafts could store the incident narrative inside the address.
// Present a cleaned version without changing the stored report or its coordinates.
export function reportPresentation(
  report: Pick<
    ReportItem,
    'title' | 'description' | 'location' | 'exactZone' | 'category'
  >
) {
  const original = report.location || report.exactZone || '';
  const location = cleanLocationReference(original);
  const category = categories.find(([key]) => key === report.category)?.[0];
  const contaminated = !!original && location !== original.trim();
  const copiedTitle = normalize(report.description).startsWith(
    normalize(report.title)
  );
  const title =
    contaminated && copiedTitle && category
      ? summarizeProblem(report.description, location, category)
      : report.title;
  return { title, location };
}
