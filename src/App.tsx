/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useState, useEffect, useMemo } from 'react';
import { 
  CheckCircle2, 
  Circle, 
  ChevronRight, 
  Info, 
  LayoutDashboard, 
  Package, 
  Store, 
  Gavel, 
  Rocket,
  ExternalLink,
  Menu,
  X,
  Target
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { checklistData } from './data';
import { ChecklistState, Phase } from './types';

export default function App() {
  const [completedTasks, setCompletedTasks] = useState<ChecklistState>(() => {
    const saved = localStorage.getItem('pintura-labranza-checklist');
    return saved ? JSON.parse(saved) : {};
  });

  const [activePhaseIndex, setActivePhaseIndex] = useState(0);
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const [selectedTaskId, setSelectedTaskId] = useState<string | null>(null);

  useEffect(() => {
    localStorage.setItem('pintura-labranza-checklist', JSON.stringify(completedTasks));
  }, [completedTasks]);

  const toggleTask = (taskId: string) => {
    setCompletedTasks(prev => ({
      ...prev,
      [taskId]: !prev[taskId]
    }));
  };

  const getPhaseProgress = (phase: Phase) => {
    const total = phase.tasks.length;
    const completed = phase.tasks.filter(t => completedTasks[t.id]).length;
    return (completed / total) * 100;
  };

  const totalProgress = useMemo(() => {
    const allTasks = checklistData.flatMap(p => p.tasks);
    const completed = allTasks.filter(t => completedTasks[t.id]).length;
    return (completed / allTasks.length) * 100;
  }, [completedTasks]);

  const activePhase = checklistData[activePhaseIndex];
  const selectedTask = activePhase.tasks.find(t => t.id === selectedTaskId);

  // Set first task as selected by default when entering a phase
  useEffect(() => {
    if (activePhase.tasks.length > 0) {
      setSelectedTaskId(activePhase.tasks[0].id);
    }
  }, [activePhaseIndex]);

  return (
    <div className="h-screen bg-slate-50 text-slate-800 flex flex-col overflow-hidden font-sans">
      {/* Mobile Header */}
      <header className="lg:hidden bg-white border-b border-slate-200 px-4 py-3 flex items-center justify-between sticky top-0 z-30 shrink-0">
        <h1 className="font-bold tracking-tight text-slate-900 uppercase">
          Ferretería <span className="text-brand">Labranza</span>
        </h1>
        <button 
          onClick={() => setIsSidebarOpen(true)}
          className="p-2 hover:bg-slate-100 rounded-lg transition-colors"
        >
          <Menu className="w-6 h-6" />
        </button>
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
                      Checklist de Implementación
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

              <div className="px-6 py-4 text-[10px] font-bold text-slate-500 uppercase tracking-widest shrink-0">
                Hoja de Ruta
              </div>

              <nav className="flex-1 overflow-y-auto py-2">
                {checklistData.map((phase, idx) => {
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
                })}
              </nav>

              <div className="p-6 bg-slate-950 shrink-0">
                <div className="flex justify-between items-center mb-2">
                  <span className="text-[10px] font-bold text-slate-500 uppercase tracking-widest">Progreso Total</span>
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
                <button
                  onClick={() => {
                    if (confirm('¿Reiniciar todo el progreso?')) setCompletedTasks({});
                  }}
                  className="mt-4 w-full py-2 text-[10px] font-bold text-slate-500 hover:text-white transition-colors border border-slate-800 rounded uppercase tracking-tighter"
                >
                  Reiniciar Progreso
                </button>
              </div>
            </motion.aside>
          )}
        </AnimatePresence>

        {/* Content Wrapper */}
        <div className="flex-1 flex flex-col min-w-0 bg-slate-50">
          <header className="bg-white border-b border-slate-200 px-6 lg:px-8 py-6 flex flex-col sm:flex-row justify-between items-center gap-4 shrink-0">
            <div className="flex flex-col text-center sm:text-left">
              <h2 className="text-2xl font-bold text-slate-900 leading-tight">
                Fase {activePhaseIndex + 1}: {activePhase.title.replace(/FASE \d+ — /, '')}
              </h2>
              <p className="text-sm text-slate-500">{activePhase.subtitle} • Gestión estratégica de apertura</p>
            </div>
            <div className="flex gap-2 w-full sm:w-auto">
              {activePhaseIndex > 0 && (
                <button 
                  onClick={() => setActivePhaseIndex(prev => prev - 1)}
                  className="flex-1 sm:flex-none px-4 py-2 border border-slate-200 rounded text-sm font-medium hover:bg-slate-50 transition-colors"
                >
                  Anterior
                </button>
              )}
              {activePhaseIndex < checklistData.length - 1 ? (
                <button 
                  onClick={() => setActivePhaseIndex(prev => prev + 1)}
                  className="flex-1 sm:flex-none px-4 py-2 bg-sidebar text-white rounded text-sm font-medium hover:bg-brand transition-colors"
                >
                  Siguiente Fase
                </button>
              ) : (
                <div className="flex-1 sm:flex-none px-4 py-2 bg-emerald-600 text-white rounded text-sm font-medium">
                  Plan Finalizado
                </div>
              )}
            </div>
          </header>

          <div className="flex-1 flex flex-col lg:flex-row overflow-hidden">
            {/* Task Area */}
            <div className="flex-1 overflow-y-auto p-6 lg:p-8 space-y-4">
              {activePhase.tasks.map((task) => {
                const isCompleted = completedTasks[task.id];
                const isSelected = selectedTaskId === task.id;
                return (
                  <div
                    key={task.id}
                    onClick={() => setSelectedTaskId(task.id)}
                    className={`flex items-start p-4 bg-white border border-slate-200 rounded-lg shadow-sm transition-all cursor-pointer group ${
                      isSelected ? 'ring-4 ring-orange-50 border-brand' : 'hover:border-orange-200'
                    }`}
                  >
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        toggleTask(task.id);
                      }}
                      className={`w-5 h-5 rounded border-2 mr-4 mt-0.5 flex items-center justify-center transition-all shrink-0 ${
                        isCompleted 
                          ? 'bg-brand border-brand text-white shadow-[0_0_8px_rgba(249,115,22,0.5)]' 
                          : 'border-slate-300'
                      }`}
                    >
                      {isCompleted && <CheckCircle2 className="w-3 h-3" />}
                    </button>
                    <div className="flex-1 min-w-0">
                      <h4 className={`font-bold transition-all ${
                        isCompleted ? 'text-slate-400 line-through' : 'text-slate-900 group-hover:text-brand'
                      }`}>
                        {task.title}
                      </h4>
                      <p className="text-xs text-slate-500 mt-1 truncate">
                        {task.description}
                      </p>
                    </div>
                    {isSelected && (
                      <ChevronRight className="w-4 h-4 text-brand ml-2 shrink-0" />
                    )}
                  </div>
                );
              })}
            </div>

            {/* Right Info Panel */}
            <aside className="w-full lg:w-96 bg-slate-100 border-l border-slate-200 p-6 lg:p-8 overflow-y-auto shrink-0 flex flex-col">
              <AnimatePresence mode="wait">
                {selectedTaskId && selectedTask ? (
                  <motion.div
                    key={selectedTask.id}
                    initial={{ opacity: 0, x: 20 }}
                    animate={{ opacity: 1, x: 0 }}
                    exit={{ opacity: 0, x: -20 }}
                    className="space-y-6"
                  >
                    <div className="bg-brand text-white p-6 rounded-xl shadow-lg relative overflow-hidden">
                      <div className="relative z-10">
                        <h3 className="text-lg font-bold mb-2">Guía Estratégica</h3>
                        <p className="text-sm opacity-90 leading-relaxed italic">
                          "{selectedTask.title}"
                        </p>
                      </div>
                      <div className="absolute -right-4 -bottom-4 text-white opacity-10">
                        <Info size={100} />
                      </div>
                    </div>

                    <div className="space-y-6">
                      <div className="border-l-2 border-brand pl-4">
                        <h5 className="text-[10px] font-bold text-slate-400 uppercase mb-2 tracking-widest">
                          Explicación Paso a Paso
                        </h5>
                        <p className="text-sm text-slate-700 leading-relaxed font-medium">
                          {selectedTask.description}
                        </p>
                      </div>

                      {selectedTask.links && selectedTask.links.length > 0 && (
                        <div className="p-4 bg-white rounded border border-slate-200 shadow-sm">
                          <div className="flex items-center text-[10px] text-slate-400 font-bold uppercase mb-3 tracking-widest">
                            <ExternalLink size={12} className="mr-1.5" /> Enlaces Útiles
                          </div>
                          <div className="space-y-2">
                            {selectedTask.links.map((link, idx) => (
                              <a
                                key={idx}
                                href={link.url}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="flex items-center gap-2 text-xs text-blue-600 hover:text-brand font-semibold transition-colors"
                              >
                                <ChevronRight size={10} className="text-slate-300" />
                                {link.label}
                              </a>
                            ))}
                          </div>
                        </div>
                      )}
                    </div>
                  </motion.div>
                ) : (
                  <div className="h-full flex flex-col items-center justify-center text-slate-400 space-y-4">
                    <div className="p-4 bg-white rounded-full shadow-sm">
                      <Target size={32} className="opacity-20" />
                    </div>
                    <p className="text-xs font-bold uppercase tracking-widest">Selecciona un hito</p>
                    <p className="text-[10px] text-center px-6">Haz clic en una tarea para ver su guía de implementación paso a paso.</p>
                  </div>
                )}
              </AnimatePresence>
            </aside>
          </div>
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
