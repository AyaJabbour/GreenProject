import React from 'react'
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom'
import AppLayout from '@/components/layout/AppLayout'
import { AuthProvider, useAuth } from '@/context/AuthContext'
import ActorsPage from '@/pages/ActorsPage'
import AlertsPage from '@/pages/AlertsPage'
import AnalyticsPage from '@/pages/AnalyticsPage'
import AuditPage from '@/pages/AuditPage'
import BlockagesPage from '@/pages/BlockagesPage'
import DashboardPage from '@/pages/DashboardPage'
import DecisionsPage from '@/pages/DecisionsPage'
import LoginPage from '@/pages/LoginPage'
import ProjectDetailPage from '@/pages/ProjectDetailPage'
import ProjectsPage from '@/pages/ProjectsPage'
import RegisterPage from '@/pages/RegisterPage'
import ScenariosPage from '@/pages/ScenariosPage'
import TasksPage from '@/pages/TasksPage'

function ProtectedRoute({ children }: { children: React.ReactNode }) {
  const { user, loading } = useAuth()
  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-50 text-sm text-slate-500">
        Chargement de GreenProject...
      </div>
    )
  }
  if (!user) {
    return <Navigate to="/login" replace />
  }
  return <>{children}</>
}

export default function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Routes>
          <Route path="/login" element={<LoginPage />} />
          <Route path="/register" element={<RegisterPage />} />

          <Route
            path="/"
            element={
              <ProtectedRoute>
                <AppLayout />
              </ProtectedRoute>
            }
          >
            <Route index element={<DashboardPage />} />
            <Route path="projects" element={<ProjectsPage />} />
            <Route path="projects/:id" element={<ProjectDetailPage />} />
            <Route path="tasks" element={<TasksPage />} />
            <Route path="blockages" element={<BlockagesPage />} />
            <Route path="decisions" element={<DecisionsPage />} />
            <Route path="actors" element={<ActorsPage />} />
            <Route path="analytics" element={<AnalyticsPage />} />
            <Route path="scenarios" element={<ScenariosPage />} />
            <Route path="alerts" element={<AlertsPage />} />
            <Route path="audit" element={<AuditPage />} />
          </Route>

          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  )
}
