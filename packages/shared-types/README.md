# @boilerplate/shared-types

Pure TypeScript DTOs and helpers shared by `apps/frontend` and `apps/backend`.

- Imported as `@boilerplate/shared-types` (resolved via `tsconfig.base.json` paths).
- Keep this package **runtime-agnostic**: no Angular, NestJS, Node or Workers APIs.
- Changing anything here marks both apps as affected, so a PR deploys both previews.

Run `pnpm nx test shared-types` to execute the unit tests.
