"""
Configuration loader for standardized variables.

Loads and parses variables.json, provides lookup functions.
"""

import json
import os
from pathlib import Path
from typing import Dict, List, Optional, Any


class ConfigLoader:
    """Loads and manages variable configuration."""
    
    def __init__(self, config_path: Optional[str] = None):
        """
        Initialize config loader.
        
        Args:
            config_path: Path to variables.json. Defaults to config/variables.json
        """
        if config_path is None:
            # Default to config/variables.json relative to project root
            project_root = Path(__file__).parent.parent.parent
            config_path = project_root / "config" / "variables.json"
        
        self.config_path = Path(config_path)
        self._config: Optional[Dict[str, Any]] = None
        self._variables_by_name: Dict[str, Dict] = {}
        self._variables_by_category: Dict[str, List[Dict]] = {}
        self._synonym_index: Dict[str, str] = {}  # synonym -> variable_name
        
    def load(self) -> Dict[str, Any]:
        """Load configuration from JSON file."""
        if self._config is None:
            if not self.config_path.exists():
                raise FileNotFoundError(f"Config file not found: {self.config_path}")
            
            with open(self.config_path, 'r', encoding='utf-8') as f:
                self._config = json.load(f)
            
            self._build_indexes()
        
        return self._config
    
    def _build_indexes(self):
        """Build lookup indexes for fast access."""
        if self._config is None:
            return
        
        variables = self._config.get("variables", [])
        
        # Index by name
        for var in variables:
            var_name = var.get("name")
            if var_name:
                self._variables_by_name[var_name] = var
        
        # Index by category
        for var in variables:
            category = var.get("category", "unknown")
            if category not in self._variables_by_category:
                self._variables_by_category[category] = []
            self._variables_by_category[category].append(var)
        
        # Index by synonym
        for var in variables:
            var_name = var.get("name")
            synonyms = var.get("synonyms", [])
            for synonym in synonyms:
                # Normalize synonym (lowercase, strip)
                normalized = synonym.lower().strip()
                if normalized not in self._synonym_index:
                    self._synonym_index[normalized] = var_name
    
    def get_variable(self, name: str) -> Optional[Dict]:
        """Get variable by name."""
        if self._config is None:
            self.load()
        return self._variables_by_name.get(name)
    
    def get_variables_by_category(self, category: str) -> List[Dict]:
        """Get all variables in a category."""
        if self._config is None:
            self.load()
        return self._variables_by_category.get(category, [])
    
    def find_by_synonym(self, synonym: str) -> Optional[str]:
        """
        Find variable name by synonym.
        
        Args:
            synonym: Synonym to search for
            
        Returns:
            Variable name if found, None otherwise
        """
        if self._config is None:
            self.load()
        
        normalized = synonym.lower().strip()
        return self._synonym_index.get(normalized)
    
    def get_all_variables(self) -> List[Dict]:
        """Get all variables."""
        if self._config is None:
            self.load()
        return self._config.get("variables", [])
    
    def get_categories(self) -> Dict[str, Dict]:
        """Get category definitions."""
        if self._config is None:
            self.load()
        return self._config.get("categories", {})
    
    def get_validation_rules(self) -> Dict[str, Any]:
        """Get validation rules."""
        if self._config is None:
            self.load()
        return self._config.get("validation_rules", {})
    
    def get_variable_list_for_llm(self) -> List[Dict]:
        """
        Get variable list formatted for LLM prompts.
        Includes name, description, synonyms, category.
        """
        variables = self.get_all_variables()
        return [
            {
                "name": var.get("name"),
                "description": var.get("description"),
                "category": var.get("category"),
                "synonyms": var.get("synonyms", []),
                "required": var.get("required", False),
                "data_type": var.get("data_type", "float")
            }
            for var in variables
        ]


# Singleton instance
_config_loader: Optional[ConfigLoader] = None


def get_config_loader(config_path: Optional[str] = None) -> ConfigLoader:
    """Get singleton config loader instance."""
    global _config_loader
    if _config_loader is None:
        _config_loader = ConfigLoader(config_path)
    return _config_loader
