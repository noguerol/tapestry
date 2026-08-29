# Contributing

Thank you for considering contributing to Tapestry. This project follows a
small set of conventions that keep it reliable and reviewable.

## Code of conduct

Be respectful and constructive. Harassment and discrimination are not
tolerated. By participating you agree to maintain a welcoming environment.

## How to contribute

1. **Open an issue** first for non-trivial changes — describe the problem,
   the motivation, and a proposed approach. Bug reports are always welcome
   without prior discussion.
2. **Fork the repository** and create a feature branch
   (`feat/…`, `fix/…`, `docs/…`).
3. **Keep changes surgical.** This codebase prioritizes small, focused diffs
   over large rewrites.
4. **Preserve documentation.** Do not remove or condense comments, JSDoc, or
   type annotations unless the change explicitly requires it.
5. **Update the documentation** (`README.md`, `docs/`, `CHANGELOG.md`) to
   match any behavior change.
6. **Run the checks** before opening a pull request (below).
7. **Open a pull request** against `main` and describe what changed and why.

## Development setup

```bash
# No install needed — the app has zero runtime dependencies.
git clone <your-fork>
cd tapestry

# Static server for the web app (ES modules require http, not file://)
npm run serve          # or: python3 -m http.server 8123

# Engine test suite
npm test               # node test/engine.test.mjs

# Syntax check for all modules
npm run check
```

## Engine changes

The engine (`tapestry.js`) is UI-agnostic. When you change:

- **Position math** — update the affected `PositionStrategy` subclass and add
  a case to `test/engine.test.mjs`.
- **Animation behavior** — update the relevant `AnimationStrategy`.
- **The state schema** — edit `schema.js` only (default, range, enum, and UI
  mapping live in one place). The engine and UI pick changes up automatically.
- **Rendering** — if the HTML export embeds rendering logic (`app.js`,
  `btn-html` handler), keep that embedded copy in lock-step. See
  `docs/ARCHITECTURE.md` → "Deliberate duplication".

## Conventions

- ES modules only; no build step; no new runtime dependencies.
- Prefer explicit, readable code over clever one-liners.
- All numbers that constrain behavior belong in `schema.js` or in a named
  constant (e.g., `MAX_SHAPES_PER_FRAME`), never as magic literals.
- User-facing strings are English.

## Definition of done

A contribution is done when:

- The happy path works.
- The engine test suite passes (`npm test`).
- Docs/changelog are updated for behavior changes.
- No dead code or accidental refactor residue remains.

## License

By contributing you agree that your contributions are licensed under the
[MIT License](LICENSE).
