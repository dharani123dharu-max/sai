/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { ErrorBoundary } from './components/ErrorBoundary';
import { AppProvider } from './context/AppContext';
import { Layout } from './components/Layout';
import { FinderPage } from './pages/FinderPage';
import { ToolkitPage } from './pages/ToolkitPage';
import { StudioPage } from './pages/StudioPage';
import { SavedPage } from './pages/SavedPage';
import { AdminLoginPage } from './pages/AdminLoginPage';
import { AdminPage } from './pages/AdminPage';

export default function App() {
  return (
    <ErrorBoundary>
      <BrowserRouter>
        <AppProvider>
          <Layout>
            <Routes>
              <Route path="/" element={<FinderPage />} />
              <Route path="/toolkit" element={<ToolkitPage />} />
              <Route path="/studio" element={<StudioPage />} />
              <Route path="/saved" element={<SavedPage />} />
              <Route path="/admin/login" element={<AdminLoginPage />} />
              <Route path="/admin" element={<AdminPage />} />
              <Route path="*" element={<Navigate to="/" replace />} />
            </Routes>
          </Layout>
        </AppProvider>
      </BrowserRouter>
    </ErrorBoundary>
  );
}
