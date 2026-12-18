import { useState } from 'react';
import { AppShell } from './components/AppShell';
import { ErrorBoundary } from './components/ErrorBoundary';
import { CampusProvider, useCampus } from './context/CampusContext';
import { AdminDashboard } from './modules/AdminDashboard';
import { DigitalSignage } from './modules/DigitalSignage';
import { FloorWiseIndoorMap } from './modules/FloorWiseIndoorMap';
import { InteractiveCampusMap } from './modules/InteractiveCampusMap';
import { NavigationExperience } from './modules/NavigationExperience';
import { QrWayfinding } from './modules/QrWayfinding';
import { SmartDashboard } from './modules/SmartDashboard';

function CampusModules() {
  const { activeModule } = useCampus();
  const [signageFullscreen, setSignageFullscreen] = useState(false);

  const isFullscreenSignage = activeModule === 'signage' && signageFullscreen;

  return (
    <AppShell fullscreenSignage={isFullscreenSignage}>
      {activeModule === 'dashboard' && <SmartDashboard />}
      {activeModule === 'campus-map' && <InteractiveCampusMap />}
      {activeModule === 'indoor-map' && <FloorWiseIndoorMap />}
      {activeModule === 'navigation' && <NavigationExperience />}
      {activeModule === 'qr' && <QrWayfinding />}
      {activeModule === 'signage' && (
        <DigitalSignage
          fullscreen={signageFullscreen}
          onToggleFullscreen={setSignageFullscreen}
        />
      )}
      {activeModule === 'admin' && <AdminDashboard />}
    </AppShell>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <CampusProvider>
        <CampusModules />
      </CampusProvider>
    </ErrorBoundary>
  );
}
