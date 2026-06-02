import {describe, it, expect, vi} from 'vitest'
import {render, screen, fireEvent} from '@testing-library/react'
import SearchBar from '/src/components/generic/SearchBar.jsx'

describe('SearchBar (UI)', () => {
    it('renders the input on screen', () => {
        // 1. render() vẽ component vào DOM ảo (jsdom) — giống như browser
        render(<SearchBar value="" onChange={() => {}} ariaLabel="Search projects"/>)

        // 2. screen.getByRole() tìm element như cách người dùng thấy nó
        const input = screen.getByRole('textbox', {name: "Search projects"})

        // 3. assert: element có mặt trên màn hình
        expect(input).toBeInTheDocument()
    })

    it('calls onChange when the user types', () => {
        // vi.fn() = hàm giả, ghi lại mọi lần được gọi
        const onChange = vi.fn()
        render(<SearchBar value="" onChange={onChange} ariaLabel="Search projects"/>)

        // fireEvent.change = mô phỏng người dùng gõ vào ô input
        fireEvent.change(screen.getByRole('textbox'), {target: {value: "web"}})

        expect(onChange).toHaveBeenCalledWith("web")
    })

    it('shows the clear button only when there is text', () => {
        // Có text → nút × xuất hiện
        render(<SearchBar value="web" onChange={() => {}} clearLabel="Clear search"/>)
        expect(screen.getByRole('button', {name: "Clear search"})).toBeInTheDocument()
    })
})
