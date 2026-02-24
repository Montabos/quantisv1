/**
 * Configuration loader for standardized variables.
 * Loads variables.json for the data mapper.
 */

import path from 'path';
import fs from 'fs';

export interface VariableDef {
  name: string;
  description: string;
  category: string;
  data_type?: string;
  required?: boolean;
  validation?: Record<string, unknown>;
  synonyms?: string[];
  source_location?: Record<string, string>;
  is_calculated?: boolean;
}

export interface Config {
  schema_version?: string;
  variables: VariableDef[];
  categories?: Record<string, { name: string; description?: string; parent?: string }>;
  validation_rules?: Record<string, unknown>;
}

let _config: Config | null = null;
let _variablesByCategory: Record<string, VariableDef[]> = {};

export function getConfigLoader(configPath?: string): { load: () => Config; getVariableListForLlm: () => VariableDef[]; getAllVariables: () => VariableDef[]; getValidationRules: () => Record<string, unknown> } {
  const resolvedPath = configPath ?? path.join(process.cwd(), 'config', 'data-mapper', 'variables.json');

  return {
    load() {
      if (_config) return _config;
      const content = fs.readFileSync(resolvedPath, 'utf-8');
      _config = JSON.parse(content) as Config;

      _variablesByCategory = {};
      for (const v of _config.variables) {
        const cat = v.category || 'unknown';
        if (!_variablesByCategory[cat]) _variablesByCategory[cat] = [];
        _variablesByCategory[cat].push(v);
      }
      return _config;
    },
    getVariableListForLlm() {
      const cfg = this.load();
      return cfg.variables.map((v) => ({
        name: v.name,
        description: v.description,
        category: v.category,
        synonyms: (v.synonyms ?? []).slice(0, 10),
        required: v.required ?? false,
        data_type: v.data_type ?? 'float',
      }));
    },
    getAllVariables() {
      return this.load().variables;
    },
    getValidationRules() {
      return this.load().validation_rules ?? {};
    },
  };
}
