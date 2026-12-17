## Purpose

Ofrecer una búsqueda autenticada de referencias geográficas para la preparación de reportes en La Paz.

## ADDED Requirements

### Requirement: Búsqueda delimitada

La API SHALL limitar los resultados al área configurada cuando se indique el alcance La Paz.

#### Scenario: Referencia urbana

- **WHEN** una persona autenticada busca una referencia con el alcance la-paz
- **THEN** la API consulta Amazon Location y devuelve únicamente lugares con coordenadas dentro del área de búsqueda
