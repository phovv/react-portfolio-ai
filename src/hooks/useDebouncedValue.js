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
