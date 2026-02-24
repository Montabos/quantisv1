"""
Pandas-based file extraction.

Extracts file structure, headers, data types, and sample data.
"""

import logging
import os
from typing import Dict, Any, List, Optional
from pathlib import Path
import pandas as pd
import numpy as np

logger = logging.getLogger(__name__)

# Env: DATA_MAPPER_SAMPLE_ROWS = number of rows to send to LLM (default 150, was 20)
DEFAULT_SAMPLE_ROWS = int(os.environ.get("DATA_MAPPER_SAMPLE_ROWS", "150"))
# Max rows to read per sheet when building structure (full file up to this limit)
MAX_ROWS_READ = 2000


class PandasExtractor:
    """Extracts file structure using pandas."""
    
    def __init__(self, sample_rows: Optional[int] = None):
        """
        Initialize extractor.
        
        Args:
            sample_rows: Number of rows to include in sample data sent to LLM.
                        Default from env DATA_MAPPER_SAMPLE_ROWS or 150.
        """
        self.sample_rows = sample_rows if sample_rows is not None else DEFAULT_SAMPLE_ROWS
    
    def extract_structure(self, file_path: str, file_metadata: Optional[Dict[str, Any]] = None) -> Dict[str, Any]:
        """
        Extract structure metadata from file.
        
        Args:
            file_path: Path to file
            file_metadata: Optional file metadata from FileHandler
            
        Returns:
            Structure metadata dictionary:
            {
                "file_info": {...},
                "sheets": [
                    {
                        "name": str,
                        "dimensions": {"rows": int, "cols": int},
                        "headers": {
                            "detected": bool,
                            "row_index": int,
                            "columns": List[str]
                        },
                        "data_types": Dict[str, str],
                        "structure": "grid",
                        "sample_data": List[List[Any]]
                    }
                ]
            }
        """
        path = Path(file_path)
        
        # Get file metadata if not provided
        if file_metadata is None:
            from data_mapper.file_handler import FileHandler
            handler = FileHandler()
            file_metadata = handler.validate_file(file_path)
        
        if not file_metadata.get("valid"):
            raise ValueError(f"Invalid file: {file_metadata.get('error')}")
        
        file_type = file_metadata["file_type"]
        
        structure = {
            "file_info": {
                "filename": file_metadata["filename"],
                "file_type": file_type,
                "encoding": file_metadata.get("encoding"),
                "size": file_metadata.get("size"),
                "modified": file_metadata.get("modified").isoformat() if file_metadata.get("modified") else None
            },
            "sheets": []
        }
        
        if file_type == "excel":
            structure["file_info"]["sheets"] = file_metadata.get("sheets", [])
            structure["sheets"] = self._extract_excel_structure(path, file_metadata.get("sheets", []))
        elif file_type == "csv":
            structure["file_info"]["sheets"] = []
            structure["sheets"] = [self._extract_csv_structure(path, file_metadata.get("encoding", "utf-8"))]
        
        return structure
    
    def _extract_excel_structure(self, file_path: Path, sheet_names: List[str]) -> List[Dict[str, Any]]:
        """Extract structure from Excel file."""
        sheets_data = []
        
        for sheet_name in sheet_names:
            try:
                # Read sheet (up to MAX_ROWS_READ so dimensions and sample_data cover full table)
                df = pd.read_excel(file_path, sheet_name=sheet_name, header=None, nrows=MAX_ROWS_READ)
                
                sheet_info = self._analyze_dataframe(df, sheet_name)
                sheets_data.append(sheet_info)
            except Exception as e:
                logger.warning(f"Error reading sheet '{sheet_name}': {e}")
                sheets_data.append({
                    "name": sheet_name,
                    "error": str(e),
                    "dimensions": {"rows": 0, "cols": 0}
                })
        
        return sheets_data
    
    def _extract_csv_structure(self, file_path: Path, encoding: str) -> Dict[str, Any]:
        """Extract structure from CSV file."""
        try:
            # Try to read with different separators
            separators = [',', ';', '\t']
            df = None
            
            for sep in separators:
                try:
                    df = pd.read_csv(
                        file_path,
                        sep=sep,
                        encoding=encoding,
                        header=None,
                        nrows=MAX_ROWS_READ,
                        on_bad_lines='skip'
                    )
                    if df.shape[1] > 1:  # Found separator
                        break
                except Exception:
                    continue
            
            if df is None or df.empty:
                # Fallback: read as single column
                df = pd.read_csv(file_path, encoding=encoding, header=None, nrows=MAX_ROWS_READ)
            
            return self._analyze_dataframe(df, "Sheet1")
        except Exception as e:
            logger.error(f"Error reading CSV file: {e}")
            return {
                "name": "Sheet1",
                "error": str(e),
                "dimensions": {"rows": 0, "cols": 0}
            }
    
    def _analyze_dataframe(self, df: pd.DataFrame, sheet_name: str) -> Dict[str, Any]:
        """Analyze DataFrame structure."""
        rows, cols = df.shape
        
        # Detect headers (check first few rows)
        headers = self._detect_headers(df)
        
        # Get data types
        data_types = {}
        for col_idx in range(min(cols, 20)):  # Limit to first 20 columns
            col_data = df.iloc[:, col_idx].dropna()
            if len(col_data) > 0:
                dtype = str(col_data.dtype)
                # Simplify dtype
                if 'int' in dtype or 'float' in dtype:
                    data_types[f"Column_{col_idx}"] = "numeric"
                elif 'object' in dtype or 'string' in dtype:
                    data_types[f"Column_{col_idx}"] = "string"
                else:
                    data_types[f"Column_{col_idx}"] = dtype
        
        # Get sample data (first N rows sent to LLM)
        sample_data = []
        n_sample = min(self.sample_rows, len(df))
        sample_df = df.head(n_sample)
        for _, row in sample_df.iterrows():
            sample_data.append(row.tolist())
        
        return {
            "name": sheet_name,
            "dimensions": {"rows": int(rows), "cols": int(cols)},
            "headers": headers,
            "data_types": data_types,
            "structure": "grid",
            "sample_data": sample_data,
            "empty_cells_ratio": self._calculate_empty_ratio(df)
        }
    
    def _detect_headers(self, df: pd.DataFrame) -> Dict[str, Any]:
        """Detect header row in DataFrame."""
        # Check first 5 rows for header-like patterns
        for row_idx in range(min(5, len(df))):
            row = df.iloc[row_idx]
            
            # Check if row looks like headers:
            # - Mostly string values
            # - Few numeric values
            # - Non-empty values
            
            non_null = row.dropna()
            if len(non_null) == 0:
                continue
            
            string_count = sum(1 for v in non_null if isinstance(v, str) and len(str(v).strip()) > 0)
            numeric_count = sum(1 for v in non_null if isinstance(v, (int, float)) and not pd.isna(v))
            
            # If mostly strings and few numbers, likely a header
            if string_count > numeric_count and string_count > len(non_null) * 0.5:
                columns = [str(v) if pd.notna(v) else f"Column_{i}" for i, v in enumerate(row)]
                return {
                    "detected": True,
                    "row_index": int(row_idx),
                    "columns": columns
                }
        
        # No header detected
        columns = [f"Column_{i}" for i in range(df.shape[1])]
        return {
            "detected": False,
            "row_index": 0,
            "columns": columns
        }
    
    def _calculate_empty_ratio(self, df: pd.DataFrame) -> float:
        """Calculate ratio of empty cells."""
        total_cells = df.size
        if total_cells == 0:
            return 0.0
        
        empty_cells = df.isna().sum().sum()
        return float(empty_cells / total_cells)
    
    def get_full_dataframe(self, file_path: str, sheet_name: Optional[str] = None) -> pd.DataFrame:
        """
        Get full DataFrame from file (for extraction).
        
        Args:
            file_path: Path to file
            sheet_name: Sheet name (for Excel), None for CSV
            
        Returns:
            pandas DataFrame
        """
        path = Path(file_path)
        
        if path.suffix.lower() in ['.xlsx', '.xls']:
            if sheet_name:
                return pd.read_excel(path, sheet_name=sheet_name, header=None)
            else:
                # Return first sheet
                return pd.read_excel(path, sheet_name=0, header=None)
        else:
            # CSV
            encoding = 'utf-8'
            try:
                return pd.read_csv(path, encoding=encoding, header=None, on_bad_lines='skip')
            except UnicodeDecodeError:
                # Try other encodings
                for enc in ['utf-8-sig', 'latin-1', 'cp1252']:
                    try:
                        return pd.read_csv(path, encoding=enc, header=None, on_bad_lines='skip')
                    except UnicodeDecodeError:
                        continue
                raise
