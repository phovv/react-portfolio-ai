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
