import FeedPage from './pages/FeedPage'
import ExplorePage from './pages/ExplorePage'
import LoginPage from './pages/LoginPage'
import Register from './pages/Register'
import CreateRoutePage from './pages/CreateRoutePage'
import RouteDetailPage from './pages/RouteDetailPage'
import Layout from './components/common/Layout'
import LikedRoutesPage from './pages/LikedRoutesPage'
import Profile from './pages/Profile'
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom'

// ─── 인증 가드 ────────────────────────────────────────────────────────────────
const ProtectedRoute = ({ children }) => {
  const token = localStorage.getItem('accessToken');
  if (!token) return <Navigate to="/login" replace />;
  return children;
};

function App() {
  return (
    <Router>
      <Routes>
        <Route path="/login" element={<LoginPage />} />
        <Route path="/register" element={<Register />} />

        <Route path="/" element={
          <ProtectedRoute>
            <Layout />
          </ProtectedRoute>
        }>
          <Route index element={<FeedPage />} />
          <Route path="/explore" element={<ExplorePage />} />
          <Route path="/create" element={<CreateRoutePage />} />
          <Route path='/likey' element={<LikedRoutesPage />} />
          <Route path="/profile" element={<Profile />} />
          <Route path="/profile/:id" element={<Profile />} />
          <Route path="/detail/:id" element={<RouteDetailPage />} />
        </Route>

        {/* 정의되지 않은 경로는 로그인으로 리다이렉트 */}
        <Route path="*" element={<Navigate to="/login" replace />} />
      </Routes>
    </Router>
  )
}

export default App
