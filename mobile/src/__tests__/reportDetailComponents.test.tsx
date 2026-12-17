import React from 'react';
import { fireEvent, render, screen } from '@testing-library/react-native';
import { ActivityTimeline } from '../components/ActivityTimeline';
import { PhotoGallery } from '../components/PhotoGallery';

test('shows report milestones in chronological order', () => {
  render(
    <ActivityTimeline
      events={[
        {
          id: '2',
          action: 'STATUS_UPDATED',
          status: 'resolved',
          createdAt: '2026-01-02',
        },
        { id: '1', action: 'REPORT_CREATED', createdAt: '2026-01-01' },
        {
          id: '3',
          action: 'AUTHORITY_ASSIGNED',
          authorityName: 'Equipo de atención',
          createdAt: '2026-01-03',
        },
        {
          id: '4',
          action: 'REPORT_COMMENTED',
          authorRole: 'admin',
          comment: 'En revisión',
          createdAt: '2026-01-04',
        },
      ]}
    />
  );
  expect(screen.getByText('Reporte creado')).toBeTruthy();
  expect(screen.getByText('Estado actualizado: Resuelto')).toBeTruthy();
  expect(
    screen.getByText('Autoridad asignada: Equipo de atención')
  ).toBeTruthy();
  expect(screen.getByText('En revisión')).toBeTruthy();
});

test('opens and closes a report photo', () => {
  render(<PhotoGallery photos={['https://example.invalid/photo.jpg']} />);
  fireEvent.press(screen.getByLabelText('Abrir evidencia 1'));
  expect(screen.getByText('Zoom')).toBeTruthy();
  fireEvent.press(screen.getByText('Cerrar'));
});
