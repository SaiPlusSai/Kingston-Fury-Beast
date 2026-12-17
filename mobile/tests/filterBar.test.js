import React from 'react';
import { fireEvent, render, screen } from '@testing-library/react-native';
import { FilterBar } from '../src/components/FilterBar';

test('toggles multiple selections and clears a group', () => {
  const statuses = jest.fn();
  const categories = jest.fn();
  render(
    <FilterBar
      selectedStatuses={['pending']}
      selectedCategories={['incendio']}
      onStatusesChange={statuses}
      onCategoriesChange={categories}
    />
  );
  fireEvent.press(screen.getByLabelText('Resuelto'));
  expect(statuses).toHaveBeenCalledWith(['pending', 'resolved']);
  fireEvent.press(screen.getByLabelText('Inundación'));
  expect(categories).toHaveBeenCalledWith(['incendio', 'inundacion']);
  fireEvent.press(screen.getByLabelText('Pendiente'));
  expect(statuses).toHaveBeenLastCalledWith([]);
});
