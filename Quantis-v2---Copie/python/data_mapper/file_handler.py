"""
File handler for Excel and CSV files.

Handles file validation, metadata extraction, and error handling.
"""

import os
import logging
from pathlib import Path
from typing import List, Dict, Any, Optional
from datetime import datetime

try:
    import openpyxl
    HAS_OPENPYXL = True
except ImportError:
    HAS_OPENPYXL = False

logger = logging.getLogger(__name__)


class FileHandler:
    """Handles file input and validation."""
    
    SUPPORTED_EXCEL_EXTENSIONS = {'.xlsx', '.xls'}
    SUPPORTED_CSV_EXTENSIONS = {'.csv'}
    SUPPORTED_EXTENSIONS = SUPPORTED_EXCEL_EXTENSIONS | SUPPORTED_CSV_EXTENSIONS
    
    def __init__(self):
        """Initialize file handler."""
        if not HAS_OPENPYXL:
            logger.warning("openpyxl not installed. Excel file support may be limited.")
    
    def validate_file(self, file_path: str) -> Dict[str, Any]:
        """
        Validate file and extract metadata.
        
        Args:
            file_path: Path to file
            
        Returns:
            Dictionary with file metadata:
            {
                "path": str,
                "filename": str,
                "extension": str,
                "file_type": "excel" | "csv",
                "size": int,
                "modified": datetime,
                "exists": bool,
                "valid": bool,
                "sheets": List[str] (for Excel),
                "encoding": str (for CSV),
                "error": str (if invalid)
            }
        """
        path = Path(file_path)
        metadata = {
            "path": str(path.absolute()),
            "filename": path.name,
            "extension": path.suffix.lower(),
            "exists": path.exists(),
            "valid": False,
            "error": None
        }
        
        if not path.exists():
            metadata["error"] = f"File not found: {file_path}"
            return metadata
        
        # Check extension
        if metadata["extension"] not in self.SUPPORTED_EXTENSIONS:
            metadata["error"] = f"Unsupported file type: {metadata['extension']}. Supported: {self.SUPPORTED_EXTENSIONS}"
            return metadata
        
        # Get file stats
        try:
            stat = path.stat()
            metadata["size"] = stat.st_size
            metadata["modified"] = datetime.fromtimestamp(stat.st_mtime)
        except Exception as e:
            metadata["error"] = f"Error reading file stats: {e}"
            return metadata
        
        # Determine file type
        if metadata["extension"] in self.SUPPORTED_EXCEL_EXTENSIONS:
            metadata["file_type"] = "excel"
            metadata["sheets"] = self._get_excel_sheets(path)
            metadata["encoding"] = None
        elif metadata["extension"] in self.SUPPORTED_CSV_EXTENSIONS:
            metadata["file_type"] = "csv"
            metadata["sheets"] = []
            metadata["encoding"] = self._detect_csv_encoding(path)
        else:
            metadata["error"] = "Unknown file type"
            return metadata
        
        # Validate file is readable
        try:
            if metadata["file_type"] == "excel":
                if not HAS_OPENPYXL:
                    metadata["error"] = "openpyxl not installed. Cannot read Excel files."
                    return metadata
                # Try to open file
                wb = openpyxl.load_workbook(path, read_only=True)
                wb.close()
            elif metadata["file_type"] == "csv":
                # Try to read first line
                with open(path, 'r', encoding=metadata.get("encoding", "utf-8")) as f:
                    f.readline()
        except Exception as e:
            metadata["error"] = f"File appears corrupted or unreadable: {e}"
            return metadata
        
        metadata["valid"] = True
        return metadata
    
    def _get_excel_sheets(self, file_path: Path) -> List[str]:
        """Get list of sheet names from Excel file."""
        if not HAS_OPENPYXL:
            return []
        
        try:
            wb = openpyxl.load_workbook(file_path, read_only=True)
            sheets = wb.sheetnames
            wb.close()
            return sheets
        except Exception as e:
            logger.warning(f"Error reading Excel sheets: {e}")
            return []
    
    def _detect_csv_encoding(self, file_path: Path) -> str:
        """Detect CSV file encoding."""
        # Try common encodings
        encodings = ['utf-8', 'utf-8-sig', 'latin-1', 'cp1252', 'iso-8859-1']
        
        for encoding in encodings:
            try:
                with open(file_path, 'r', encoding=encoding) as f:
                    f.read(1024)  # Read first 1KB
                return encoding
            except UnicodeDecodeError:
                continue
        
        # Default to utf-8
        return 'utf-8'
    
    def validate_files(self, file_paths: List[str]) -> List[Dict[str, Any]]:
        """
        Validate multiple files.
        
        Args:
            file_paths: List of file paths
            
        Returns:
            List of metadata dictionaries
        """
        return [self.validate_file(fp) for fp in file_paths]
    
    def get_valid_files(self, file_paths: List[str]) -> List[str]:
        """
        Get list of valid file paths.
        
        Args:
            file_paths: List of file paths
            
        Returns:
            List of valid file paths
        """
        valid_files = []
        for fp in file_paths:
            metadata = self.validate_file(fp)
            if metadata["valid"]:
                valid_files.append(fp)
            else:
                logger.warning(f"Invalid file skipped: {fp} - {metadata.get('error')}")
        return valid_files
