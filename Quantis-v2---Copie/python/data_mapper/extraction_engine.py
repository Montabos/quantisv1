"""
Direct extraction engine.

Extracts data directly from files using extraction instructions (no code generation).
"""

import logging
from typing import Dict, Any, List, Optional
import pandas as pd
import numpy as np

logger = logging.getLogger(__name__)


class ExtractionEngine:
    """Extracts data using direct instructions."""
    
    def __init__(self):
        """Initialize extraction engine."""
        pass
    
    def extract(
        self,
        file_path: str,
        analysis_result: Dict[str, Any],
        structure_metadata: Dict[str, Any]
    ) -> Dict[str, Any]:
        """
        Extract data from file using extraction instructions.
        
        Args:
            file_path: Path to file
            analysis_result: Analysis result with extraction instructions
            structure_metadata: Structure metadata from pandas extractor
            
        Returns:
            Dictionary of {variable_name: value} per period
        """
        from data_mapper.pandas_extractor import PandasExtractor
        
        extractor = PandasExtractor()
        matches = analysis_result.get("matches", [])
        periods = analysis_result.get("periods_detected", [])
        
        # Load DataFrames for each sheet
        sheet_dataframes = {}
        for sheet_info in structure_metadata.get("sheets", []):
            sheet_name = sheet_info["name"]
            try:
                df = extractor.get_full_dataframe(file_path, sheet_name if len(structure_metadata["file_info"].get("sheets", [])) > 1 else None)
                sheet_dataframes[sheet_name] = df
            except Exception as e:
                logger.warning(f"Error loading sheet '{sheet_name}': {e}")
        
        # Extract data per period
        if periods:
            # Multi-period extraction
            extracted_data = {}
            for period in periods:
                extracted_data[period] = self._extract_period(
                    matches, period, sheet_dataframes, structure_metadata
                )
        else:
            # Single period extraction
            extracted_data = self._extract_period(
                matches, None, sheet_dataframes, structure_metadata
            )
        
        return extracted_data
    
    def _extract_period(
        self,
        matches: List[Dict[str, Any]],
        period: Optional[str],
        sheet_dataframes: Dict[str, pd.DataFrame],
        structure_metadata: Dict[str, Any]
    ) -> Dict[str, Any]:
        """Extract data for a specific period."""
        extracted = {}
        
        for match in matches:
            variable = match.get("variable")
            extraction = match.get("extraction", {})
            extraction_period = extraction.get("period")
            
            # Skip if period doesn't match
            if period is not None and extraction_period != period:
                continue
            
            # Skip if period is specified but extraction doesn't have period
            if period is None and extraction_period is not None:
                continue
            
            try:
                value = self._extract_value(extraction, sheet_dataframes, structure_metadata)
                extracted[variable] = value
            except Exception as e:
                logger.warning(f"Error extracting {variable}: {e}")
                extracted[variable] = None
        
        return extracted
    
    def _extract_value(
        self,
        extraction: Dict[str, Any],
        sheet_dataframes: Dict[str, pd.DataFrame],
        structure_metadata: Dict[str, Any]
    ) -> Any:
        """
        Extract value using extraction instructions.
        
        Args:
            extraction: Extraction instructions
            sheet_dataframes: Dictionary of sheet_name -> DataFrame
            structure_metadata: Structure metadata
            
        Returns:
            Extracted value
        """
        method = extraction.get("method", "cell")
        sheet_name = extraction.get("sheet", "")
        row = extraction.get("row", 0)
        column = extraction.get("column", 0)
        transformation = extraction.get("transformation")
        
        # Ensure row and column are valid (LLM may return None)
        if row is None:
            row = 0
        if column is None:
            column = 0
        try:
            row = int(row)
        except (TypeError, ValueError):
            row = 0
        try:
            column = int(column) if not isinstance(column, str) else column
        except (TypeError, ValueError):
            column = 0
        
        # Get DataFrame
        if sheet_name and sheet_name in sheet_dataframes:
            df = sheet_dataframes[sheet_name]
        elif len(sheet_dataframes) == 1:
            # Use first (and only) sheet
            df = list(sheet_dataframes.values())[0]
        else:
            raise ValueError(f"Sheet '{sheet_name}' not found")
        
        # Handle column as name or index
        if isinstance(column, str):
            # Try to find column by name
            if column in df.columns:
                col_idx = df.columns.get_loc(column)
            else:
                # Try to parse as column index
                try:
                    col_idx = int(column)
                except ValueError:
                    raise ValueError(f"Column '{column}' not found")
        else:
            col_idx = int(column)
        
        # Extract based on method
        if method == "cell":
            return self._extract_cell(df, row, col_idx)
        elif method == "sum":
            return self._extract_sum(df, row, col_idx, transformation)
        elif method == "average":
            return self._extract_average(df, row, col_idx)
        elif method == "lookup":
            return self._extract_lookup(df, extraction, structure_metadata)
        else:
            raise ValueError(f"Unknown extraction method: {method}")
    
    def _extract_cell(self, df: pd.DataFrame, row: int, col: int) -> Any:
        """Extract single cell value."""
        if row is None or col is None:
            return None
        try:
            row, col = int(row), int(col)
        except (TypeError, ValueError):
            return None
        if row < 0 or col < 0 or row >= len(df) or col >= len(df.columns):
            return None
        
        value = df.iloc[row, col]
        
        # Handle NaN
        if pd.isna(value):
            return None
        
        # Convert to float if numeric
        if isinstance(value, (int, float)):
            return float(value)
        
        # Try to convert string to float
        if isinstance(value, str):
            try:
                # Remove common formatting
                cleaned = value.replace(" ", "").replace(",", ".")
                return float(cleaned)
            except ValueError:
                return value
        
        return value
    
    def _extract_sum(self, df: pd.DataFrame, row: int, col: int, transformation: Optional[str]) -> float:
        """Extract sum of multiple cells."""
        if transformation == "sum" and "rows" in transformation:
            # Sum multiple rows (extraction should specify rows)
            # For now, just extract the cell (assume it's already a total)
            return self._extract_cell(df, row, col)
        else:
            # Single cell (already a sum/total)
            return self._extract_cell(df, row, col)
    
    def _extract_average(self, df: pd.DataFrame, row: int, col: int) -> float:
        """Extract average value."""
        # For now, treat as single cell
        return self._extract_cell(df, row, col)
    
    def _extract_lookup(self, df: pd.DataFrame, extraction: Dict[str, Any], structure_metadata: Dict[str, Any]) -> Any:
        """Extract value by label lookup."""
        # Look for label in extraction instructions
        label = extraction.get("source_label", "")
        if not label:
            return None
        
        # Search for label in DataFrame
        for idx, row_data in df.iterrows():
            for col_idx, cell_value in enumerate(row_data):
                if isinstance(cell_value, str) and label.lower() in cell_value.lower():
                    # Found label, get value from specified column or next column
                    value_col = extraction.get("column", col_idx + 1)
                    if value_col < len(row_data):
                        return self._extract_cell(df, idx, value_col)
        
        return None
