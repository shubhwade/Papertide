# Contributing

Thanks for helping. Set the project up with the [quick start](README.md#quick-start-developers), then work on a branch.

Before opening a pull request:

```bash
npm run lint
npm run typecheck
npm test
npm run build
```

If you changed an API route or the database, also run the smoke test. It creates accounts, so use a test database:

```bash
npm start              # in one terminal, after the build
npm run test:smoke     # in another
```

## Ground rules

- A bug fix comes with a test that fails without it.
- The server decides prices, points and progress. Never trust those from the browser.
- Validate every request body with zod, through `readBody` in `lib/http.ts`.
- A formula change needs an expected value worked out by hand (see `tests/sip.test.ts`).
- Follow [docs/DESIGN.md](docs/DESIGN.md) for colours, type and motion.
- Add a line to `CHANGELOG.md` for anything users will notice.

## Adding content

Lessons are in `prisma/lessons-data.ts` and quizzes in `prisma/quiz-data.ts`. Titles must be unique, because seeding matches by title; `npm test` checks this. Run `npm run prisma:seed` to load your changes. Name a source for facts and figures.

A new challenge goes in `prisma/seed.ts`, with its rule in `lib/challenges.ts`.

## Dependencies

Dependabot opens one pull request a month for minor and patch updates. It skips major versions: check for those with `npm outdated`, read their migration notes, and upgrade packages that depend on each other together, such as `ai` with `@ai-sdk/google`.

## Releasing (maintainers)

Update `version` in `package.json` and the changelog, merge to `main`, wait for CI to pass, then:

```bash
git tag -a v1.2.3 -m "v1.2.3"
git push origin v1.2.3
```
