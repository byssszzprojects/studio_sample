import { createContext, useCallback, useContext, useMemo, useState } from 'react'
import { projects } from '../data/projects'
import { filterPresets } from '../data/site'

const FilterContext = createContext(null)

export function FilterProvider({ children }) {
  // Start on "All" so the works index is complete on first visit.
  const [index, setIndex] = useState(filterPresets.length - 1)
  const preset = filterPresets[index]

  const filtered = useMemo(() => {
    if (preset.category === 'All') return projects
    return projects.filter((p) => p.category === preset.category || p.tags.includes(preset.category))
  }, [preset.category])

  const cycle = useCallback(() => {
    setIndex((i) => (i + 1) % filterPresets.length)
  }, [])

  const reset = useCallback(() => {
    setIndex(filterPresets.length - 1)
  }, [])

  const setCategory = useCallback((category) => {
    const found = filterPresets.findIndex((p) => p.category === category)
    if (found !== -1) setIndex(found)
  }, [])

  const value = useMemo(
    () => ({
      index,
      preset,
      presets: filterPresets,
      filtered,
      count: filtered.length,
      total: projects.length,
      isFiltered: preset.category !== 'All',
      cycle,
      reset,
      setCategory,
    }),
    [index, preset, filtered, cycle, reset, setCategory]
  )

  return <FilterContext.Provider value={value}>{children}</FilterContext.Provider>
}

export function useFilter() {
  const ctx = useContext(FilterContext)
  if (!ctx) throw new Error('useFilter must be used inside FilterProvider')
  return ctx
}
