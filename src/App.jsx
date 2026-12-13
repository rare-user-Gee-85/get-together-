import { useState, useEffect, useRef } from 'react';
import HomeScreen from './components/HomeScreen';
import SetupScreen from './components/SetupScreen';
import Dashboard from './components/Dashboard';
import RSVPView from './components/RSVPView';
import JoinView from './components/JoinView';
import RulesPage from './components/RulesPage';
import PrivacyPage from './components/PrivacyPage';
import { SignInBox, MyEvents } from './components/SignIn';
import { createEvent, updateEvent, getEventManage, supabase, saveMyEvent } from './cloud';

const STORAGE_KEY = 'get-together-event';

const saveLocal = (data) => {
  try { localStorage.setItem(STORAGE_KEY, JSON.stringify({ ...data, screen: 'dashboard' })); } catch (e) {}
};

// What goes to the cloud: the plan, without local-only fields.
const cloudPayload = ({ event, hosts, guests, items, guide }) => ({ event, hosts, guests, items, guide });

export default function App() {
  const [screen, setScreen] = useState('home');
  const [cookoutData, setCookoutData] = useState(null);
  const [rsvps, setRsvps] = useState([]);
  const [syncState, setSyncState] = useState('local'); // local | saving | saved | offline
  const saveTimer = useRef(null);
  const [user, setUser] = useState(null);
  const [showSignIn, setShowSignIn] = useState(false);

  // Host sign-in state (optional). Picks up the session from an email link too.
  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => setUser(data?.session?.user || null));
    const { data: sub } = supabase.auth.onAuthStateChange((_e, session) => setUser(session?.user || null));
    return () => sub?.subscription?.unsubscribe();
  }, []);

  // Signed in with an event open: make sure it's saved to the account.
  useEffect(() => {
    const cloud = cookoutData?.cloud;
    if (user && cloud) saveMyEvent(cloud.code, cloud.token).catch(() => {});
  }, [user?.id, cookoutData?.cloud?.code]);

  const openEvent = async (code, token) => {
    const res = await refreshFromCloud(code, token, { replacePlan: true });
    if (res) setScreen('dashboard');
  };

  const refreshFromCloud = async (code, token, { replacePlan } = {}) => {
    try {
      const res = await getEventManage(code, token);
      if (!res) return null;
      setRsvps(res.rsvps || []);
      if (replacePlan) {
        const data = { ...res.data, cloud: { code, token } };
        setCookoutData(data);
        saveLocal(data);
      }
      setSyncState('saved');
      return res;
    } catch (e) { setSyncState('offline'); return null; }
  };

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const page = params.get('page');
    if (page === 'rules') { setScreen('rules'); return; }
    if (page === 'privacy') { setScreen('privacy'); return; }
    if (params.get('rsvp')) { setScreen('rsvp'); return; }   // older invite links
    if (params.get('e')) { setScreen('join'); return; }

    // Host's private manage link: open this event on this device.
    const manage = params.get('manage');
    if (manage && manage.includes('.')) {
      const [code, token] = manage.split('.');
      window.history.replaceState(null, '', '/');
      refreshFromCloud(code, token, { replacePlan: true }).then(res => {
        if (res) setScreen('dashboard');
      });
      return;
    }

    try {
      const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || 'null');
      if (saved?.event && saved?.screen === 'dashboard') {
        if (!saved.cloud) { setCookoutData(saved); setScreen('dashboard'); return; }
        // Load the latest from the cloud first so an old copy on this phone never overwrites it.
        refreshFromCloud(saved.cloud.code, saved.cloud.token, { replacePlan: true }).then(res => {
          if (!res) setCookoutData(saved);
          setScreen('dashboard');
        });
      }
    } catch (e) {}
  }, []);

  // Pick up new RSVPs when the host comes back to the app.
  useEffect(() => {
    const cloud = cookoutData?.cloud;
    if (screen !== 'dashboard' || !cloud) return;
    const onFocus = () => refreshFromCloud(cloud.code, cloud.token);
    window.addEventListener('focus', onFocus);
    const t = setInterval(onFocus, 30000);
    return () => { window.removeEventListener('focus', onFocus); clearInterval(t); };
  }, [screen, cookoutData?.cloud?.code]);

  const handleSetupComplete = async ({ event, hosts, guests }) => {
    let data = { event, hosts, guests, items: [] };
    setCookoutData(data);
    setScreen('dashboard');
    saveLocal(data);
    try {
      setSyncState('saving');
      const cloud = await createEvent(cloudPayload(data));
      data = { ...data, cloud };
      setCookoutData(data);
      saveLocal(data);
      setSyncState('saved');
    } catch (e) { setSyncState('offline'); }
  };

  const handleDataChange = (updated) => {
    setCookoutData(prev => {
      const data = { ...prev, ...(typeof updated === 'function' ? updated(prev) : updated) };
      saveLocal(data);
      if (data.cloud) {
        clearTimeout(saveTimer.current);
        setSyncState('saving');
        saveTimer.current = setTimeout(() => {
          updateEvent(data.cloud.code, data.cloud.token, cloudPayload(data))
            .then(ok => setSyncState(ok ? 'saved' : 'offline'))
            .catch(() => setSyncState('offline'));
        }, 800);
      }
      return data;
    });
  };

  const handleReset = () => {
    try { localStorage.removeItem(STORAGE_KEY); } catch (e) {}
    setCookoutData(null);
    setRsvps([]);
    setSyncState('local');
    setScreen('home');
  };

  const skipNav = screen === 'dashboard' ? (
    <a href="#main-content" className="skip-nav">Skip to main content</a>
  ) : null;

  const signInModal = showSignIn ? (
    <SignInBox onClose={(ok) => { setShowSignIn(false); if (ok && screen === 'home') setScreen('mine'); }} />
  ) : null;

  if (screen === 'rules') return <RulesPage />;
  if (screen === 'privacy') return <PrivacyPage />;
  if (screen === 'mine') return (
    <MyEvents user={user} currentCode={cookoutData?.cloud?.code}
      onOpen={openEvent}
      onNew={() => setScreen('setup')}
      onBack={() => setScreen(cookoutData ? 'dashboard' : 'home')}
      onSignedOut={() => setScreen(cookoutData ? 'dashboard' : 'home')} />
  );
  if (screen === 'rsvp') return <RSVPView />;
  if (screen === 'join') return <JoinView />;
  if (screen === 'home') return (
    <>
      <HomeScreen onStart={() => setScreen('setup')} onRules={() => setScreen('rules')}
        user={user} onSignIn={() => setShowSignIn(true)} onMyEvents={() => setScreen('mine')} />
      {signInModal}
    </>
  );
  if (screen === 'setup') return <SetupScreen onComplete={handleSetupComplete} onBack={() => setScreen('home')} />;
  if (screen === 'dashboard' && cookoutData) return (
    <>
      {skipNav}
      <Dashboard
        key={cookoutData.cloud?.code || 'local'}
        event={cookoutData.event}
        initialHosts={cookoutData.hosts || []}
        initialGuests={cookoutData.guests || []}
        initialItems={cookoutData.items || []}
        guide={cookoutData.guide || {}}
        onGuideChange={(patch) => handleDataChange(prev => ({ guide: { ...(prev.guide || {}), ...patch } }))}
        cloud={cookoutData.cloud}
        rsvps={rsvps}
        syncState={syncState}
        onDataChange={handleDataChange}
        onReset={handleReset}
        user={user}
        onSaveWithEmail={() => setShowSignIn(true)}
        onMyEvents={() => setScreen('mine')}
      />
      {signInModal}
    </>
  );
  return null;
}
