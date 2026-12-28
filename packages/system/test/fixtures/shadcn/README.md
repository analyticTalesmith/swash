# shadcn stylesheets, as fixtures

From [shadcn/ui](https://github.com/shadcn-ui/ui), MIT, copyright (c) 2023 shadcn (`LICENSE.md` here). Test data
only: nothing here ships in the plugin.

- `globals-4.24.1.css`: what the `shadcn` CLI 4.24.1 (released 2026-12-04, the latest on 2026-12-23) writes for a
  Vite app with the neutral base color, copied from `examples/sample-app/src/index.css`. Its `:root` and `.dark`
  values match `apps/v4/registry/themes.ts` at the tag `shadcn@4.24.1`.
- `globals-2.1.8.css`: the variables of shadcn's own site at the tag `shadcn@2.1.8` (2024-12-16), the last style with
  bare HSL triplets: lines 1 to 76 of `apps/www/styles/globals.css`, read 2026-12-23.
