import {describe, it, expect, vi, beforeEach, afterEach} from 'vitest'
import React, {useState} from 'react'
import {render, screen, act, fireEvent} from '@testing-library/react'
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

    // fireEvent (sync) instead of user-event: user-event's internal waits hang
    // under vitest fake timers, and we need fake timers to control the debounce.
    const _typeQuery = (query) => {
        fireEvent.change(screen.getByRole('textbox'), {target: {value: query}})
    }

    // Scenario 1: empty search box → all projects appear
    it('shows all projects when the search box is empty', () => {
        render(<PortfolioSearchHarness items={items}/>)
        expect(screen.getAllByRole('listitem')).toHaveLength(2)
    })

    // Scenario 2 + debounce: matching text shows only matching projects, after ~300ms
    it('shows only matching projects after the debounce delay', () => {
        render(<PortfolioSearchHarness items={items}/>)

        _typeQuery("weather")
        expect(screen.getAllByRole('listitem')).toHaveLength(2) // not yet — debounced

        act(() => { vi.advanceTimersByTime(300) })
        const visible = screen.getAllByRole('listitem')
        expect(visible).toHaveLength(1)
        expect(visible[0]).toHaveTextContent("Weather App")
    })

    // Scenario 3: no match → empty state
    it('shows the empty state when nothing matches', () => {
        render(<PortfolioSearchHarness items={items}/>)

        _typeQuery("zzz-no-match")
        act(() => { vi.advanceTimersByTime(300) })

        expect(screen.queryAllByRole('listitem')).toHaveLength(0)
        expect(screen.getByRole('status')).toHaveTextContent("No projects found")
    })

    // Scenario 4 (optional in the exercise): clear restores the full list
    it('clicking clear resets the search and restores the full list immediately', () => {
        render(<PortfolioSearchHarness items={items}/>)

        _typeQuery("weather")
        act(() => { vi.advanceTimersByTime(300) })
        expect(screen.getAllByRole('listitem')).toHaveLength(1)

        fireEvent.click(screen.getByRole('button', {name: "Clear search"}))

        expect(screen.getAllByRole('listitem')).toHaveLength(2) // instant — no debounce on clear
        expect(screen.getByRole('textbox')).toHaveFocus()
    })
})
