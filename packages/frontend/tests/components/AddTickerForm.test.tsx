import { render, screen, fireEvent } from '@testing-library/react'
import AddTickerForm from "@/components/AddTickerForm"

const mockOnAddTicker = jest.fn()

describe('AddTickerForm', () => {
  beforeEach(() => {
    mockOnAddTicker.mockClear()
  })

  it('renders input and button', () => {
    render(<AddTickerForm onAddTicker={mockOnAddTicker} isLoading={false} />)
    
    expect(screen.getByRole('textbox')).toBeInTheDocument()
    expect(screen.getByRole('button')).toBeInTheDocument()
  })

  it('calls onAddTicker when form is submitted', () => {
    render(<AddTickerForm onAddTicker={mockOnAddTicker} isLoading={false} />)
    
    const input = screen.getByRole('textbox')
    const button = screen.getByRole('button')
    fireEvent.change(input, { target: { value: 'BTCUSD' } })
    
    fireEvent.click(button)
    
    expect(mockOnAddTicker).toHaveBeenCalledWith('BTCUSD')
  })

  it('calls onAddTicker when form is submitted via Enter', () => {
    render(<AddTickerForm onAddTicker={mockOnAddTicker} isLoading={false} />)
    
    const input = screen.getByRole('textbox')
    const form = input.closest('form')
    
    fireEvent.change(input, { target: { value: 'ETHUSD' } })
    
    if (form) {
      fireEvent.submit(form)
    } else {
      fireEvent.keyDown(input, { 
        key: 'Enter', 
        code: 'Enter', 
        keyCode: 13,
        which: 13 
      })
    }
    
    expect(mockOnAddTicker).toHaveBeenCalledWith('ETHUSD')
  })

  it('disables button when loading', () => {
    render(<AddTickerForm onAddTicker={mockOnAddTicker} isLoading={true} />)
    
    expect(screen.getByRole('button')).toBeDisabled()
  })

  it('does not submit when input is empty', () => {
    render(<AddTickerForm onAddTicker={mockOnAddTicker} isLoading={false} />)
    
    const button = screen.getByRole('button')

    fireEvent.click(button)
    
    expect(mockOnAddTicker).not.toHaveBeenCalled()
  })
})