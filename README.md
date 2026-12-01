# React + TypeScript + Vite

This template provides a minimal setup to get React working in Vite with HMR and some Oxlint rules.

Currently, two official plugins are available:

- [@vitejs/plugin-react](https://github.com/vitejs/vite-plugin-react/blob/main/packages/plugin-react) uses [Oxc](https://oxc.rs)
- [@vitejs/plugin-react-swc](https://github.com/vitejs/vite-plugin-react/blob/main/packages/plugin-react-swc) uses [SWC](https://swc.rs/)

## React Compiler

The React Compiler is not enabled on this template because of its impact on dev & build performances. To add it, see [this documentation](https://react.dev/learn/react-compiler/installation).

## Expanding the Oxlint configuration

If you are developing a production application, we recommend enabling type-aware lint rules by installing `tsrs` and editing `.oxlintrc.json`:

```json
{
  "$schema": "./node_modules/oxlint/configuration_schema.json",
  "plugins": ["react", "typescript", "oxc"],
  "options": {
    "typeAware": true
  },
  "rules": {
    "react/rules-of-hooks": "error",
    "react/only-export-components": ["warn", { "allowConstantExport": true }]
  }
}
```

See the [Oxlint rules documentation](https://oxc.rs/docs/guide/usage/linter/rules) for the full list of rules and categories.

## Phase 3 Additions
- **Exercise animations**: `src/components/ExerciseAnimation.tsx` loops the start/end photo of each exercise (tap to pause, respects reduced-motion). Shown in the exercise detail sheet and as a small thumbnail in the workout player.
- **Instructions**: step-by-step "How to do it" list in the detail sheet (first 3 steps, "Show all steps" for the rest).
- **Downloaded media, not hot-linked**: images live in `public/media/exercises/<id>/` and are described by `src/data/exercise-media.json`.

### Fetching the images
```bash
npm run media            # download + match (skips files that already exist)
npm run media -- --force # re-download everything
```
The script prints candidates and a report. If an exercise is UNMATCHED or matched to the wrong exercise, edit `scripts/media-map.json` (set `dbId`, or better `search` words) and run again with `--force`. Then open `public/media/exercises/` and check each picture shows the right exercise.

Exercises without media still work: the sheet shows a placeholder.

### Credit
Exercise images and instructions: [Free Exercise DB](https://github.com/yuhonas/free-exercise-db) (Unlicense). Re-check image rights before any public/commercial release.
