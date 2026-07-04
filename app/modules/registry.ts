import { ModuleDefinition, ModulesState } from "./types";

export const MODULE_REGISTRY: ModuleDefinition[] = [
  {
    id: "horario",
    name: "Horario",
    description: "Calendario de turnos, planificación por lotes y exportación a imagen",
    icon: "CalendarDays",
    route: "/horario",
    category: "core",
    defaultEnabled: true,
  },
  {
    id: "gastos",
    name: "Gastos",
    description: "Control y seguimiento de gastos personales con categorías personalizables",
    icon: "Receipt",
    route: "/gastos",
    category: "finance",
    defaultEnabled: false,
  },
  {
    id: "calculadora",
    name: "Calculadora de Producto",
    description: "Precios por unidad, caja, pallet y camión con conversiones automáticas",
    icon: "Calculator",
    route: "/calculadora",
    category: "inventory",
    defaultEnabled: false,
  },
];

export function getModuleById(id: string): ModuleDefinition | undefined {
  return MODULE_REGISTRY.find((m) => m.id === id);
}

/** Genera el estado inicial de módulos para un usuario nuevo */
export function getDefaultModulesState(): ModulesState {
  const state: ModulesState = {};
  MODULE_REGISTRY.forEach((mod, index) => {
    state[mod.id] = { enabled: mod.defaultEnabled, order: index + 1 };
  });
  return state;
}
