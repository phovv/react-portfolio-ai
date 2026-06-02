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
