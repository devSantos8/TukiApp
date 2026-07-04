"use client";

import {
  createContext,
  useContext,
  useState,
  useEffect,
  useMemo,
  useCallback,
  useRef,
  type ReactNode,
} from "react";
import { doc, setDoc, onSnapshot, type Unsubscribe } from "firebase/firestore";
import { db } from "@/lib/firebase";
import { onAuthStateChange } from "@/lib/auth";
import { MODULE_REGISTRY, getDefaultModulesState } from "@/app/modules/registry";
import type { ModuleDefinition, ModulesState } from "@/app/modules/types";

interface ModulesContextType {
  modulesState: ModulesState;
  enabledModules: ModuleDefinition[];
  isModuleEnabled: (moduleId: string) => boolean;
  toggleModule: (moduleId: string, enabled: boolean) => Promise<void>;
  reorderModules: (moduleIds: string[]) => Promise<void>;
  isLoading: boolean;
}

const ModulesContext = createContext<ModulesContextType | undefined>(undefined);

export function ModulesProvider({ children }: { children: ReactNode }) {
  const [modulesState, setModulesState] = useState<ModulesState>({});
  const [isLoading, setIsLoading] = useState(true);
  const currentUid = useRef<string | null>(null);

  useEffect(() => {
    let snapshotUnsub: Unsubscribe | null = null;

    const authUnsub = onAuthStateChange((user) => {
      // Clean up previous snapshot listener
      if (snapshotUnsub) {
        snapshotUnsub();
        snapshotUnsub = null;
      }

      if (!user) {
        currentUid.current = null;
        setModulesState({});
        setIsLoading(false);
        return;
      }

      currentUid.current = user.uid;
      setIsLoading(true);

      const docRef = doc(db, "users", user.uid, "config", "modules");

      snapshotUnsub = onSnapshot(docRef, async (snapshot) => {
        if (!snapshot.exists()) {
          // Document doesn't exist – seed with defaults
          const defaults = getDefaultModulesState();
          await setDoc(docRef, defaults);
          setModulesState(defaults);
        } else {
          const data = snapshot.data() as ModulesState;

          // Merge in defaults for any NEW modules added to the registry
          const merged = { ...data };
          let needsUpdate = false;

          MODULE_REGISTRY.forEach((mod, index) => {
            if (!(mod.id in merged)) {
              merged[mod.id] = { enabled: mod.defaultEnabled, order: index + 1 };
              needsUpdate = true;
            }
          });

          if (needsUpdate) {
            await setDoc(docRef, merged, { merge: true });
          }

          setModulesState(merged);
        }

        setIsLoading(false);
      });
    });

    return () => {
      authUnsub();
      if (snapshotUnsub) {
        snapshotUnsub();
      }
    };
  }, []);

  const enabledModules = useMemo(() => {
    return MODULE_REGISTRY.filter((mod) => modulesState[mod.id]?.enabled)
      .sort((a, b) => (modulesState[a.id]?.order ?? 0) - (modulesState[b.id]?.order ?? 0));
  }, [modulesState]);

  const isModuleEnabled = useCallback(
    (moduleId: string): boolean => {
      return modulesState[moduleId]?.enabled ?? false;
    },
    [modulesState],
  );

  const toggleModule = useCallback(
    async (moduleId: string, enabled: boolean): Promise<void> => {
      const uid = currentUid.current;
      if (!uid) return;

      const docRef = doc(db, "users", uid, "config", "modules");
      await setDoc(
        docRef,
        { [moduleId]: { ...modulesState[moduleId], enabled } },
        { merge: true },
      );
    },
    [modulesState],
  );

  const reorderModules = useCallback(
    async (moduleIds: string[]): Promise<void> => {
      const uid = currentUid.current;
      if (!uid) return;

      const updates: ModulesState = {};
      moduleIds.forEach((id, index) => {
        updates[id] = { ...modulesState[id], order: index + 1 };
      });

      const docRef = doc(db, "users", uid, "config", "modules");
      await setDoc(docRef, updates, { merge: true });
    },
    [modulesState],
  );

  const value = useMemo<ModulesContextType>(
    () => ({
      modulesState,
      enabledModules,
      isModuleEnabled,
      toggleModule,
      reorderModules,
      isLoading,
    }),
    [modulesState, enabledModules, isModuleEnabled, toggleModule, reorderModules, isLoading],
  );

  return (
    <ModulesContext.Provider value={value}>
      {children}
    </ModulesContext.Provider>
  );
}

export function useModules(): ModulesContextType {
  const context = useContext(ModulesContext);
  if (!context) {
    throw new Error("useModules must be used within a ModulesProvider");
  }
  return context;
}
