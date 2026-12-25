import { useEffect, useState } from 'react';
import { AnimatePresence, MotionConfig, motion } from 'framer-motion';
import { AccessibilityProvider, useAccessibility } from './context/AccessibilityContext';
import { LandingPage } from './components/LandingPage';
import { AccessibilitySetup } from './components/AccessibilitySetup';
import { Dashboard } from './components/Dashboard';
import { AiVision } from './components/features/AiVision';
import { ReadAnything } from './components/features/ReadAnything';
import { AskSurroundings } from './components/features/AskSurroundings';
import { SmartNavigation } from './components/features/SmartNavigation';
import { VoicePhoneAssistant } from './components/features/VoicePhoneAssistant';
import { GlobalVoiceAssistant } from './components/GlobalVoiceAssistant';
import { AccessibleModal } from './components/AccessibleModal';
import { VoiceGuideController } from './components/VoiceGuideController';
import { HistoryModal } from './components/features/HistoryModal';
import { DemoWalkthrough } from './components/DemoWalkthrough';
import { GlobalFooter } from './components/GlobalFooter';
import { IndoorNavigation } from './components/features/IndoorNavigation';
import { PersonalCompanion } from './components/features/PersonalCompanion';
import { ConversationAssistant } from './components/features/ConversationAssistant';
import { LiveTranslator } from './components/features/LiveTranslator';
import {
  ApplianceAssistant,
  ClothingAssistant,
  CurrencyRecognition,
  FindMyObject,
  MedicineReader,
  ProductIdentifier,
  TransportAssistant,
} from './components/features/SpecializedVisionTools';

function DrishtiRouter() {
  const { activeScreen } = useAccessibility();

  const renderScreen = () => {
    switch (activeScreen) {
      case 'landing':
        return <LandingPage />;
      case 'setup':
        return <AccessibilitySetup />;
      case 'dashboard':
        return <Dashboard />;
      case 'vision':
        return <AiVision />;
      case 'read':
        return <ReadAnything />;
      case 'ask':
        return <AskSurroundings />;
      case 'navigation':
        return <SmartNavigation />;
      case 'assistant':
        return <VoicePhoneAssistant />;
      case 'indoor':
        return <IndoorNavigation />;
      case 'companion':
        return <PersonalCompanion />;
      case 'conversation':
        return <ConversationAssistant />;
      case 'translator':
        return <LiveTranslator />;
      case 'transport':
        return <TransportAssistant />;
      case 'appliance':
        return <ApplianceAssistant />;
      case 'find-object':
        return <FindMyObject />;
      case 'clothing':
        return <ClothingAssistant />;
      case 'product':
        return <ProductIdentifier />;
      case 'currency':
        return <CurrencyRecognition />;
      case 'medicine':
        return <MedicineReader />;
    }
  };

  return (
    <div className="flex min-h-screen flex-col">
      <div className="flex-1">
        <AnimatePresence mode="wait">
          <motion.div
            key={activeScreen}
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -4 }}
            transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
          >
            {renderScreen()}
          </motion.div>
        </AnimatePresence>
      </div>
      <GlobalFooter />
      <AccessibleModal />
      <HistoryModal />
      <DemoWalkthrough />
      <VoiceGuideController />
      <GlobalVoiceAssistant />
    </div>
  );
}

export default function App() {
  const [mapsQuotaExceeded, setMapsQuotaExceeded] = useState(false);

  useEffect(() => {
    const onQuotaExceeded = () => setMapsQuotaExceeded(true);
    window.addEventListener('gmp-quota-exceeded', onQuotaExceeded);
    return () => window.removeEventListener('gmp-quota-exceeded', onQuotaExceeded);
  }, []);

  return (
    <MotionConfig reducedMotion="user">
      <a href="#main-content" className="skip-link">
        Skip to main content
      </a>

      {mapsQuotaExceeded && (
        <div
          role="alert"
          className="bg-amber-50 border-b border-amber-200 text-amber-900 px-4 py-2.5 text-xs md:text-sm text-center sticky top-0 z-50 shadow-sm"
        >
          <span>
            Google Maps Platform quota reached. If you are the app owner, visit{' '}
            <a
              href="https://developers.google.com/maps/ai/ai-studio?utm_campaign=gmp_mcp_codeassist_v1_aistudio#quota_exceeded_errors"
              target="_blank"
              rel="noopener noreferrer"
              className="underline font-semibold text-amber-950 hover:text-amber-800"
            >
              maps developer site
            </a>{' '}
            for instructions to update your account.
          </span>
        </div>
      )}

      <AccessibilityProvider>
        <DrishtiRouter />
      </AccessibilityProvider>
    </MotionConfig>
  );
}
