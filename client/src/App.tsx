import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider } from './auth/AuthContext';
import { ProtectedRoute } from './auth/ProtectedRoute';
import { LoginPage } from './pages/LoginPage';
import { AppShell } from './components/layout/AppShell';
import { ProfilesListPage } from './pages/ProfilesListPage';
import { ProfileBuilderPage } from './pages/ProfileBuilderPage';
import { GalleryPage } from './pages/GalleryPage';
import { StyleProfilesListPage } from './pages/StyleProfilesListPage';
import { StyleProfileEditorPage } from './pages/StyleProfileEditorPage';

export default function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <Routes>
          <Route path="/login" element={<LoginPage />} />
          <Route
            path="/app"
            element={
              <ProtectedRoute>
                <AppShell />
              </ProtectedRoute>
            }
          >
            <Route index element={<Navigate to="profiles" replace />} />
            <Route path="profiles" element={<ProfilesListPage />} />
            <Route path="profiles/new" element={<ProfileBuilderPage />} />
            <Route path="profiles/:id" element={<ProfileBuilderPage />} />
            <Route path="gallery" element={<GalleryPage />} />
            <Route path="style-profiles" element={<StyleProfilesListPage />} />
            <Route path="style-profiles/new" element={<StyleProfileEditorPage />} />
            <Route path="style-profiles/:id" element={<StyleProfileEditorPage />} />
          </Route>
          <Route path="*" element={<Navigate to="/app" replace />} />
        </Routes>
      </AuthProvider>
    </BrowserRouter>
  );
}
