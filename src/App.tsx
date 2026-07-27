import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { Layout } from './components/Layout';
import { DreamDetailPage } from './pages/DreamDetailPage';
import { DreamFormPage } from './pages/DreamFormPage';
import { InterpretPage } from './pages/InterpretPage';
import { SettingsPage } from './pages/SettingsPage';
import { TimelinePage } from './pages/TimelinePage';
import { TodayPage } from './pages/TodayPage';

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route element={<Layout />}>
          <Route index element={<TodayPage />} />
          <Route path="timeline" element={<TimelinePage />} />
          <Route path="settings" element={<SettingsPage />} />
          <Route path="dream/new" element={<DreamFormPage />} />
          <Route path="dream/:id" element={<DreamDetailPage />} />
          <Route path="dream/:id/edit" element={<DreamFormPage />} />
          <Route path="dream/:id/interpret" element={<InterpretPage />} />
          {/* Reserved for later versions */}
          <Route path="threads" element={<Navigate to="/" replace />} />
          <Route path="graph" element={<Navigate to="/" replace />} />
          <Route path="chat" element={<Navigate to="/" replace />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Route>
      </Routes>
    </BrowserRouter>
  );
}
