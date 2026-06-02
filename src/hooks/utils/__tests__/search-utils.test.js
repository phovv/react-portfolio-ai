import {describe, it, expect} from 'vitest'
import {_searchUtils} from '/src/hooks/utils/_search-utils.js'

const items = [
    {id: 1, locales: {title: "Bizkomi", text: "A web platform at ZIGExN.", tags: ["Laravel", "Vue.js"]}},
    {id: 2, locales: {title: "Weather App", text: "A mobile app.", tags: ["React Native"]}},
    {id: 3, locales: {title: "CLI Toolbox", text: "Utilities for the terminal.", tags: ["Node.js"]}},
]

describe('searchItems', () => {
    // Scenario 1: empty search box → all projects still appear
    it('returns all items when the query is empty', () => {
        expect(_searchUtils.searchItems(items, "")).toHaveLength(3)
    })

    // Scenario 2: matching title / tag / description → only matching projects
    it('matches by title', () => {
        expect(_searchUtils.searchItems(items, "bizkomi").map(i => i.id)).toEqual([1])
    })

    it('matches by tag', () => {
        expect(_searchUtils.searchItems(items, "react native").map(i => i.id)).toEqual([2])
    })

    it('matches by description, ignoring case', () => {
        expect(_searchUtils.searchItems(items, "TERMINAL").map(i => i.id)).toEqual([3])
    })

    // Scenario 3: no match → empty result
    it('returns an empty array when nothing matches', () => {
        expect(_searchUtils.searchItems(items, "zzz")).toEqual([])
    })
})
