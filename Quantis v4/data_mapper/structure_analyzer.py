"""
Combined structure analysis and variable matching.

Uses a single LLM call to understand file structure AND match to standardized variables.
Supports multiple files in one call: one prompt with all file structures, one response.
"""

import json
import logging
from typing import Dict, Any, Optional, List
from pathlib import Path
from data_mapper.utils.config_loader import get_config_loader
from data_mapper.utils.llm_client import get_llm_client
from data_mapper.utils.cache import get_cache

logger = logging.getLogger(__name__)


class StructureAnalyzer:
    """Analyzes file structure and matches to variables using combined LLM call."""
    
    def __init__(self, config_path: Optional[str] = None):
        """
        Initialize analyzer.
        
        Args:
            config_path: Path to variables.json config file
        """
        self.config_loader = get_config_loader(config_path)
        self.llm_client = get_llm_client()
        self.cache = get_cache()
        
        # Load config
        self.config_loader.load()
        self.variables = self.config_loader.get_variable_list_for_llm()
        self.variable_list_version = self.config_loader.load().get("schema_version", "1.0")
    
    def analyze(
        self,
        structure_metadata: Dict[str, Any],
        use_cache: bool = True
    ) -> Dict[str, Any]:
        """
        Analyze file structure and match to variables.
        
        Args:
            structure_metadata: Structure metadata from pandas extractor
            use_cache: Whether to use cache
            
        Returns:
            Analysis result with extraction instructions:
            {
                "document_type": str,
                "periods_detected": List[str],
                "matches": [
                    {
                        "variable": str,
                        "confidence": float,
                        "extraction": {
                            "method": str,
                            "sheet": str,
                            "row": int,
                            "column": int,
                            "period": str,
                            "transformation": Optional[str]
                        },
                        "source_label": str,
                        "reasoning": str
                    }
                ],
                "unmapped_variables": [...],
                "low_confidence_mappings": [...]
            }
        """
        # Check cache first
        if use_cache:
            cached_result = self.cache.get(structure_metadata, self.variable_list_version)
            if cached_result:
                logger.info("Using cached analysis result")
                return cached_result
        
        # Build LLM prompt
        prompt = self._build_prompt(structure_metadata)
        system_message = self._build_system_message()
        
        # Call LLM (max_tokens=0 = no limit; full JSON is returned)
        logger.info("Calling LLM for combined structure analysis and variable matching")
        response = self.llm_client.call_llm(
            prompt=prompt,
            system_message=system_message,
            temperature=0.3,
            max_tokens=0,
            response_format={"type": "json_object"}
        )
        
        # Parse response
        if isinstance(response, dict) and "content" in response:
            # Response was parsed as content, try to extract JSON
            analysis_result = self._parse_response(response["content"])
        else:
            analysis_result = response
        
        # Validate and normalize result
        analysis_result = self._validate_result(analysis_result, multi_file=False)
        
        # Cache result
        if use_cache:
            self.cache.set(structure_metadata, analysis_result, self.variable_list_version)
        
        return analysis_result
    
    def analyze_multiple(
        self,
        structures_list: List[Dict[str, Any]],
        file_paths: List[str],
        use_cache: bool = True
    ) -> Dict[str, Any]:
        """
        Analyze multiple file structures in a single LLM call.
        
        Args:
            structures_list: List of structure metadata (one per file)
            file_paths: List of file paths (same order as structures_list)
            use_cache: Whether to use cache
            
        Returns:
            Single analysis result with matches; each match extraction includes "source_file" (filename).
        """
        if not structures_list or not file_paths or len(structures_list) != len(file_paths):
            raise ValueError("structures_list and file_paths must be non-empty and same length")
        
        # Combined cache key for multi-file
        combined_metadata = {
            "multi": True,
            "files": [
                {"filename": Path(p).name, "structure": s}
                for p, s in zip(file_paths, structures_list)
            ]
        }
        
        if use_cache:
            cached_result = self.cache.get(combined_metadata, self.variable_list_version)
            if cached_result:
                logger.info("Using cached analysis result (multi-file)")
                return cached_result
        
        prompt = self._build_prompt_multiple(structures_list, file_paths)
        system_message = self._build_system_message()
        
        logger.info("Calling LLM once for all %d file(s) (combined analysis)", len(file_paths))
        response = self.llm_client.call_llm(
            prompt=prompt,
            system_message=system_message,
            temperature=0.3,
            max_tokens=0,
            response_format={"type": "json_object"}
        )
        
        if isinstance(response, dict) and "content" in response:
            analysis_result = self._parse_response(response["content"])
        else:
            analysis_result = response
        
        analysis_result = self._validate_result(analysis_result, multi_file=True)
        
        # Ensure each match has source_file (LLM should set it; fallback: first file)
        file_names = [Path(p).name for p in file_paths]
        for match in analysis_result.get("matches", []):
            ext = match.get("extraction", {})
            if not ext.get("source_file") and file_names:
                ext["source_file"] = file_names[0]
        
        if use_cache:
            self.cache.set(combined_metadata, analysis_result, self.variable_list_version)
        
        return analysis_result
    
    def _build_system_message(self) -> str:
        """Build system message for LLM."""
        return """You are a financial document expert specializing in French accounting standards (CERFA 2033).

Your task is to:
1. Analyze the structure of financial documents (Balance Sheets, Income Statements)
2. Match discovered data points to a standardized variable list
3. Provide extraction instructions for each match

You understand:
- French accounting terminology (Actif, Passif, Compte de Résultat)
- CERFA 2033 structure (simplified tax regime)
- Common variations in financial statement formats
- Multiple periods/years in columns

Provide accurate matches with confidence scores (0.0 to 1.0).
Flag matches with confidence < 0.7 as low-confidence.
Provide clear extraction instructions (cell coordinates, methods, transformations)."""
    
    def _build_prompt(self, structure_metadata: Dict[str, Any]) -> str:
        """Build prompt for LLM."""
        # Format structure metadata
        structure_str = json.dumps(structure_metadata, indent=2, ensure_ascii=False)
        
        # Format variable list (grouped by category for efficiency)
        variables_by_category = {}
        for var in self.variables:
            category = var.get("category", "unknown")
            if category not in variables_by_category:
                variables_by_category[category] = []
            variables_by_category[category].append({
                "name": var["name"],
                "description": var["description"],
                "synonyms": var["synonyms"][:10]  # Limit synonyms to avoid token bloat
            })
        
        variables_str = json.dumps(variables_by_category, indent=2, ensure_ascii=False)
        
        prompt = f"""Analyze this financial file structure and match discovered data to our standardized variable list.

FILE STRUCTURE:
{structure_str}

STANDARDIZED VARIABLES (by category):
{variables_str}

TASK:
1. Identify the document type (Balance Sheet, Income Statement, or Combined)
2. Detect multiple periods/years if present in columns (e.g., "Exercice N", "Exercice N-1", "2024", "2023")
3. Match each discovered data point to a standardized variable from the list
4. Provide extraction instructions for each match

EXTRACTION INSTRUCTIONS FORMAT:
For each match, provide:
- "method": "cell" | "sum" | "average" | "lookup"
- "sheet": sheet name
- "row": row index (0-based)
- "column": column index (0-based) or column name
- "period": period identifier if multiple periods detected (e.g., "2024", "2023")
- "transformation": null | "sum" | "average" (for method="sum" or "average")

CONFIDENCE SCORES:
- 0.9-1.0: Exact match (same terminology)
- 0.7-0.9: High confidence (clear semantic match)
- 0.5-0.7: Medium confidence (possible match, flag as low_confidence)
- < 0.5: Low confidence (uncertain, don't match)

OUTPUT FORMAT (JSON):
{{
    "document_type": "Balance Sheet" | "Income Statement" | "Combined",
    "periods_detected": ["2024", "2023"] or [],
    "matches": [
        {{
            "variable": "variable_name",
            "confidence": 0.95,
            "extraction": {{
                "method": "cell",
                "sheet": "ACTIF",
                "row": 12,
                "column": 3,
                "period": "2024",
                "transformation": null
            }},
            "source_label": "Disponibilités",
            "reasoning": "Exact match: 'Disponibilités' maps to cash/cash equivalents"
        }}
    ],
    "unmapped_variables": [
        {{
            "variable": "variable_name",
            "reason": "not_found_in_file",
            "category": "category_name"
        }}
    ],
    "low_confidence_mappings": [
        {{
            "variable": "variable_name",
            "confidence": 0.65,
            "reason": "Terminology differs from standard"
        }}
    ]
}}

Analyze the file and provide the JSON response."""
        
        return prompt

    def analyze_sheet(
        self,
        structure_one_sheet: Dict[str, Any],
        file_basename: str,
        sheet_name: str,
        use_cache: bool = True,
    ) -> Dict[str, Any]:
        """
        Analyze a single sheet and match to variables (one LLM call per sheet).
        Used for parallel analysis: one call per (file, sheet) with smaller payload.

        Args:
            structure_one_sheet: Structure with a single sheet, e.g. {"file_info": {...}, "sheets": [one_sheet]}
            file_basename: Filename for source_file in extraction
            sheet_name: Sheet name (must match the single sheet in structure_one_sheet)
            use_cache: Whether to use cache

        Returns:
            Same format as analyze(); matches refer only to this sheet.
        """
        cache_key = {
            "single_sheet": True,
            "file": file_basename,
            "sheet": sheet_name,
            "structure": structure_one_sheet,
        }
        if use_cache:
            cached = self.cache.get(cache_key, self.variable_list_version)
            if cached:
                logger.info("Using cached analysis for sheet %s in %s", sheet_name, file_basename)
                return cached

        prompt = self._build_prompt_single_sheet(structure_one_sheet, file_basename, sheet_name)
        system_message = self._build_system_message()

        logger.info("Calling LLM for sheet '%s' in %s", sheet_name, file_basename)
        response = self.llm_client.call_llm(
            prompt=prompt,
            system_message=system_message,
            temperature=0.3,
            max_tokens=0,
            response_format={"type": "json_object"},
        )

        if isinstance(response, dict) and "content" in response:
            analysis_result = self._parse_response(response["content"])
        else:
            analysis_result = response

        analysis_result = self._validate_result(analysis_result, multi_file=True)
        for match in analysis_result.get("matches", []):
            match.setdefault("extraction", {})["sheet"] = sheet_name
            match.setdefault("extraction", {})["source_file"] = file_basename

        if use_cache:
            self.cache.set(cache_key, analysis_result, self.variable_list_version)
        return analysis_result

    def _build_prompt_single_sheet(
        self,
        structure_one_sheet: Dict[str, Any],
        file_basename: str,
        sheet_name: str,
    ) -> str:
        """Build prompt for a single sheet (one onglet) of one file."""
        structure_str = json.dumps(structure_one_sheet, indent=2, ensure_ascii=False)
        variables_by_category = {}
        for var in self.variables:
            category = var.get("category", "unknown")
            if category not in variables_by_category:
                variables_by_category[category] = []
            variables_by_category[category].append({
                "name": var["name"],
                "description": var["description"],
                "synonyms": var["synonyms"][:10],
            })
        variables_str = json.dumps(variables_by_category, indent=2, ensure_ascii=False)

        return f"""Analyze this SINGLE SHEET from a financial file and match discovered data to our standardized variable list.

FILE: {file_basename}
SHEET NAME: {sheet_name}

This is one sheet (onglet) only. Match only data points that appear in this sheet.

SHEET STRUCTURE:
{structure_str}

STANDARDIZED VARIABLES (by category):
{variables_str}

TASK:
1. Identify the document type for this sheet (Balance Sheet, Income Statement, or Combined)
2. Detect multiple periods/years if present in columns (e.g. "2024", "2023")
3. Match each discovered data point in THIS SHEET to a standardized variable
4. For extraction, use sheet name exactly: "{sheet_name}"

EXTRACTION INSTRUCTIONS FORMAT:
- "method": "cell" | "sum" | "average" | "lookup"
- "sheet": "{sheet_name}" (this sheet only)
- "row": row index (0-based)
- "column": column index (0-based) or column name
- "period": period identifier if multiple periods (e.g. "2024", "2023")
- "transformation": null | "sum" | "average"

CONFIDENCE: 0.9-1.0 exact, 0.7-0.9 high, 0.5-0.7 low_confidence, < 0.5 don't match.

OUTPUT FORMAT (JSON):
{{
    "document_type": "Balance Sheet" | "Income Statement" | "Combined",
    "periods_detected": ["2024", "2023"] or [],
    "matches": [
        {{ "variable": "...", "confidence": 0.95, "extraction": {{ "method": "cell", "sheet": "{sheet_name}", "row": 0, "column": 0, "period": "2024", "transformation": null }}, "source_label": "...", "reasoning": "..." }}
    ],
    "unmapped_variables": [{{ "variable": "...", "reason": "...", "category": "..." }}],
    "low_confidence_mappings": [{{ "variable": "...", "confidence": 0.65, "reason": "..." }}]
}}

Analyze this sheet and provide the JSON response."""

    def _build_prompt_multiple(
        self,
        structures_list: List[Dict[str, Any]],
        file_paths: List[str]
    ) -> str:
        """Build prompt for multiple files (one LLM call)."""
        variables_by_category = {}
        for var in self.variables:
            category = var.get("category", "unknown")
            if category not in variables_by_category:
                variables_by_category[category] = []
            variables_by_category[category].append({
                "name": var["name"],
                "description": var["description"],
                "synonyms": var["synonyms"][:10]
            })
        variables_str = json.dumps(variables_by_category, indent=2, ensure_ascii=False)
        
        files_section = []
        for path, structure in zip(file_paths, structures_list):
            name = Path(path).name
            structure_str = json.dumps(structure, indent=2, ensure_ascii=False)
            files_section.append(f"FILE: {name}\nSTRUCTURE:\n{structure_str}")
        
        files_block = "\n\n---\n\n".join(files_section)
        
        return f"""You have MULTIPLE financial files below. Analyze ALL of them together and match discovered data to our standardized variable list.

IMPORTANT: For each match, you MUST set "source_file" in extraction to the exact filename (e.g. 2033_Bilan_Structure.xlsx) of the file that contains that cell.

{files_block}

STANDARDIZED VARIABLES (by category):
{variables_str}

TASK:
1. Identify document type(s) across files (Balance Sheet, Income Statement, or Combined)
2. Detect multiple periods/years if present
3. Match each discovered data point to a standardized variable
4. For each match, set extraction.source_file to the exact filename of the file containing that cell

EXTRACTION INSTRUCTIONS FORMAT:
For each match, provide:
- "method": "cell" | "sum" | "average" | "lookup"
- "sheet": sheet name
- "row": row index (0-based)
- "column": column index (0-based) or column name
- "period": period identifier if multiple periods (e.g. "2024", "2023")
- "transformation": null | "sum" | "average"
- "source_file": EXACT filename (e.g. 2033_Bilan_Structure.xlsx) - REQUIRED for multi-file

CONFIDENCE SCORES:
- 0.9-1.0: Exact match | 0.7-0.9: High | 0.5-0.7: Medium (low_confidence) | < 0.5: Don't match

OUTPUT FORMAT (JSON):
{{
    "document_type": "Balance Sheet" | "Income Statement" | "Combined",
    "periods_detected": ["2024", "2023"] or [],
    "matches": [
        {{
            "variable": "variable_name",
            "confidence": 0.95,
            "extraction": {{
                "method": "cell",
                "sheet": "ACTIF",
                "row": 12,
                "column": 3,
                "period": null,
                "transformation": null,
                "source_file": "2033_Bilan_Structure.xlsx"
            }},
            "source_label": "Disponibilités",
            "reasoning": "Exact match in file X"
        }}
    ],
    "unmapped_variables": [{{ "variable": "...", "reason": "...", "category": "..." }}],
    "low_confidence_mappings": [{{ "variable": "...", "confidence": 0.65, "reason": "..." }}]
}}

Analyze all files and provide the JSON response."""
    
    def _parse_response(self, content: str) -> Dict[str, Any]:
        """Parse LLM response, handling various formats."""
        # Try to extract JSON from response
        content = content.strip()
        
        # Remove markdown code blocks if present
        if content.startswith("```json"):
            content = content[7:]
        if content.startswith("```"):
            content = content[3:]
        if content.endswith("```"):
            content = content[:-3]
        content = content.strip()
        
        try:
            return json.loads(content)
        except json.JSONDecodeError as e:
            logger.error(f"Failed to parse LLM response as JSON: {e}")
            logger.debug(f"Response content: {content[:500]}")
            # Try to find JSON object in response
            start_idx = content.find("{")
            end_idx = content.rfind("}")
            if start_idx != -1 and end_idx != -1:
                try:
                    return json.loads(content[start_idx:end_idx + 1])
                except json.JSONDecodeError:
                    pass
            
            # Return error structure
            return {
                "document_type": "Unknown",
                "periods_detected": [],
                "matches": [],
                "unmapped_variables": [],
                "low_confidence_mappings": [],
                "error": "Failed to parse LLM response"
            }
    
    def _validate_result(self, result: Dict[str, Any], multi_file: bool = False) -> Dict[str, Any]:
        """Validate and normalize analysis result."""
        # Ensure required fields exist
        normalized = {
            "document_type": result.get("document_type", "Unknown"),
            "periods_detected": result.get("periods_detected", []),
            "matches": result.get("matches", []),
            "unmapped_variables": result.get("unmapped_variables", []),
            "low_confidence_mappings": result.get("low_confidence_mappings", [])
        }
        
        # Validate matches structure
        validated_matches = []
        for match in normalized["matches"]:
            if not isinstance(match, dict):
                continue
            
            # Ensure required fields
            validated_match = {
                "variable": match.get("variable", ""),
                "confidence": float(match.get("confidence", 0.0)),
                "extraction": match.get("extraction", {}),
                "source_label": match.get("source_label", ""),
                "reasoning": match.get("reasoning", "")
            }
            
            # Validate extraction instructions
            extraction = validated_match["extraction"]
            if not isinstance(extraction, dict):
                extraction = {}
            
            # Ensure extraction has required fields
            extraction.setdefault("method", "cell")
            extraction.setdefault("sheet", "")
            extraction.setdefault("row", 0)
            extraction.setdefault("column", 0)
            extraction.setdefault("period", None)
            extraction.setdefault("transformation", None)
            if multi_file:
                extraction.setdefault("source_file", "")
            
            validated_match["extraction"] = extraction
            
            # Flag low confidence
            if validated_match["confidence"] < 0.7:
                if validated_match["variable"] not in [m.get("variable") for m in normalized["low_confidence_mappings"]]:
                    normalized["low_confidence_mappings"].append({
                        "variable": validated_match["variable"],
                        "confidence": validated_match["confidence"],
                        "reason": validated_match.get("reasoning", "Low confidence match")
                    })
            
            validated_matches.append(validated_match)
        
        normalized["matches"] = validated_matches
        
        return normalized
