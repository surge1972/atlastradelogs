import { Routes, Route } from 'react-router-dom'
import Landing from './pages/Landing'
import VCDemo from './pages/VCDemo'
import Portal from './pages/Portal'
import TheProblem from './pages/TheProblem'
import TheShift from './pages/TheShift'
import YourNode from './pages/YourNode'
import TheNetwork from './pages/TheNetwork'
import TheBrain from './pages/TheBrain'
import WhyUs from './pages/WhyUs'
import Atlas01 from './pages/atlas/Atlas01'
import Atlas02 from './pages/atlas/Atlas02'
import Atlas03 from './pages/atlas/Atlas03'
import Atlas04 from './pages/atlas/Atlas04'
import Atlas05 from './pages/atlas/Atlas05'
import Atlas06 from './pages/atlas/Atlas06'
import Atlas07 from './pages/atlas/Atlas07'
import Atlas08 from './pages/atlas/Atlas08'
import Atlas09 from './pages/atlas/Atlas09'
import Atlas10 from './pages/atlas/Atlas10'
import Atlas11 from './pages/atlas/Atlas11'
import Atlas12 from './pages/atlas/Atlas12'
import Atlas13 from './pages/atlas/Atlas13'
import Atlas14 from './pages/atlas/Atlas14'
import Onboarding from './pages/Onboarding'
import Demo from './pages/Demo'
import SurgeGPT from './pages/SurgeGPT'
import SandboxApp from './pages/SandboxApp'
import AtlasAcademy from './pages/AtlasAcademy'
import PricingV2 from './pages/PricingV2'
import Checkout from './pages/Checkout'
import AtlasBoot from './pages/AtlasBoot'
import TrainingCenter from './pages/TrainingCenter'
import DevDashboard from './pages/DevDashboard'
import SkillTree from './pages/SkillTree'
import PaperTrading from './pages/PaperTrading'
import DeptAccuracy from './pages/DeptAccuracy'
import AtlasOS from './pages/AtlasOS'
import AssistedTrading from './pages/AssistedTrading'
import PortfolioManager from './pages/PortfolioManager'
import AtlasCanvas from './pages/AtlasCanvas'
import AtlasCanvasV2 from './pages/AtlasCanvasV2'
import AtlasBuilder from './pages/AtlasBuilder'
import AtlasTraining from './pages/AtlasTraining'
import Watchtower from './pages/Watchtower'
import ResearchEngine from './pages/ResearchEngine'
import TrackRecord from './pages/TrackRecord'
import OrganismHome from './pages/OrganismHome'
import ValidationDashboard from './pages/ValidationDashboard'
import StrategyMarketplace from './pages/StrategyMarketplace'
import AutoPilot from './pages/AutoPilot'
import CollectiveIntel from './pages/CollectiveIntel'
import ObserverTraces from './pages/ObserverTraces'
import KnowledgeGraph from './pages/KnowledgeGraph'
import LiveTrading from './pages/LiveTrading'
import ReplayDashboard from './pages/ReplayDashboard'
import CopyTradeApp from './pages/CopyTradeApp'

export default function App() {
  return (
    <Routes>
      <Route path="/" element={<Landing />} />
      <Route path="/portal" element={<Portal />} />
      <Route path="/the-problem" element={<TheProblem />} />
      <Route path="/the-shift" element={<TheShift />} />
      <Route path="/your-node" element={<YourNode />} />
      <Route path="/the-network" element={<TheNetwork />} />
      <Route path="/the-brain" element={<TheBrain />} />
      <Route path="/why-surge" element={<WhyUs />} />
      <Route path="/atlas-1" element={<Atlas01 />} />
      <Route path="/atlas-2" element={<Atlas02 />} />
      <Route path="/atlas-3" element={<Atlas03 />} />
      <Route path="/atlas-4" element={<Atlas04 />} />
      <Route path="/atlas-5" element={<Atlas05 />} />
      <Route path="/atlas-6" element={<Atlas06 />} />
      <Route path="/atlas-7" element={<Atlas07 />} />
      <Route path="/atlas-8" element={<Atlas08 />} />
      <Route path="/atlas-9" element={<Atlas09 />} />
      <Route path="/atlas-10" element={<Atlas10 />} />
      <Route path="/atlas-11" element={<Atlas11 />} />
      <Route path="/atlas-12" element={<Atlas12 />} />
      <Route path="/atlas-13" element={<Atlas13 />} />
      <Route path="/atlas-14" element={<Atlas14 />} />
      <Route path="/onboarding" element={<Onboarding />} />
      <Route path="/boot" element={<AtlasBoot />} />
      <Route path="/demo" element={<Demo />} />
      <Route path="/vc" element={<VCDemo />} />
      <Route path="/surgegpt" element={<SurgeGPT />} />
      <Route path="/sandbox" element={<SandboxApp />} />
      <Route path="/academy" element={<AtlasAcademy />} />
      <Route path="/dev" element={<DevDashboard />} />
      <Route path="/pricing" element={<PricingV2 />} />
      <Route path="/checkout" element={<Checkout />} />
      <Route path="/training" element={<TrainingCenter />} />
      <Route path="/skills" element={<SkillTree />} />
      <Route path="/paper" element={<PaperTrading />} />
      <Route path="/accuracy" element={<DeptAccuracy />} />
      <Route path="/atlas-os" element={<AtlasOS />} />
      <Route path="/assisted" element={<AssistedTrading />} />
      <Route path="/portfolio" element={<PortfolioManager />} />
      <Route path="/watchtower" element={<Watchtower />} />
      <Route path="/research" element={<ResearchEngine />} />
      <Route path="/track-record" element={<TrackRecord />} />
      <Route path="/canvas" element={<AtlasCanvasV2 />} />
      <Route path="/canvas-v1" element={<AtlasCanvas />} />
      <Route path="/atlas-builder" element={<AtlasBuilder />} />
      <Route path="/atlas-training" element={<AtlasTraining />} />
      <Route path="/organism" element={<OrganismHome />} />
      <Route path="/validation" element={<ValidationDashboard />} />
      <Route path="/marketplace" element={<StrategyMarketplace />} />
      <Route path="/autopilot" element={<AutoPilot />} />
      <Route path="/collective" element={<CollectiveIntel />} />
      <Route path="/observer" element={<ObserverTraces />} />
      <Route path="/knowledge" element={<KnowledgeGraph />} />
      <Route path="/live" element={<LiveTrading />} />
      <Route path="/replay" element={<ReplayDashboard />} />
      <Route path="/copytrade" element={<CopyTradeApp />} />
    </Routes>
  )
}
