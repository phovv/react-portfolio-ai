import "./ArticlePortfolio.scss"
import React, {useEffect, useState} from 'react'
import Article from "/src/components/articles/base/Article.jsx"
import Transitionable from "/src/components/capabilities/Transitionable.jsx"
import {useViewport} from "/src/providers/ViewportProvider.jsx"
import {useConstants} from "/src/hooks/constants.js"
import AvatarView from "/src/components/generic/AvatarView.jsx"
import {Tag, Tags} from "/src/components/generic/Tags.jsx"
import ArticleItemPreviewMenu from "/src/components/articles/partials/ArticleItemPreviewMenu.jsx"
import {useLanguage} from "/src/providers/LanguageProvider.jsx"
import SearchBar from "/src/components/generic/SearchBar.jsx"
import {useDebouncedValue} from "/src/hooks/useDebouncedValue.js"
import {useUtils} from "/src/hooks/utils.js"

/**
 * @param {ArticleDataWrapper} dataWrapper
 * @param {Number} id
 * @return {JSX.Element}
 * @constructor
 */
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

    // "::" separator: Transitionable skips the pop animation when the part before
    // "::" is unchanged — category switches animate, search refinements swap instantly.
    const refreshFlag = dataWrapper.categories?.length ?
        selectedItemCategoryId + "::" + language.getSelectedLanguage()?.id + "-" + searchQuery :
        "no-categories::" + language.getSelectedLanguage()?.id + "-" + searchQuery

    const isSearching = Boolean(searchQuery)
    const announcement = language.getString("search_results_announcement")
        .replace("{x}", filteredItems.length.toString())

    return (
        <>
            {/* Always mounted so screen readers announce the first result change too */}
            <div className={`visually-hidden`} role={`status`} aria-live={`polite`}>
                {isSearching ? announcement : ""}
            </div>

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

/**
 * @param {ArticleItemDataWrapper} itemWrapper
 * @return {JSX.Element}
 * @constructor
 */
function ArticlePortfolioItem({ itemWrapper }) {
    return (
        <div className={`article-portfolio-item`}>
            <AvatarView src={itemWrapper.img}
                        faIcon={itemWrapper.faIcon}
                        style={itemWrapper.faIconStyle}
                        alt={itemWrapper.imageAlt}
                        className={`article-portfolio-item-avatar`}/>

            <ArticlePortfolioItemTitle itemWrapper={itemWrapper}/>
            <ArticlePortfolioItemBody itemWrapper={itemWrapper}/>
            <ArticlePortfolioItemFooter itemWrapper={itemWrapper}/>
        </div>
    )
}

/**
 * @param {ArticleItemDataWrapper} itemWrapper
 * @return {JSX.Element}
 * @constructor
 */
function ArticlePortfolioItemTitle({ itemWrapper }) {
    return (
        <div className={`article-portfolio-item-title`}>
            <h5 className={`article-portfolio-item-title-main`}
                dangerouslySetInnerHTML={{__html: itemWrapper.locales.title || itemWrapper.placeholder}}/>

            <div className={`article-portfolio-item-title-category text-2`}
                 dangerouslySetInnerHTML={{__html: itemWrapper.category?.label }}/>
        </div>
    )
}

/**
 * @param {ArticleItemDataWrapper} itemWrapper
 * @return {JSX.Element}
 * @constructor
 */
function ArticlePortfolioItemBody({ itemWrapper }) {
    return (
        <div className={`article-portfolio-item-body`}>
            <Tags className={`article-portfolio-item-body-tags`}>
                {itemWrapper.locales.tags && Boolean(itemWrapper.locales.tags.length) && itemWrapper.locales.tags.map((tag, key) => (
                    <Tag key={key}
                         text={tag}
                         variant={Tag.Variants.DARK}
                         className={`article-portfolio-item-body-tag text-1`}/>
                ))}
            </Tags>

            <div className={`article-portfolio-item-body-description text-2`}
                 dangerouslySetInnerHTML={{__html: itemWrapper.locales.text}}/>
        </div>
    )
}

/**
 * @param {ArticleItemDataWrapper} itemWrapper
 * @return {JSX.Element}
 * @constructor
 */
function ArticlePortfolioItemFooter({ itemWrapper }) {
    const hasPreview = itemWrapper.preview
    const hasPreviewLinks = itemWrapper.preview?.hasLinks
    const hasScreenshotsOrVideo = itemWrapper.preview?.hasScreenshotsOrYoutubeVideo

    const previewMenuAvailable = hasPreview && (hasPreviewLinks || hasScreenshotsOrVideo)
    if(!previewMenuAvailable)
        return <></>

    return (
        <div className={`article-portfolio-item-footer`}>
            <ArticleItemPreviewMenu itemWrapper={itemWrapper}
                                    spaceBetween={true}
                                    className={`article-portfolio-item-footer-menu`}/>
        </div>
    )
}

export default ArticlePortfolio