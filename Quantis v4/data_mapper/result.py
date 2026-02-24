"""
MappingResult class for accessing mapping results.
"""

import logging
from typing import Dict, Any

logger = logging.getLogger(__name__)


class MappingResult:
    """Result object from data mapping."""
    
    def __init__(self, database: Dict[str, Any]):
        """
        Initialize result.
        
        Args:
            database: Complete database structure
        """
        self.database = database
    
    def get_data(self) -> Dict[str, Any]:
        """Get extracted data."""
        return self.database.get("data", {})
    
    def get_report(self) -> Dict[str, Any]:
        """Get mapping report."""
        return self.database.get("mapping_report", {})
    
    def get_metadata(self) -> Dict[str, Any]:
        """Get metadata."""
        return self.database.get("metadata", {})
    
    def get_kpis(self) -> Dict[str, Any]:
        """
        Compute KPIs from mapped data.
        Single period: returns { kpi_name: value }.
        Multi-period: returns { period: { kpi_name: value } }.
        """
        from data_mapper.kpi_calculator import compute_all, compute_all_multi_period
        data = self.get_data()
        # Log de diagnostic : clés des données envoyées au calculateur KPI
        if not data:
            logger.info("KPI – aucune donnée extraite (data vide). Vérifier l'extraction / le merge des périodes.")
        else:
            keys = list(data.keys())
            if isinstance(next(iter(data.values()), None), dict):
                for period, sub in data.items():
                    logger.info("KPI – période %s: %d variables extraites. Clés: %s", period, len(sub), sorted(sub.keys())[:20])
                    if len(sub) > 20:
                        logger.info("KPI – période %s: ... et %d autres clés.", period, len(sub) - 20)
            else:
                logger.info("KPI – données single-period: %d variables. Clés: %s", len(keys), sorted(keys)[:30])
                if len(keys) > 30:
                    logger.info("KPI – ... et %d autres clés.", len(keys) - 30)
        return compute_all_multi_period(data)
    
    def save_json(self, output_path: str):
        """Save result to JSON file."""
        import json
        with open(output_path, 'w', encoding='utf-8') as f:
            json.dump(self.database, f, indent=2, ensure_ascii=False)
