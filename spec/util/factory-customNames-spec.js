const Factory = require('../../src/util/factory')
const d3 = require('d3')
const GraphingRadar = require('../../src/graphing/radar')

jest.mock('d3', () => ({
  csv: jest.fn(),
  json: jest.fn(),
  selectAll: jest.fn(() => ({ remove: jest.fn() })),
}))

jest.mock('../../src/graphing/radar', () =>
  jest.fn(() => ({
    init: jest.fn().mockReturnThis(),
    plot: jest.fn(),
  })),
)

jest.mock('../../src/config', () => () => ({
  featureToggles: { UIRefresh2022: true, normalizeRingNameHoldToCaution: true },
}))

jest.mock('../../src/graphing/config', () => {
  const config = jest.requireActual('../../src/graphing/config')
  return {
    ...config,
    graphConfig: {
      ...config.graphConfig,
      quadrants: ['Design and Delivery', 'Platforms', 'Tools', 'Languages & Frameworks'],
      rings: ['Adopt', 'Research and Development', 'Assess', 'Caution'],
    },
  }
})

describe('Factory with custom quadrant and ring names', () => {
  beforeEach(() => {
    document.body.innerHTML = `
      <div class="helper-description"><p></p><div class="loader-text"></div></div>
      <div class="input-sheet-form"></div>
    `
    jest.spyOn(window, 'addEventListener').mockImplementation(() => {})
  })

  afterEach(() => {
    jest.restoreAllMocks()
    window.history.replaceState(null, '', '/')
    document.body.innerHTML = ''
  })

  it.each(['csv', 'json'])('keeps %s blips whose configured names contain "and"', async (format) => {
    const data = [
      { name: 'Custom quadrant', ring: 'Adopt', quadrant: 'Design and Delivery', isNew: 'TRUE', description: '' },
      { name: 'Custom ring', ring: 'Research and Development', quadrant: 'Tools', isNew: 'FALSE', description: '' },
      { name: 'Default alias', ring: 'Adopt', quadrant: 'languages-and-frameworks', isNew: 'FALSE', description: '' },
    ]
    if (format === 'csv') {
      data.columns = Object.keys(data[0])
    }
    const url = `https://example.com/radar.${format}`
    window.history.replaceState(null, '', `/?documentId=${encodeURIComponent(url)}`)
    d3[format].mockResolvedValue(data)

    Factory().build()
    await Promise.resolve()

    expect(d3[format]).toHaveBeenCalledWith(url)
    expect(GraphingRadar).toHaveBeenCalledTimes(1)
    const radar = GraphingRadar.mock.calls[0][1]
    const quadrants = radar.quadrants().map(({ quadrant }) => quadrant)
    expect(quadrants[0].blips().map((blip) => blip.name())).toEqual(['Custom quadrant'])
    expect(quadrants[2].blips().map((blip) => [blip.name(), blip.ring().name()])).toEqual([
      ['Custom ring', 'Research and Development'],
    ])
    expect(quadrants[3].blips().map((blip) => blip.name())).toEqual(['Default alias'])
  })
})
