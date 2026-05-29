import { Routes, Route } from 'react-router-dom'
import { Layout } from 'antd'
import Sidebar from './components/Sidebar'
import EditorPage from './pages/EditorPage'
import PlatformsPage from './pages/PlatformsPage'
import HistoryPage from './pages/HistoryPage'
import DraftsPage from './pages/DraftsPage'
import ScheduledPage from './pages/ScheduledPage'
import SettingsPage from './pages/SettingsPage'

const { Content } = Layout

function App() {
  return (
    <Layout style={{ minHeight: '100vh' }}>
      <Sidebar />
      <Layout style={{ marginLeft: 220 }}>
        <Content style={{ padding: '24px', background: '#f5f5f5' }}>
          <Routes>
            <Route path="/" element={<EditorPage />} />
            <Route path="/drafts" element={<DraftsPage />} />
            <Route path="/scheduled" element={<ScheduledPage />} />
            <Route path="/platforms" element={<PlatformsPage />} />
            <Route path="/history" element={<HistoryPage />} />
            <Route path="/settings" element={<SettingsPage />} />
          </Routes>
        </Content>
      </Layout>
    </Layout>
  )
}

export default App
