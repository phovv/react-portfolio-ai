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
