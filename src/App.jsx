import { lazy, Suspense } from 'react'
import { AnimatePresence } from 'framer-motion'
import { Route, Routes, useLocation } from 'react-router-dom'
import Layout from './components/Layout'
import PageTransition from './components/PageTransition'
import ScrollManager from './components/ScrollManager'
import { SmoothScrollProvider } from './context/SmoothScrollProvider'
import { FilterProvider } from './context/FilterProvider'
import Home from './pages/Home'

const Works = lazy(() => import('./pages/Works'))
const Selected = lazy(() => import('./pages/Selected'))
const Project = lazy(() => import('./pages/Project'))
const Journal = lazy(() => import('./pages/Journal'))
const About = lazy(() => import('./pages/About'))
const Contact = lazy(() => import('./pages/Contact'))
const Film = lazy(() => import('./pages/Film'))
const NotFound = lazy(() => import('./pages/NotFound'))

function RouteFallback() {
  return (
    <div className="page-shell flex min-h-[70vh] items-center justify-center">
      <p className="mono-sm text-muted">Loading…</p>
    </div>
  )
}

function AnimatedRoutes() {
  const location = useLocation()

  return (
    <AnimatePresence mode="wait" initial={false}>
      <PageTransition key={location.pathname}>
        <Suspense fallback={<RouteFallback />}>
          <Routes location={location}>
            <Route path="/" element={<Home />} />
            <Route path="/works" element={<Works />} />
            <Route path="/selected" element={<Selected />} />
            <Route path="/work/:slug" element={<Project />} />
            <Route path="/journal" element={<Journal />} />
            <Route path="/about" element={<About />} />
            <Route path="/contact" element={<Contact />} />
            <Route path="/film" element={<Film />} />
            <Route path="*" element={<NotFound />} />
          </Routes>
        </Suspense>
      </PageTransition>
    </AnimatePresence>
  )
}

export default function App() {
  return (
    <SmoothScrollProvider>
      <FilterProvider>
        <Layout>
          <ScrollManager />
          <AnimatedRoutes />
        </Layout>
      </FilterProvider>
    </SmoothScrollProvider>
  )
}
