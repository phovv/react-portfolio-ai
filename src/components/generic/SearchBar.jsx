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
