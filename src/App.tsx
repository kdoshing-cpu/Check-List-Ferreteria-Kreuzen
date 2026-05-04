import { useState, useEffect, useMemo } from 'react';
import { 
  Menu,
  X,
  CheckCircle2,
  ClipboardList,
  Database,
  ListTodo,
  LogOut,
  LogIn,
  Loader2,
  LayoutDashboard
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { checklistData } from './data';
import { ChecklistState, Phase, ProspectingEntry } from './types';
import ChecklistView from './components/ChecklistView';
import ProspectingView from './components/ProspectingView';
import DatabaseView from './components/DatabaseView';
import { auth, db, loginWithGoogle, logout, OperationType, handleFirestoreError } from './firebase';
import { onAuthStateChanged, User } from 'firebase/auth';
import { 
  doc, 
  onSnapshot, 
  setDoc, 
  serverTimestamp, 
  collection, 
  query, 
  where, 
  orderBy,
  addDoc
} from 'firebase/firestore';

type Tab = 'checklist' | 'prospecting' | 'database';

export default function App() {
  const [user, setUser] = useState<User | null>(null);
  const [authLoading, setAuthLoading] = useState(true);
  const [loginLoading, setLoginLoading] = useState(false);
  const [loginError, setLoginError] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<Tab>('checklist');
  
  const [completedTasks, setCompletedTasks] = useState<ChecklistState>({});
  const [prospections, setProspections] = useState<ProspectingEntry[]>([]);
  const [activePhaseIndex, setActivePhaseIndex] = useState(0);
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);

  // Auth Listener
  useEffect(() => {
    return onAuthStateChanged(auth, (u) => {
      setUser(u);
      setAuthLoading(false);
    });
  }, []);

  const handleLogin = async () => {
    setLoginLoading(true);
    setLoginError(null);
    try {
      await loginWithGoogle();
    } catch (error: any) {
      console.error("Login failed:", error);
      if (error.code === 'auth/popup-blocked') {
        setLoginError("La ventana emergente fue bloqueada por el navegador. Por favor, permite ventanas emergentes.");
      } else if (error.code === 'auth/popup-closed-by-user') {
        setLoginError("Inicio de sesión cancelado.");
      } else {
        setLoginError("Ocurrió un error al intentar iniciar sesión. Intenta de nuevo.");
      }
    } finally {
      setLoginLoading(false);
    }
  };

  // Sync Progress from Firestore
  useEffect(() => {
    if (!user) {
      setCompletedTasks({});
      return;
    }

    const docRef = doc(db, 'userProgress', user.uid);
    return onSnapshot(docRef, (snapshot) => {
      if (snapshot.exists()) {
        setCompletedTasks(snapshot.data().completedTasks || {});
      }
    }, (error) => {
      handleFirestoreError(error, OperationType.GET, `userProgress/${user.uid}`);
    });
  }, [user]);

  // Sync Prospections from Firestore
  useEffect(() => {
    if (!user) {
      setProspections([]);
      return;
    }

    const q = query(
      collection(db, 'prospections'),
      where('userId', '==', user.uid),
      orderBy('createdAt', 'desc')
    );

    return onSnapshot(q, (snapshot) => {
      const data = snapshot.docs.map(doc => ({
        ...doc.data(),
        id: doc.id
      })) as ProspectingEntry[];
      setProspections(data);
    }, (error) => {
      handleFirestoreError(error, OperationType.LIST, 'prospections');
    });
  }, [user]);

  const toggleTask = async (taskId: string) => {
    if (!user) return;
    const newTasks = { ...completedTasks, [taskId]: !completedTasks[taskId] };
    
    try {
      await setDoc(doc(db, 'userProgress', user.uid), {
        userId: user.uid,
        completedTasks: newTasks,
        updatedAt: serverTimestamp()
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, `userProgress/${user.uid}`);
    }
  };

  const saveProspecting = async (entry: Omit<ProspectingEntry, 'id' | 'createdAt'>) => {
    if (!user) return;
    
    try {
      await addDoc(collection(db, 'prospections'), {
        ...entry,
        userId: user.uid,
        createdAt: serverTimestamp()
      });
      setActiveTab('database');
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, 'prospections');
    }
  };

  const getPhaseProgress = (phase: Phase) => {
    const total = phase.tasks.length;
    const completed = phase.tasks.filter(t => completedTasks[t.id]).length;
    return (completed / total) * 100;
  };

  const totalProgress = useMemo(() => {
    const allTasks = checklistData.flatMap(p => p.tasks);
    const completed = allTasks.filter(t => completedTasks[t.id]).length;
    return allTasks.length > 0 ? (completed / allTasks.length) * 100 : 0;
  }, [completedTasks]);

  if (authLoading) {
    return (
      <div className="h-screen w-full flex items-center justify-center bg-slate-50">
        <Loader2 className="w-8 h-8 text-brand animate-spin" />
      </div>
    );
  }

  if (!user) {
    return (
      <div className="h-screen w-full flex flex-col items-center justify-center bg-slate-50 p-6">
        <div className="max-w-md w-full bg-white p-10 rounded-3xl shadow-2xl shadow-slate-200 text-center border border-slate-100">
          <div className="w-20 h-20 bg-brand rounded-3xl mx-auto mb-8 flex items-center justify-center shadow-lg shadow-orange-200">
            <LayoutDashboard size={40} className="text-white" />
          </div>
          <h1 className="text-3xl font-extrabold text-slate-900 mb-2 tracking-tight">
            Pintura <span className="text-brand">Labranza</span> Pro
          </h1>
          <p className="text-slate-500 mb-10 text-lg leading-relaxed">
            Ingresa para gestionar tu checklist de apertura y base de datos de talleres.
          </p>

          <AnimatePresence mode="wait">
            {loginError && (
              <motion.div 
                initial={{ opacity: 0, y: -10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -10 }}
                className="mb-6 p-4 bg-red-50 border border-red-100 text-red-600 text-sm rounded-xl font-medium"
              >
                {loginError}
              </motion.div>
            )}
          </AnimatePresence>

          <button
            onClick={handleLogin}
            disabled={loginLoading}
            className={`w-full flex items-center justify-center gap-4 py-4 rounded-2xl font-bold transition-all shadow-xl active:scale-95 px-8 ${
              loginLoading 
                ? 'bg-slate-200 text-slate-400 cursor-not-allowed shadow-none' 
                : 'bg-slate-900 text-white hover:bg-slate-800 shadow-slate-200'
            }`}
          >
            {loginLoading ? (
              <Loader2 className="w-5 h-5 animate-spin" />
            ) : (
              <LogIn size={20} />
            )}
            {loginLoading ? 'Iniciando sesión...' : 'Continuar con Google'}
          </button>
          
          <div className="mt-8 flex flex-col gap-4">
            <p className="text-[10px] text-slate-400 font-bold uppercase tracking-widest leading-loose">
              Tus datos se guardarán automáticamente en la nube.<br/>
              Seguro • Rápido • Profesional
            </p>
            
            {loginError?.includes('bloqueada') && (
              <div className="p-4 bg-orange-50 rounded-xl text-left border border-orange-100">
                <p className="text-[10px] font-bold text-orange-600 uppercase tracking-widest mb-1">💡 Tips para móvil:</p>
                <p className="text-[11px] text-orange-700 leading-relaxed">
                  Si estás en iPhone/Android y no abre nada, revisa la barra de direcciones o ajustes para habilitar "Ventanas emergentes" para este sitio.
                </p>
              </div>
            )}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="h-screen bg-slate-50 text-slate-800 flex flex-col overflow-hidden font-sans">
      {/* Mobile Header */}
      <header className="lg:hidden bg-white border-b border-slate-200 px-4 py-3 flex items-center justify-between sticky top-0 z-30 shrink-0">
        <h1 className="font-bold tracking-tight text-slate-900 uppercase text-sm">
          Ferretería <span className="text-brand">Labranza</span>
        </h1>
        <div className="flex items-center gap-2">
          <button 
            onClick={logout}
            className="p-2 text-slate-400 hover:text-red-500 transition-colors"
          >
            <LogOut size={20} />
          </button>
          <button 
            onClick={() => setIsSidebarOpen(true)}
            className="p-2 hover:bg-slate-100 rounded-lg transition-colors text-slate-600"
          >
            <Menu className="w-6 h-6" />
          </button>
        </div>
      </header>

      <div className="flex flex-1 overflow-hidden">
        {/* Sidebar */}
        <AnimatePresence>
          {(isSidebarOpen || window.innerWidth >= 1024) && (
            <motion.aside
              initial={{ x: -300 }}
              animate={{ x: 0 }}
              exit={{ x: -300 }}
              className={`fixed lg:sticky top-0 left-0 h-full w-72 bg-sidebar text-white z-50 flex flex-col border-r border-slate-800 transition-all duration-300 ${
                isSidebarOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'
              }`}
            >
              <div className="p-6 border-b border-slate-800 shrink-0">
                <div className="flex items-start justify-between">
                  <div className="flex flex-col">
                    <h1 className="text-xl font-bold tracking-tight">
                      FERRETERÍA <span className="text-brand">LABRANZA</span>
                    </h1>
                    <p className="text-[10px] text-slate-400 mt-1 uppercase tracking-widest font-bold">
                      Panel de Control
                    </p>
                  </div>
                  <button 
                    onClick={() => setIsSidebarOpen(false)}
                    className="lg:hidden p-1 hover:bg-slate-800 rounded"
                  >
                    <X className="w-5 h-5" />
                  </button>
                </div>
              </div>

              {/* View Switches */}
              <div className="px-4 py-4 space-y-1 shrink-0 border-b border-slate-800/50">
                <p className="px-2 text-[10px] font-bold text-slate-500 uppercase tracking-widest mb-2">Secciones</p>
                <button
                  onClick={() => { setActiveTab('checklist'); setIsSidebarOpen(false); }}
                  className={`w-full flex items-center gap-3 px-3 py-2 rounded-lg transition-all ${activeTab === 'checklist' ? 'bg-slate-800 text-brand' : 'text-slate-400 hover:text-white'}`}
                >
                  <ListTodo size={18} />
                  <span className="text-sm font-semibold">Checklist</span>
                </button>
                <button
                  onClick={() => { setActiveTab('prospecting'); setIsSidebarOpen(false); }}
                  className={`w-full flex items-center gap-3 px-3 py-2 rounded-lg transition-all ${activeTab === 'prospecting' ? 'bg-slate-800 text-brand' : 'text-slate-400 hover:text-white'}`}
                >
                  <ClipboardList size={18} />
                  <span className="text-sm font-semibold">Nueva Prospección</span>
                </button>
                <button
                  onClick={() => { setActiveTab('database'); setIsSidebarOpen(false); }}
                  className={`w-full flex items-center gap-3 px-3 py-2 rounded-lg transition-all ${activeTab === 'database' ? 'bg-slate-800 text-brand' : 'text-slate-400 hover:text-white'}`}
                >
                  <Database size={18} />
                  <span className="text-sm font-semibold">Base de Datos</span>
                </button>
              </div>

              <div className="px-6 py-4 text-[10px] font-bold text-slate-500 uppercase tracking-widest shrink-0">
                {activeTab === 'checklist' ? 'Fases de Apertura' : 'Información'}
              </div>

              <nav className="flex-1 overflow-y-auto py-2">
                {activeTab === 'checklist' ? (
                  checklistData.map((phase, idx) => {
                    const progress = getPhaseProgress(phase);
                    const isActive = activePhaseIndex === idx;
                    return (
                      <button
                        key={phase.id}
                        onClick={() => {
                          setActivePhaseIndex(idx);
                          setIsSidebarOpen(false);
                        }}
                        className={`w-full flex items-center px-6 py-4 transition-all border-l-4 ${
                          isActive 
                            ? 'bg-brand text-white border-brand-dark' 
                            : 'hover:bg-slate-800 border-transparent'
                        }`}
                      >
                        <span className={`w-6 h-6 rounded flex items-center justify-center text-xs mr-3 font-bold shrink-0 ${
                          isActive ? 'bg-brand-dark' : 'bg-slate-700'
                        }`}>
                          0{idx + 1}
                        </span>
                        <div className="flex flex-col text-left min-w-0">
                          <span className={`text-sm font-semibold truncate ${isActive ? 'text-white' : 'text-slate-300'}`}>
                            {phase.title.replace(/FASE \d+ — /, '')}
                          </span>
                          <span className={`text-[10px] ${isActive ? 'opacity-70' : 'text-slate-500'}`}>
                            {phase.subtitle}
                          </span>
                        </div>
                        {progress === 100 && !isActive && (
                          <CheckCircle2 className="w-3 h-3 ml-auto text-emerald-500 shrink-0" />
                        )}
                      </button>
                    );
                  })
                ) : (
                  <div className="px-6 text-xs text-slate-400 leading-relaxed italic">
                    {activeTab === 'prospecting' 
                      ? 'Rellena este formulario durante tus visitas para identificar la demanda real de los talleres.'
                      : 'Aquí puedes ver el consolidado de todos los talleres identificados y su estado actual.'}
                  </div>
                )}
              </nav>

              <div className="p-6 bg-slate-950 shrink-0">
                <div className="flex justify-between items-center mb-2">
                  <span className="text-[10px] font-bold text-slate-500 uppercase tracking-widest">Progreso Global</span>
                  <span className="text-xs font-bold text-brand">{Math.round(totalProgress)}%</span>
                </div>
                <div className="w-full bg-slate-800 h-1.5 rounded-full overflow-hidden">
                  <motion.div 
                    className="h-full bg-brand"
                    initial={{ width: 0 }}
                    animate={{ width: `${totalProgress}%` }}
                    transition={{ duration: 1 }}
                  />
                </div>
                
                <div className="mt-6 flex items-center gap-3 px-2 border-t border-slate-800 pt-6">
                  {user.photoURL && (
                    <img src={user.photoURL} className="w-8 h-8 rounded-full border border-slate-700" alt="Avatar" />
                  )}
                  <div className="flex-1 min-w-0">
                    <p className="text-xs font-bold truncate text-slate-200">{user.displayName}</p>
                    <button onClick={logout} className="text-[10px] font-bold text-slate-500 hover:text-red-400 flex items-center gap-1 uppercase tracking-tighter mt-0.5">
                      <LogOut size={10} /> Cerrar Sesión
                    </button>
                  </div>
                </div>
              </div>
            </motion.aside>
          )}
        </AnimatePresence>

        {/* Content Wrapper */}
        <div className="flex-1 flex flex-col min-w-0 bg-slate-50 overflow-hidden">
          <main className="flex-1 overflow-y-auto relative">
            {activeTab === 'checklist' && (
              <ChecklistView 
                activePhaseIndex={activePhaseIndex}
                setActivePhaseIndex={setActivePhaseIndex}
                completedTasks={completedTasks}
                toggleTask={toggleTask}
              />
            )}
            {activeTab === 'prospecting' && (
              <div className="p-6 lg:p-10">
                <ProspectingView onSave={saveProspecting} />
              </div>
            )}
            {activeTab === 'database' && (
              <div className="p-6 lg:px-10 py-10 max-w-6xl mx-auto w-full">
                <DatabaseView prospections={prospections} />
              </div>
            )}
          </main>
        </div>
      </div>

      {/* Backdrop for mobile sidebar */}
      {isSidebarOpen && (
        <div 
          className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm z-40 lg:hidden"
          onClick={() => setIsSidebarOpen(false)}
        />
      )}
    </div>
  );
}
