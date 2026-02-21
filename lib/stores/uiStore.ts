import { create } from "zustand";
import { persist } from "zustand/middleware";

export type ModuleKey =
  | "command-center"
  | "finances"
  | "tasks"
  | "goals"
  | "calendar"
  | "crm"
  | "inbox"
  | "cold-email"
  | "notes"
  | "health"
  | "intel"
  | "ai-assistant"
  | "search"
  | "automations"
  | "files"
  | "settings";

interface ModalState {
  quickAdd: boolean;
  commandPalette: boolean;
  addTask: boolean;
  addExpense: boolean;
  addContact: boolean;
  addNote: boolean;
}

interface TimerState {
  isRunning: boolean;
  startedAt: number | null;
  taskId: string | null;
  taskName: string | null;
  elapsed: number; // seconds
}

interface UIState {
  sidebarCollapsed: boolean;
  activeModule: ModuleKey;
  language: "en" | "ar";
  modals: ModalState;
  timer: TimerState;

  // Actions
  toggleSidebar: () => void;
  setSidebarCollapsed: (collapsed: boolean) => void;
  setActiveModule: (module: ModuleKey) => void;
  setLanguage: (lang: "en" | "ar") => void;
  openModal: (modal: keyof ModalState) => void;
  closeModal: (modal: keyof ModalState) => void;
  closeAllModals: () => void;
  startTimer: (taskId: string, taskName: string) => void;
  stopTimer: () => void;
  tickTimer: () => void;
}

const DEFAULT_MODALS: ModalState = {
  quickAdd: false,
  commandPalette: false,
  addTask: false,
  addExpense: false,
  addContact: false,
  addNote: false,
};

const DEFAULT_TIMER: TimerState = {
  isRunning: false,
  startedAt: null,
  taskId: null,
  taskName: null,
  elapsed: 0,
};

export const useUIStore = create<UIState>()(
  persist(
    (set, get) => ({
      sidebarCollapsed: false,
      activeModule: "command-center",
      language: "en",
      modals: DEFAULT_MODALS,
      timer: DEFAULT_TIMER,

      toggleSidebar: () =>
        set((s) => ({ sidebarCollapsed: !s.sidebarCollapsed })),

      setSidebarCollapsed: (collapsed) => set({ sidebarCollapsed: collapsed }),

      setActiveModule: (module) => set({ activeModule: module }),
      setLanguage: (lang) => set({ language: lang }),

      openModal: (modal) =>
        set((s) => ({ modals: { ...s.modals, [modal]: true } })),

      closeModal: (modal) =>
        set((s) => ({ modals: { ...s.modals, [modal]: false } })),

      closeAllModals: () => set({ modals: DEFAULT_MODALS }),

      startTimer: (taskId, taskName) =>
        set({
          timer: {
            isRunning: true,
            startedAt: Date.now(),
            taskId,
            taskName,
            elapsed: 0,
          },
        }),

      stopTimer: () => {
        const { timer } = get();
        set({
          timer: {
            ...DEFAULT_TIMER,
            elapsed: timer.elapsed,
          },
        });
      },

      tickTimer: () => {
        const { timer } = get();
        if (!timer.isRunning || !timer.startedAt) return;
        set({
          timer: {
            ...timer,
            elapsed: Math.floor((Date.now() - timer.startedAt) / 1000),
          },
        });
      },
    }),
    {
      name: "apex-ui",
      partialize: (state) => ({
        sidebarCollapsed: state.sidebarCollapsed,
        activeModule: state.activeModule,
      }),
    },
  ),
);
