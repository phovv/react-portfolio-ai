# Portfolio Live Search + Unit Tests Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Add a debounced live search bar on the Portfolio page (between category buttons and project grid) with clear button, empty state, and a11y support — plus Vitest+RTL unit tests in the same PR.

**Architecture:** Pure search logic in `src/hooks/utils/_search-utils.js` (testable in isolation), a `useDebouncedValue` hook, a controlled `SearchBar` generic component, all wired into `ArticlePortfolio.jsx`. Category filtering stays in `ArticleDataWrapper.getOrderedItemsFilteredBy()`; text search applies on top of its result.

**Tech Stack:** React 18, Vite 6, SCSS + theme CSS variables, Vitest 3 + jsdom + React Testing Library.

**Spec:** `docs/superpowers/specs/2026-06-02-portfolio-search-design.md`

**Key codebase facts (read this first):**
- Portfolio grid: `src/components/articles/ArticlePortfolio.jsx`. It wraps content in `<Article>` (`src/components/articles/base/Article.jsx`), which renders `CategoryFilter` THEN `{children}` — so the first child of `<Article>` lands exactly between the category buttons and the grid.
- Each project item is an `ArticleItemDataWrapper` whose **already-language-resolved** strings live at `itemWrapper.locales.title` (string, may contain HTML), `itemWrapper.locales.text` (HTML string), `itemWrapper.locales.tags` (string array).
- Global UI strings: `public/data/strings.json` → `language.getString("key")` (from `useLanguage()`); `{x}` placeholders are replaced manually with `.replace("{x}", ...)`.
- Utility modules live in `src/hooks/utils/_*-utils.js` and are exposed via `useUtils()` in `src/hooks/utils.js`.
- HTML stripping already exists: `_stringUtils.stripHTMLTags`.
- Styling: co-located `.scss` per component, `@import "/src/styles/extend.scss"`, theme vars like `var(--theme-boards-background)`, `$standard-border-radius`, Bootstrap breakpoint mixins. Bootstrap's `visually-hidden` class is available.
- Imports use root-absolute paths like `/src/components/...` (Vite resolves these; Vitest does too since it reuses the Vite config).

---

### Task 1: Test infrastructure (Vitest + React Testing Library)

**Files:**
- Modify: `package.json` (devDeps via npm install, scripts)
- Modify: `vite.config.js`
- Create: `src/test/setup.js`

- [ ] **Step 1: Install dev dependencies**

```bash
npm install -D vitest@^3 jsdom @testing-library/react @testing-library/jest-dom @testing-library/user-event
```

Expected: packages added to `devDependencies`, install succeeds.

- [ ] **Step 2: Add test scripts to package.json**

In `package.json` `scripts`, after `"preview": "vite preview",` add:

```json
        "test": "vitest run",
        "test:watch": "vitest",
```

- [ ] **Step 3: Add test block to vite.config.js**

Inside the `defineConfig({...})` object, after the `css` block, add:

```js
    test: {
        environment: 'jsdom',
        globals: true,
        setupFiles: ['./src/test/setup.js'],
    },
```

(`globals: true` enables RTL auto-cleanup; tests still import `describe/it/expect/vi` explicitly from `vitest` to keep ESLint happy.)

- [ ] **Step 4: Create the setup file**

Create `src/test/setup.js`:

```js
import '@testing-library/jest-dom/vitest'
```

- [ ] **Step 5: Verify the runner boots**

Run: `npx vitest run --passWithNoTests`
Expected: exits 0 with "No test files found" (this flag is only for this smoke check; the real `npm test` will have tests from Task 2 on).

If imports like `/src/...` fail to resolve in later tasks, add to `vite.config.js`:
```js
import path from 'node:path'
// inside defineConfig:
    resolve: { alias: { '/src': path.resolve(__dirname, 'src') } },
```

- [ ] **Step 6: Commit**

```bash
git add package.json package-lock.json vite.config.js src/test/setup.js
git commit -m "chore: Add Vitest + React Testing Library test infrastructure"
```

---

### Task 2: Pure search logic (TDD)

**Files:**
- Create: `src/hooks/utils/_search-utils.js`
- Modify: `src/hooks/utils.js`
- Test: `src/hooks/utils/__tests__/search-utils.test.js`

- [ ] **Step 1: Write the failing tests**

Create `src/hooks/utils/__tests__/search-utils.test.js`:

```js
import {describe, it, expect} from 'vitest'
import {_searchUtils} from '/src/hooks/utils/_search-utils.js'

const _makeItem = (id, title, text, tags) => ({
    id,
    locales: {title, text, tags}
})

const items = [
    _makeItem(1, "Bizkomi", "A web platform at <b>ZIGExN VeNtura</b>.", ["Laravel", "Vue.js"]),
    _makeItem(2, "Weather App", "A mobile app for <i>forecasts</i>.", ["React Native"]),
    _makeItem(3, "CLI Toolbox", "Utilities for the terminal.", ["Node.js"]),
]

describe('_searchUtils.searchItems', () => {
    // Scenario 1: empty search box → all items of the selected category still appear
    it('returns all items when the query is empty', () => {
        expect(_searchUtils.searchItems(items, "")).toEqual(items)
    })

    it('returns all items when the query is only whitespace', () => {
        expect(_searchUtils.searchItems(items, "   ")).toEqual(items)
    })

    // Scenario 2: query matching title / tag / description → only matching items
    it('matches against the title, ignoring case', () => {
        const result = _searchUtils.searchItems(items, "bizKOMI")
        expect(result.map(i => i.id)).toEqual([1])
    })

    it('matches against tags, ignoring case', () => {
        const result = _searchUtils.searchItems(items, "react native")
        expect(result.map(i => i.id)).toEqual([2])
    })

    it('matches against the description with HTML stripped', () => {
        const result = _searchUtils.searchItems(items, "zigexn ventura")
        expect(result.map(i => i.id)).toEqual([1])
    })

    it('does not match text that only exists inside HTML tags', () => {
        // "<b>" and "<i>" markup must not be searchable
        expect(_searchUtils.searchItems(items, "<b>")).toEqual([])
    })

    // Scenario 3: query matching nothing → empty result
    it('returns an empty array when nothing matches', () => {
        expect(_searchUtils.searchItems(items, "zzz-no-match")).toEqual([])
    })

    it('tolerates items with missing locale fields', () => {
        const sparse = [{id: 9, locales: {}}, ...items]
        expect(_searchUtils.searchItems(sparse, "bizkomi").map(i => i.id)).toEqual([1])
        expect(_searchUtils.searchItems(sparse, "")).toEqual(sparse)
    })

    it('returns an empty array for non-array input', () => {
        expect(_searchUtils.searchItems(null, "x")).toEqual([])
    })
})
```

- [ ] **Step 2: Run tests to verify they fail**

Run: `npm test`
Expected: FAIL — cannot resolve `/src/hooks/utils/_search-utils.js`.

- [ ] **Step 3: Write the implementation**

Create `src/hooks/utils/_search-utils.js` (match the house style of the other `_*-utils.js` modules):

```js
/**
 * @description Pure helpers for the live search feature (Portfolio section).
 */
import {_stringUtils} from "./_string-utils.js"

export const _searchUtils = {
    /**
     * Case-insensitive match of a query against an article item's
     * language-resolved title, tags and description (HTML stripped).
     * An empty or whitespace-only query matches everything.
     *
     * @param {Object} itemWrapper - object exposing locales.{title, text, tags}
     * @param {String} query
     * @return {Boolean}
     */
    itemMatchesQuery: (itemWrapper, query) => {
        const normalizedQuery = String(query || "").trim().toLowerCase()
        if(!normalizedQuery)
            return true

        const locales = itemWrapper?.locales || {}
        const tags = Array.isArray(locales.tags) ? locales.tags : []

        const haystack = [
            _stringUtils.stripHTMLTags(locales.title),
            _stringUtils.stripHTMLTags(locales.text),
            ...tags
        ].join(" ").toLowerCase()

        return haystack.includes(normalizedQuery)
    },

    /**
     * @param {Object[]} items
     * @param {String} query
     * @return {Object[]} items whose title, tags or description match the query
     */
    searchItems: (items, query) => {
        if(!Array.isArray(items))
            return []

        return items.filter(item => _searchUtils.itemMatchesQuery(item, query))
    }
}
```

- [ ] **Step 4: Run tests to verify they pass**

Run: `npm test`
Expected: PASS (9 tests).

- [ ] **Step 5: Expose via useUtils()**

In `src/hooks/utils.js`:
- Add import (keep alphabetical order, after `_numberUtils` import): `import {_searchUtils} from "./utils/_search-utils.js"`
- Inside `useUtils`, after `const number = _numberUtils`, add: `const search = _searchUtils`
- Add `search,` to the returned object (after `number,`).

- [ ] **Step 6: Run tests + lint**

Run: `npm test && npm run lint`
Expected: tests PASS, lint clean.

- [ ] **Step 7: Commit**

```bash
git add src/hooks/utils/_search-utils.js src/hooks/utils.js src/hooks/utils/__tests__/search-utils.test.js
git commit -m "feat: Add pure search matching logic for portfolio items"
```

---

### Task 3: useDebouncedValue hook (TDD)

**Files:**
- Create: `src/hooks/useDebouncedValue.js`
- Test: `src/hooks/__tests__/useDebouncedValue.test.jsx`

- [ ] **Step 1: Write the failing tests**

Create `src/hooks/__tests__/useDebouncedValue.test.jsx`:

```jsx
import {describe, it, expect, vi, beforeEach, afterEach} from 'vitest'
import {renderHook, act} from '@testing-library/react'
import {useDebouncedValue} from '/src/hooks/useDebouncedValue.js'

describe('useDebouncedValue', () => {
    beforeEach(() => { vi.useFakeTimers() })
    afterEach(() => { vi.useRealTimers() })

    it('returns the initial value immediately', () => {
        const {result} = renderHook(() => useDebouncedValue("hello", 300))
        expect(result.current).toBe("hello")
    })

    // Debounce: list only updates ~300ms after the user stops typing
    it('only exposes a new value after the delay has elapsed', () => {
        const {result, rerender} = renderHook(({value}) => useDebouncedValue(value, 300), {
            initialProps: {value: ""}
        })

        rerender({value: "viz"})
        expect(result.current).toBe("")

        act(() => { vi.advanceTimersByTime(299) })
        expect(result.current).toBe("")

        act(() => { vi.advanceTimersByTime(1) })
        expect(result.current).toBe("viz")
    })

    it('restarts the delay while the user keeps typing', () => {
        const {result, rerender} = renderHook(({value}) => useDebouncedValue(value, 300), {
            initialProps: {value: ""}
        })

        rerender({value: "v"})
        act(() => { vi.advanceTimersByTime(200) })
        rerender({value: "vi"})
        act(() => { vi.advanceTimersByTime(200) })
        expect(result.current).toBe("")

        act(() => { vi.advanceTimersByTime(100) })
        expect(result.current).toBe("vi")
    })

    // Clearing must feel instant (clear button / empty-state reset)
    it('applies an empty value immediately, without waiting', () => {
        const {result, rerender} = renderHook(({value}) => useDebouncedValue(value, 300), {
            initialProps: {value: "viz"}
        })

        rerender({value: ""})
        expect(result.current).toBe("")
    })
})
```

- [ ] **Step 2: Run tests to verify they fail**

Run: `npm test`
Expected: FAIL — cannot resolve `/src/hooks/useDebouncedValue.js`.

- [ ] **Step 3: Write the implementation**

Create `src/hooks/useDebouncedValue.js`:

```js
/**
 * @description Returns a value that only updates after it stopped changing
 * for `delayMs`. An empty value propagates immediately so clearing a search
 * field feels instant.
 */
import {useEffect, useState} from "react"

export const useDebouncedValue = (value, delayMs = 300) => {
    const [debouncedValue, setDebouncedValue] = useState(value)

    useEffect(() => {
        if(value === "") {
            setDebouncedValue("")
            return
        }

        const timeoutId = setTimeout(() => { setDebouncedValue(value) }, delayMs)
        return () => { clearTimeout(timeoutId) }
    }, [value, delayMs])

    return debouncedValue
}
```

Note: the immediate-set on `""` happens inside `useEffect`, so the test asserting "applies empty value immediately" passes because `renderHook`'s `rerender` flushes effects synchronously under `act`.

- [ ] **Step 4: Run tests to verify they pass**

Run: `npm test`
Expected: PASS (13 tests total).

- [ ] **Step 5: Commit**

```bash
git add src/hooks/useDebouncedValue.js src/hooks/__tests__/useDebouncedValue.test.jsx
git commit -m "feat: Add useDebouncedValue hook with instant clear"
```

---

### Task 4: SearchBar component (TDD)

**Files:**
- Create: `src/components/generic/SearchBar.jsx`
- Create: `src/components/generic/SearchBar.scss`
- Test: `src/components/generic/__tests__/SearchBar.test.jsx`

SearchBar is a **controlled, presentation-only** component: no debounce inside, no language provider — strings come in as props. That keeps it reusable and trivially testable.

- [ ] **Step 1: Write the failing tests**

Create `src/components/generic/__tests__/SearchBar.test.jsx`:

```jsx
import {describe, it, expect, vi} from 'vitest'
import {render, screen} from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import SearchBar from '/src/components/generic/SearchBar.jsx'

const defaultProps = {
    value: "",
    onChange: () => {},
    placeholder: "Search by title, tag, or description...",
    ariaLabel: "Search projects",
    clearLabel: "Clear search",
}

describe('SearchBar', () => {
    it('renders a labeled text input', () => {
        render(<SearchBar {...defaultProps}/>)
        const input = screen.getByRole('textbox', {name: "Search projects"})
        expect(input).toBeInTheDocument()
        expect(input).toHaveAttribute('placeholder', "Search by title, tag, or description...")
    })

    it('calls onChange with the typed text', async () => {
        const onChange = vi.fn()
        const user = userEvent.setup()
        render(<SearchBar {...defaultProps} onChange={onChange}/>)

        await user.type(screen.getByRole('textbox'), "a")
        expect(onChange).toHaveBeenCalledWith("a")
    })

    it('hides the clear button when the box is empty', () => {
        render(<SearchBar {...defaultProps} value=""/>)
        expect(screen.queryByRole('button', {name: "Clear search"})).not.toBeInTheDocument()
    })

    it('shows the clear button when the box has text', () => {
        render(<SearchBar {...defaultProps} value="viz"/>)
        expect(screen.getByRole('button', {name: "Clear search"})).toBeInTheDocument()
    })

    it('clicking clear empties the search and refocuses the input', async () => {
        const onChange = vi.fn()
        const user = userEvent.setup()
        render(<SearchBar {...defaultProps} value="viz" onChange={onChange}/>)

        await user.click(screen.getByRole('button', {name: "Clear search"}))

        expect(onChange).toHaveBeenCalledWith("")
        expect(screen.getByRole('textbox')).toHaveFocus()
    })
})
```

- [ ] **Step 2: Run tests to verify they fail**

Run: `npm test`
Expected: FAIL — cannot resolve `/src/components/generic/SearchBar.jsx`.

- [ ] **Step 3: Write the component**

Create `src/components/generic/SearchBar.jsx`:

```jsx
import "./SearchBar.scss"
import React, {useRef} from 'react'

/**
 * Controlled search input with a magnifier icon and a clear (×) button.
 * Debouncing is the consumer's responsibility — this component always
 * reflects `value` instantly.
 *
 * @param {String} value
 * @param {Function} onChange - receives the new raw string ("" on clear)
 * @param {String} placeholder
 * @param {String} ariaLabel
 * @param {String} clearLabel - accessible label for the clear button
 * @param {String} id
 * @param {String} className
 * @return {JSX.Element}
 * @constructor
 */
function SearchBar({ value, onChange, placeholder = "", ariaLabel = "", clearLabel = "", id = "search-bar", className = "" }) {
    const inputRef = useRef(null)

    const _clear = () => {
        onChange("")
        inputRef.current?.focus()
    }

    return (
        <div className={`search-bar ${className}`}>
            <i className={`search-bar-icon fa-solid fa-magnifying-glass`} aria-hidden={`true`}/>

            <input ref={inputRef}
                   id={id}
                   type={`text`}
                   className={`search-bar-input text-2`}
                   value={value}
                   onChange={(e) => onChange(e.target.value)}
                   placeholder={placeholder}
                   aria-label={ariaLabel || placeholder}/>

            {Boolean(value) && (
                <button type={`button`}
                        className={`search-bar-clear`}
                        onClick={_clear}
                        aria-label={clearLabel}>
                    <i className={`fa-solid fa-xmark`} aria-hidden={`true`}/>
                </button>
            )}
        </div>
    )
}

export default SearchBar
```

Create `src/components/generic/SearchBar.scss`:

```scss
@import "/src/styles/extend.scss";

div.search-bar {
    position: relative;
    margin: 0 auto;
    width: 100%;
    max-width: 900px;
}

i.search-bar-icon {
    position: absolute;
    left: 16px;
    top: 50%;
    transform: translateY(-50%);
    color: var(--theme-texts-light-2);
    pointer-events: none;
}

input.search-bar-input {
    width: 100%;
    padding: 10px 44px;
    border-radius: $standard-border-radius;
    border: 2px solid var(--theme-card-background);
    background-color: var(--theme-boards-background);
    color: var(--theme-texts-light-1);
    outline: none;

    &::placeholder {
        color: var(--theme-texts-light-2);
    }

    &:focus {
        border-color: var(--theme-primary);
    }

    @include media-breakpoint-down(md) {
        border-width: 1px;
    }
}

button.search-bar-clear {
    position: absolute;
    right: 8px;
    top: 50%;
    transform: translateY(-50%);
    border: none;
    background: transparent;
    color: var(--theme-texts-light-1);
    padding: 4px 10px;
    cursor: pointer;

    &:hover, &:focus {
        color: var(--theme-primary);
    }
}
```

- [ ] **Step 4: Run tests to verify they pass**

Run: `npm test`
Expected: PASS (18 tests total).

- [ ] **Step 5: Commit**

```bash
git add src/components/generic/SearchBar.jsx src/components/generic/SearchBar.scss src/components/generic/__tests__/SearchBar.test.jsx
git commit -m "feat: Add generic SearchBar component with clear button"
```

---

### Task 5: Wire search into the Portfolio page (strings, empty state, a11y, layout)

**Files:**
- Modify: `public/data/strings.json` (both `en` and `vi` locales)
- Modify: `src/components/articles/ArticlePortfolio.jsx`
- Modify: `src/components/articles/ArticlePortfolio.scss`

- [ ] **Step 1: Add UI strings**

In `public/data/strings.json`, insert into `locales.en` (alphabetical position — right before `"see_certification"`):

```json
            "search_clear": "Clear search",
            "search_no_results": "No projects found matching \"{x}\".",
            "search_placeholder": "Search by title, tag, or description...",
            "search_results_announcement": "{x} project(s) found",
```

And into `locales.vi` (same position, right before its `"see_certification"` equivalent):

```json
            "search_clear": "Xóa tìm kiếm",
            "search_no_results": "Không tìm thấy dự án nào khớp với \"{x}\".",
            "search_placeholder": "Tìm theo tiêu đề, thẻ hoặc mô tả...",
            "search_results_announcement": "Tìm thấy {x} dự án",
```

(Do NOT use `[[...]]`/`{{...}}` markup in these keys — they are rendered as plain text, including the user-typed query, so React escaping keeps it XSS-safe.)

- [ ] **Step 2: Rewrite ArticlePortfolio.jsx top section**

In `src/components/articles/ArticlePortfolio.jsx`:

Replace the imports block additions — add after the existing imports:

```jsx
import SearchBar from "/src/components/generic/SearchBar.jsx"
import {useDebouncedValue} from "/src/hooks/useDebouncedValue.js"
import {useUtils} from "/src/hooks/utils.js"
```

Replace the `ArticlePortfolio` function with:

```jsx
function ArticlePortfolio({ dataWrapper, id }) {
    const language = useLanguage()

    const [selectedItemCategoryId, setSelectedItemCategoryId] = useState(null)
    const [searchQuery, setSearchQuery] = useState("")
    const debouncedSearchQuery = useDebouncedValue(searchQuery, 300)

    return (
        <Article id={dataWrapper.uniqueId}
                 type={Article.Types.SPACING_DEFAULT}
                 dataWrapper={dataWrapper}
                 className={`article-portfolio`}
                 selectedItemCategoryId={selectedItemCategoryId}
                 setSelectedItemCategoryId={setSelectedItemCategoryId}>
            <SearchBar value={searchQuery}
                       onChange={setSearchQuery}
                       id={`${dataWrapper.uniqueId}-search`}
                       placeholder={language.getString("search_placeholder")}
                       ariaLabel={language.getString("search_placeholder")}
                       clearLabel={language.getString("search_clear")}
                       className={`article-portfolio-search`}/>

            <ArticlePortfolioItems dataWrapper={dataWrapper}
                                   selectedItemCategoryId={selectedItemCategoryId}
                                   searchQuery={debouncedSearchQuery}
                                   onClearSearch={() => setSearchQuery("")}/>
        </Article>
    )
}
```

(`<Article>` renders `CategoryFilter` before `{children}`, so the SearchBar lands between the category buttons and the grid — matching the mockup.)

- [ ] **Step 3: Update ArticlePortfolioItems with search filtering, aria-live and empty state**

Replace the `ArticlePortfolioItems` function with:

```jsx
/**
 * @param {ArticleDataWrapper} dataWrapper
 * @param {String} selectedItemCategoryId
 * @param {String} searchQuery - debounced search query
 * @param {Function} onClearSearch
 * @return {JSX.Element}
 * @constructor
 */
function ArticlePortfolioItems({ dataWrapper, selectedItemCategoryId, searchQuery, onClearSearch }) {
    const constants = useConstants()
    const language = useLanguage()
    const viewport = useViewport()
    const utils = useUtils()

    const categoryItems = dataWrapper.getOrderedItemsFilteredBy(selectedItemCategoryId)
    const filteredItems = utils.search.searchItems(categoryItems, searchQuery)
    const customBreakpoint = viewport.getCustomBreakpoint(constants.SWIPER_BREAKPOINTS_FOR_THREE_SLIDES)

    const itemsPerRow = customBreakpoint?.slidesPerView || 1
    const itemsPerRowClass = `article-portfolio-items-${itemsPerRow}-per-row`

    const refreshFlag = dataWrapper.categories?.length ?
        selectedItemCategoryId + "-" + language.getSelectedLanguage()?.id + "-" + searchQuery :
        language.getSelectedLanguage()?.id + "-" + searchQuery

    const isSearching = Boolean(searchQuery)
    const announcement = language.getString("search_results_announcement")
        .replace("{x}", filteredItems.length.toString())

    return (
        <>
            {isSearching && (
                <div className={`visually-hidden`} role={`status`} aria-live={`polite`}>
                    {announcement}
                </div>
            )}

            {isSearching && filteredItems.length === 0 ? (
                <ArticlePortfolioEmptyState searchQuery={searchQuery}
                                            onClearSearch={onClearSearch}/>
            ) : dataWrapper.categories?.length ? (
                <Transitionable id={dataWrapper.uniqueId}
                                refreshFlag={refreshFlag}
                                delayBetweenItems={100}
                                animation={Transitionable.Animations.POP}
                                className={`article-portfolio-items ${itemsPerRowClass}`}>
                    {filteredItems.map((itemWrapper, key) => (
                        <ArticlePortfolioItem itemWrapper={itemWrapper}
                                              key={key}/>
                    ))}
                </Transitionable>
            ) : (
                <div className={`article-portfolio-items ${itemsPerRowClass} mb-3 mb-lg-2`}>
                    {filteredItems.map((itemWrapper, key) => (
                        <ArticlePortfolioItem itemWrapper={itemWrapper}
                                              key={key}/>
                    ))}
                </div>
            )}
        </>
    )
}
```

- [ ] **Step 4: Add the empty-state component**

Add after `ArticlePortfolioItems` (before `ArticlePortfolioItem`):

```jsx
/**
 * Friendly in-grid message shown when no projects match the search.
 * @param {String} searchQuery
 * @param {Function} onClearSearch
 * @return {JSX.Element}
 * @constructor
 */
function ArticlePortfolioEmptyState({ searchQuery, onClearSearch }) {
    const language = useLanguage()

    const message = language.getString("search_no_results")
        .replace("{x}", searchQuery)

    return (
        <div className={`article-portfolio-empty-state`}>
            <i className={`article-portfolio-empty-state-icon fa-solid fa-magnifying-glass`} aria-hidden={`true`}/>

            <p className={`article-portfolio-empty-state-message text-3`}>
                {message}
            </p>

            <button type={`button`}
                    className={`article-portfolio-empty-state-reset btn text-2`}
                    onClick={onClearSearch}>
                {language.getString("search_clear")}
            </button>
        </div>
    )
}
```

(The message and reset button live in the grid area, no `alert()`. The query is rendered as React text, so it is escaped.)

- [ ] **Step 5: Add layout styles**

Append to `src/components/articles/ArticlePortfolio.scss`:

```scss
/** ---------------- SEARCH ------------------- */
div.article-portfolio-search {
    margin-bottom: 32px;

    @include media-breakpoint-down(lg) {
        margin-bottom: 28px;
    }
}

div.article-portfolio-empty-state {
    display: flex;
    flex-direction: column;
    align-items: center;
    text-align: center;

    background-color: var(--theme-boards-background);
    border-radius: $standard-border-radius;
    padding: 40px 25px;

    i.article-portfolio-empty-state-icon {
        font-size: 2rem;
        color: var(--theme-texts-light-2);
        margin-bottom: 12px;
    }

    p.article-portfolio-empty-state-message {
        color: var(--theme-texts-light-1);
        margin-bottom: 16px;
        overflow-wrap: anywhere;
    }

    button.article-portfolio-empty-state-reset {
        background-color: var(--theme-primary);
        color: var(--theme-texts-inv);
        border-radius: $standard-border-radius;
        outline: none !important;
        box-shadow: none !important;
    }
}
```

(The margins mirror `.article-category-filter`'s 32px/28px so spacing stays consistent; `max-width: 900px` on `.search-bar` keeps it aligned with the category buttons; on mobile both collapse to full width.)

- [ ] **Step 6: Run tests + lint**

Run: `npm test && npm run lint`
Expected: all tests still PASS, lint clean.

- [ ] **Step 7: Quick manual smoke check**

Run: `npm run dev` and open the printed URL (path `/react-portfolio-template/`), go to Portfolio:
- Search bar sits between category buttons and grid, full-width on a narrow viewport.
- Typing filters after a ~300ms pause; matches title/tags/description, case-insensitive.
- Selecting a category intersects with the search.
- × button appears with text, clears and refocuses.
- A nonsense query shows the friendly empty state; its button resets the search.
- Switching language (EN/VI) translates placeholder/empty state.

Stop the dev server afterwards.

- [ ] **Step 8: Commit**

```bash
git add public/data/strings.json src/components/articles/ArticlePortfolio.jsx src/components/articles/ArticlePortfolio.scss
git commit -m "feat: Add live search with debounce, clear, empty state and a11y to Portfolio"
```

---

### Task 6: Integration test — search + debounce + clear restore (exercise scenario 4)

**Files:**
- Test: `src/components/__tests__/portfolio-search-integration.test.jsx`

This exercises the real wiring (`SearchBar` + `useDebouncedValue` + `_searchUtils`) through a minimal harness, without dragging in the provider stack (`DataProvider`/`LanguageProvider`/`ViewportProvider`) that `ArticlePortfolio` needs.

- [ ] **Step 1: Write the tests**

Create `src/components/__tests__/portfolio-search-integration.test.jsx`:

```jsx
import {describe, it, expect, vi, beforeEach, afterEach} from 'vitest'
import React, {useState} from 'react'
import {render, screen, act} from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import SearchBar from '/src/components/generic/SearchBar.jsx'
import {useDebouncedValue} from '/src/hooks/useDebouncedValue.js'
import {_searchUtils} from '/src/hooks/utils/_search-utils.js'

/** Minimal stand-in for ArticlePortfolio's search wiring. */
function PortfolioSearchHarness({ items }) {
    const [searchQuery, setSearchQuery] = useState("")
    const debouncedSearchQuery = useDebouncedValue(searchQuery, 300)
    const filteredItems = _searchUtils.searchItems(items, debouncedSearchQuery)

    return (
        <div>
            <SearchBar value={searchQuery}
                       onChange={setSearchQuery}
                       ariaLabel={`Search projects`}
                       clearLabel={`Clear search`}/>
            {filteredItems.length === 0 ? (
                <div role={`status`}>No projects found</div>
            ) : (
                <ul>
                    {filteredItems.map(item => (
                        <li key={item.id}>{item.locales.title}</li>
                    ))}
                </ul>
            )}
        </div>
    )
}

const items = [
    {id: 1, locales: {title: "Bizkomi", text: "A web platform.", tags: ["Laravel"]}},
    {id: 2, locales: {title: "Weather App", text: "A mobile app.", tags: ["React Native"]}},
]

describe('Portfolio search integration', () => {
    beforeEach(() => { vi.useFakeTimers() })
    afterEach(() => { vi.useRealTimers() })

    const _setup = () => {
        const user = userEvent.setup({advanceTimers: vi.advanceTimersByTime})
        render(<PortfolioSearchHarness items={items}/>)
        return user
    }

    // Scenario 1: empty search box → all projects appear
    it('shows all projects when the search box is empty', () => {
        _setup()
        expect(screen.getAllByRole('listitem')).toHaveLength(2)
    })

    // Scenario 2 + debounce: matching text shows only matching projects, after ~300ms
    it('shows only matching projects after the debounce delay', async () => {
        const user = _setup()

        await user.type(screen.getByRole('textbox'), "weather")
        expect(screen.getAllByRole('listitem')).toHaveLength(2) // not yet — debounced

        act(() => { vi.advanceTimersByTime(300) })
        const visible = screen.getAllByRole('listitem')
        expect(visible).toHaveLength(1)
        expect(visible[0]).toHaveTextContent("Weather App")
    })

    // Scenario 3: no match → empty state
    it('shows the empty state when nothing matches', async () => {
        const user = _setup()

        await user.type(screen.getByRole('textbox'), "zzz-no-match")
        act(() => { vi.advanceTimersByTime(300) })

        expect(screen.queryAllByRole('listitem')).toHaveLength(0)
        expect(screen.getByRole('status')).toHaveTextContent("No projects found")
    })

    // Scenario 4 (optional in the exercise): clear restores the full list
    it('clicking clear resets the search and restores the full list immediately', async () => {
        const user = _setup()

        await user.type(screen.getByRole('textbox'), "weather")
        act(() => { vi.advanceTimersByTime(300) })
        expect(screen.getAllByRole('listitem')).toHaveLength(1)

        await user.click(screen.getByRole('button', {name: "Clear search"}))

        expect(screen.getAllByRole('listitem')).toHaveLength(2) // instant — no debounce on clear
        expect(screen.getByRole('textbox')).toHaveFocus()
    })
})
```

- [ ] **Step 2: Run tests to verify they pass**

Run: `npm test`
Expected: PASS (22 tests total). These tests exercise already-implemented code, so they should pass on first run — if any fail, fix the implementation (not the test) and re-run.

- [ ] **Step 3: Commit**

```bash
git add src/components/__tests__/portfolio-search-integration.test.jsx
git commit -m "test: Add portfolio search integration tests (scenarios 1-4)"
```

---

### Task 7: Final verification

- [ ] **Step 1: Full test suite**

Run: `npm test`
Expected: all 22 tests PASS. Record the exact command and pass count for the PR description.

- [ ] **Step 2: Lint**

Run: `npm run lint`
Expected: clean.

- [ ] **Step 3: Production build sanity**

Run: `npm run build`
Expected: build succeeds with no errors.

- [ ] **Step 4: Update plan checkboxes and commit any stragglers**

```bash
git add -A docs/superpowers/plans/2026-06-02-portfolio-search.md
git commit -m "docs: Mark portfolio search plan tasks complete"
```

PR description must include: the test command (`npm test`), pass/fail result, and a summary of the search behavior. (PR creation handled afterwards via the finishing-a-development-branch flow.)
