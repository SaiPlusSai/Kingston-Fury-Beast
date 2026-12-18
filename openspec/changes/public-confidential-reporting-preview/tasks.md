# Tasks

## 1. Vista previa pública aislada

- [ ] 1.1 Add a lightweight frontend component-test setup for Vite and verify its test command runs without changing the production bundle.
- [ ] 1.2 Build the `/apoyo/demo` page with fixed synthetic content, step navigation, a persistent disclosure, and accessible emergency channels; add component tests for every step, missing personal-data inputs, and the explicit no-send ending.
- [ ] 1.3 Add the public route and a link from `/apoyo`; add a route test proving anonymous direct access works and the existing `/apoyo` flow remains separate.
- [ ] 1.4 Verify with tests that traversing the preview makes no confidential-report API calls and writes nothing to browser storage; document the preview and its limits in `docs/reporte_confidencial.md`.

## 2. Validación y publicación

- [ ] 2.1 Run the frontend test suite and production build; verify the preview directly in a browser and confirm the warning and emergency channels remain visible throughout.
- [ ] 2.2 After review approval, release only the frontend through the approved frontend workflow; verify `/apoyo/demo` loads in production and the real confidential-report API remains disabled.
