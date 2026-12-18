import { Script } from 'node:vm';
import {
  mapSource,
  workerSource,
} from '../components/maps/mapAssets.generated';
import { mapDocument } from '../components/maps/mapDocument';

test('embeds executable MapLibre and worker scripts in the native map document', () => {
  expect(typeof mapSource).toBe('string');
  expect(typeof workerSource).toBe('string');
  expect(mapSource).toContain('maplibregl');
  expect(workerSource).toContain('maplibregl');
  const scripts = [...mapDocument.matchAll(/<script>([\s\S]*?)<\/script>/g)];
  expect(scripts).toHaveLength(2);
  for (const [, script] of scripts)
    expect(() => new Script(script)).not.toThrow();
  expect(mapDocument).toContain('window.haloUpdate = update');
});
