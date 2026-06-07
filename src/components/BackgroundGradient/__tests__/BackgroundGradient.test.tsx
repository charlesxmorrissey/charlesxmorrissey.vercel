import { render, screen } from '@testing-library/react'
import * as utils from 'utils'

import { BackgroundGradient } from '../'

describe('BackgroundGradient', () => {
  beforeEach(() => {
    vi.spyOn(utils, 'setBackgroundHue').mockImplementation(() => {})
  })

  afterEach(() => {
    vi.restoreAllMocks()
  })

  it('renders a main wrapper and its children', () => {
    render(
      <BackgroundGradient>
        <p>child</p>
      </BackgroundGradient>,
    )

    expect(screen.getByText('child')).toBeInTheDocument()
    expect(document.querySelector('main')).toBeInTheDocument()
  })

  it('sets the background hue on the main element', () => {
    render(<BackgroundGradient>x</BackgroundGradient>)

    expect(utils.setBackgroundHue).toHaveBeenCalledWith(
      expect.objectContaining({ tagName: expect.stringMatching(/main/i) }),
    )
  })
})
