import Header from './Header'
import Footer from './Footer'
import Preloader from './Preloader'
import Iris from './Iris'
import BrandMark from './BrandMark'
import FilterPill from './FilterPill'
import GrainOverlay from './GrainOverlay'
import ContentMarks from './ContentMarks'

export default function Layout({ children }) {
  return (
    <div className="relative min-h-screen bg-paper text-ink">
      <a
        href="#main"
        className="skip-link rounded-btn border border-ink bg-panel px-4 py-2 font-mono text-[10px] uppercase tracking-[0.12em]"
      >
        Skip to content
      </a>
      <Preloader />
      <Iris />
      <BrandMark />
      <Header />
      <main id="main" tabIndex={-1} className="site-main">
        {children}
      </main>
      <Footer />
      <FilterPill />
      <GrainOverlay />
      <ContentMarks />
    </div>
  )
}
