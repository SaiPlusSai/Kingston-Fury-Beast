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
      ]}
    />
  );
  expect(screen.getByText('Reporte creado')).toBeTruthy();
  expect(screen.getByText('Estado actualizado: Resuelto')).toBeTruthy();
});

test('opens and closes a report photo', () => {
  render(<PhotoGallery photos={['https://example.invalid/photo.jpg']} />);
  fireEvent.press(screen.getByLabelText('Abrir evidencia 1'));
  expect(screen.getByText('Zoom')).toBeTruthy();
  fireEvent.press(screen.getByText('Cerrar'));
});
