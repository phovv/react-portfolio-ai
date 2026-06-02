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
