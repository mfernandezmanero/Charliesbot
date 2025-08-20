import { Routes, Route, Navigate } from 'react-router-dom'
import { useState, useEffect } from 'react'
import Layout from './components/Layout'
import DataSource from './pages/DataSource'
import Appearance from './pages/Appearance'
import Playground from './pages/Playground'
import ConversationLogs from './pages/ConversationLogs'
import Integration from './pages/Integration'
import UserProfile from './pages/UserProfile'
import Login from './pages/Login'
import { AuthProvider, useAuth } from './contexts/AuthContext'

function AppContent() {
  const { isAuthenticated, loading } = useAuth()

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary-600"></div>
      </div>
    )
  }

  if (!isAuthenticated) {
    return <Login />
  }

  return (
    <Layout>
      <Routes>
        <Route path="/" element={<Navigate to="/data-source" replace />} />
        <Route path="/data-source" element={<DataSource />} />
        <Route path="/appearance" element={<Appearance />} />
        <Route path="/playground" element={<Playground />} />
        <Route path="/conversation-logs" element={<ConversationLogs />} />
        <Route path="/integration" element={<Integration />} />
        <Route path="/profile" element={<UserProfile />} />
        <Route path="*" element={<Navigate to="/data-source" replace />} />
      </Routes>
    </Layout>
  )
}

function App() {
  return (
    <AuthProvider>
      <AppContent />
    </AuthProvider>
  )
}

export default App