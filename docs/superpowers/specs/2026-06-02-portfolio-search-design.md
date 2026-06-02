# Portfolio Live Search + Unit Tests — Design

**Date:** 2026-06-02
**Branch:** `week2-claude-code-exercise/portfolio-search`
**Status:** Approved

## Goal

Add a live search bar on the Portfolio page between the category buttons and the
project grid, plus automated unit tests (Vitest + React Testing Library) in the
same PR. The starter repo has no test runner — one must be added.

## Requirements (from exercise Step 4)

- Match query against each project's **title, tags, and description**, case-insensitive.
- Results are the **intersection** with the currently selected category (All / Apps / Web / Utilities).
- **Debounce ~300ms** after the user stops typing before updating the list.
- **Clear button (×)** when the box has text; clicking it empties the search and refocuses the input.
- **Empty state**: friendly message in the grid area + a way to reset the search (no browser `alert`).
- **Accessibility**: labeled field, keyboard usable, result changes announced (`aria-live`).
- **Mobile**: full-width search bar under the category buttons.
- **≥3 unit tests** runnable via `npm test`; record command + pass/fail in the PR description.

## Decisions

- **Search scope:** current display language only (search the resolved
  `itemWrapper.locales` strings the user is reading on screen).
- **Test focus:** pure filter logic + SearchBar UI component tests.

## Architecture (Approach A — portfolio-scoped, extracted pure logic)

Alternatives considered: (B) embed search in `Article.jsx`/`ArticleDataWrapper`
for all article types — out of scope, YAGNI; (C) extend
`getOrderedItemsFilteredBy(categoryId, query)` — couples search to the model
class, heavy to unit test (needs language/theme/section). **A chosen.**

### 1. Pure logic — `src/hooks/utils/_search-utils.js`

- `itemMatchesQuery(itemWrapper, query)` → boolean. Case-insensitive substring
  match on `locales.title`, each of `locales.tags[]`, and `locales.text`
  (HTML stripped via existing `stripHTMLTags`). Empty/whitespace query matches everything.
- `searchItems(items, query)` → filtered array, built on `itemMatchesQuery`.
- Category filtering stays in `ArticleDataWrapper.getOrderedItemsFilteredBy()`;
  search applies on top of its result (intersection semantics).

### 2. Hook — `src/hooks/useDebouncedValue.js`

- `useDebouncedValue(value, delayMs = 300)`. The input field updates instantly;
  the filtered list reads the debounced value. Clearing applies immediately
  (empty value bypasses the delay) so reset feels instant.

### 3. UI — `src/components/generic/SearchBar.jsx` + `SearchBar.scss`

- Controlled component: `value`, `onChange`, `placeholder`, `ariaLabel`, `clearLabel`.
- Search icon, text input, **×** clear button rendered only when `value` is
  non-empty; clicking clear calls `onChange("")` and refocuses the input (ref).
- Full-width; styled with theme CSS variables consistent with `CategoryFilter.scss`;
  readable on mobile breakpoints.

### 4. Integration — `src/components/articles/ArticlePortfolio.jsx`

- `searchQuery` state in `ArticlePortfolio`, passed to `<SearchBar>` (first child
  inside `<Article>`, which renders it right below `CategoryFilter` and above the
  grid — matching the mockup) and (debounced) to `ArticlePortfolioItems`.
- `ArticlePortfolioItems`: `searchItems(getOrderedItemsFilteredBy(categoryId), debouncedQuery)`.
- Debounced query is appended to the `Transitionable` `refreshFlag` so the grid
  re-animates on result changes.
- **Empty state**: when 0 results, render a friendly message in the grid area with
  a "clear search" action button (calls `setSearchQuery("")`).
- **A11y**: visually-hidden `aria-live="polite"` region announcing
  "N project(s) found" whenever the debounced result count changes.
- New localized strings (en/vi): search placeholder, search aria-label, clear
  label, empty-state message, empty-state reset label, results announcement.

### 5. Test setup

- devDependencies: `vitest`, `jsdom`, `@testing-library/react`,
  `@testing-library/user-event`, `@testing-library/jest-dom`.
- `test` block in `vite.config.js` (environment `jsdom`, globals, setup file
  loading jest-dom matchers).
- `package.json` scripts: `"test": "vitest run"`, `"test:watch": "vitest"`.
- Test files co-located or under `src/**/__tests__/` following one convention.

### 6. Test plan (~6 tests; minimum required is 3)

| # | Scenario | Layer |
|---|----------|-------|
| 1 | Empty query → all items of the selected category returned | logic |
| 2 | Query matching title / tag / description (case-insensitive) → only matching items | logic |
| 3 | Query matching nothing → empty array / empty state | logic |
| 4 | Typing in SearchBar → debounced callback fires only after ~300ms (fake timers) | UI |
| 5 | Clear button appears with text; click empties value and refocuses input | UI |
| 6 | Clearing restores the full list for the current category (exercise optional #4) | UI/logic |

## Error handling

- Items with missing `title`/`tags`/`text` must not throw — treat missing fields
  as non-matching (guard with fallbacks in `itemMatchesQuery`).
- Whitespace-only query is treated as empty.

## Out of scope

- Search on other article types (Skills, Education, …).
- Cross-language search (only the active language is searched).
- Fuzzy matching / highlighting.
