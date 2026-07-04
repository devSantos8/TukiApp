export interface ModuleDefinition {
  id: string;
  name: string;
  description: string;
  icon: string;
  route: string;
  category: "core" | "finance" | "inventory";
  defaultEnabled: boolean;
}

export interface ModuleConfig {
  enabled: boolean;
  order: number;
}

export type ModulesState = Record<string, ModuleConfig>;
