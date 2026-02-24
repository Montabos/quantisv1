"""
MappingResult class for accessing mapping results.
"""

from typing import Dict, Any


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
        return compute_all_multi_period(data)
    
    def save_json(self, output_path: str):
        """Save result to JSON file."""
        import json
        with open(output_path, 'w', encoding='utf-8') as f:
            json.dump(self.database, f, indent=2, ensure_ascii=False)
