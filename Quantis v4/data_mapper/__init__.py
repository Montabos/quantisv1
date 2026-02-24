"""
Financial Data Mapping Tool

A tool that processes Excel/CSV files, uses AI to understand structure,
maps to standardized variables, and outputs JSON databases.
"""

__version__ = "1.0.0"

from data_mapper.mapper import DataMapper
from data_mapper.result import MappingResult

__all__ = ["DataMapper", "MappingResult"]
