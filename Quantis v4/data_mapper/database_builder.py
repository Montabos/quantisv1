"""
Database builder for standardized JSON output.

Builds the final JSON structure with metadata, data, and mapping report.
"""

import json
import logging
from datetime import datetime
from typing import Dict, Any, List, Optional
from data_mapper.utils.validators import DataValidator, ValidationError

logger = logging.getLogger(__name__)


class DatabaseBuilder:
    """Builds standardized database output."""
    
    def __init__(self, config_loader=None):
        """
        Initialize database builder.
        
        Args:
            config_loader: ConfigLoader instance (optional)
        """
        self.validator = DataValidator(config_loader)
        self.config_loader = config_loader
    
    def build(
        self,
        extracted_data: Dict[str, Any],
        analysis_result: Dict[str, Any],
        structure_metadata: Dict[str, Any],
        source_files: List[str],
        validation_errors: Optional[List[ValidationError]] = None,
        refined_matches: Optional[List[Dict[str, Any]]] = None
    ) -> Dict[str, Any]:
        """
        Build standardized database structure.
        
        Args:
            extracted_data: Extracted data (single period dict or multi-period dict)
            analysis_result: Analysis result with matches
            structure_metadata: Structure metadata
            source_files: List of source file paths
            validation_errors: List of validation errors (optional)
            refined_matches: Refined matches from refinement engine (optional)
            
        Returns:
            Standardized database structure
        """
        # Determine if multi-period: period -> { var -> value } (e.g. {"Exercice N": {...}}, {"2024": {...}})
        is_multi_period = self._is_multi_period(extracted_data)
        # Log de diagnostic : données reçues par le database builder
        if not extracted_data:
            logger.info("DatabaseBuilder: données extraites vides. Aucune variable à valider ni à passer aux KPI.")
        elif is_multi_period:
            for period, sub in extracted_data.items():
                logger.info("DatabaseBuilder: période %s – %d variables extraites.", period, len(sub))
        else:
            logger.info("DatabaseBuilder: single-period – %d variables extraites. Clés: %s", len(extracted_data), sorted(extracted_data.keys())[:25])
            if len(extracted_data) > 25:
                logger.info("DatabaseBuilder: ... et %d autres clés.", len(extracted_data) - 25)

        # Validate data
        if validation_errors is None:
            if is_multi_period:
                # Validate each period
                all_errors = []
                for period, period_data in extracted_data.items():
                    errors = self.validator.validate_data(period_data)
                    all_errors.extend(errors)
                validation_errors = all_errors
            else:
                validation_errors = self.validator.validate_data(extracted_data)
        
        # Build mapping report
        mapping_report = self._build_mapping_report(
            analysis_result,
            extracted_data,
            validation_errors,
            refined_matches
        )
        
        # Calculate overall confidence
        overall_confidence = self._calculate_overall_confidence(analysis_result, mapping_report)
        
        # Build metadata
        metadata = {
            "source_files": source_files,
            "mapping_date": datetime.now().isoformat(),
            "mapping_version": "1.0",
            "overall_confidence_score": overall_confidence,
            "document_type": analysis_result.get("document_type", "Unknown")
        }
        
        if is_multi_period:
            metadata["periods_detected"] = analysis_result.get("periods_detected", [])
        else:
            metadata["period"] = analysis_result.get("periods_detected", [None])[0] if analysis_result.get("periods_detected") else None
        
        # Build final structure
        database = {
            "metadata": metadata,
            "data": extracted_data,
            "mapping_report": mapping_report
        }
        
        return database
    
    def _build_mapping_report(
        self,
        analysis_result: Dict[str, Any],
        extracted_data: Dict[str, Any],
        validation_errors: List[ValidationError],
        refined_matches: Optional[List[Dict[str, Any]]]
    ) -> Dict[str, Any]:
        """Build mapping report."""
        matches = analysis_result.get("matches", [])
        unmapped_variables = analysis_result.get("unmapped_variables", [])
        low_confidence_mappings = analysis_result.get("low_confidence_mappings", [])
        
        # Flatten extracted_data for value lookup (single period or first period if multi)
        flat_extracted = (
            extracted_data
            if not self._is_multi_period(extracted_data)
            else (list(extracted_data.values())[0] if extracted_data else {})
        )
        
        # Build mapped variables list from ALL LLM matches; deduplicate by variable
        # (same variable can appear in multiple sheets – keep one per variable, highest confidence)
        mapped_by_var: Dict[str, Dict[str, Any]] = {}
        for match in matches:
            variable = match.get("variable")
            if not variable:
                continue
            value = flat_extracted.get(variable) if isinstance(flat_extracted, dict) else None
            status = "mapped" if (flat_extracted and variable in flat_extracted) else "mapped_no_value"
            entry = {
                "variable": variable,
                "source_location": match.get("extraction", {}),
                "confidence": match.get("confidence", 0.0),
                "status": status,
                "source_label": match.get("source_label", ""),
                "value": value,
            }
            if variable not in mapped_by_var or entry["confidence"] > mapped_by_var[variable]["confidence"]:
                mapped_by_var[variable] = entry
        mapped_variables = list(mapped_by_var.values())
        
        # Handle refined matches
        if refined_matches:
            for refined in refined_matches:
                variable = refined.get("variable")
                # Update existing mapping or add new
                for mapped in mapped_variables:
                    if mapped["variable"] == variable:
                        mapped["confidence"] = refined.get("confidence", mapped["confidence"])
                        mapped["source_location"] = refined.get("extraction", mapped["source_location"])
                        mapped["status"] = "refined"
                        break
        
        # Build unmapped variables list (from LLM response)
        unmapped_list = []
        unmapped_from_llm = {}
        for unmapped in unmapped_variables:
            v = unmapped.get("variable", "")
            unmapped_from_llm[v] = unmapped
            unmapped_list.append({
                "variable": v,
                "reason": unmapped.get("reason", "not_found_in_file"),
                "status": "missing",
                "category": unmapped.get("category", "")
            })
        
        # Ensure every config variable is either mapped or in unmapped (fix truncated LLM response)
        mapped_names = {m["variable"] for m in mapped_variables}
        if self.config_loader:
            for var_def in self.config_loader.get_all_variables():
                name = var_def.get("name", "")
                if not name or name in mapped_names:
                    continue
                if name in unmapped_from_llm:
                    continue
                unmapped_list.append({
                    "variable": name,
                    "reason": "not_in_llm_response",
                    "status": "missing",
                    "category": var_def.get("category", "")
                })
        
        # Build low-confidence list
        low_conf_list = []
        for low_conf in low_confidence_mappings:
            low_conf_list.append({
                "variable": low_conf.get("variable", ""),
                "confidence": low_conf.get("confidence", 0.0),
                "status": "low_confidence",
                "reason": low_conf.get("reason", "Terminology differs from standard")
            })
        
        # Build validation errors list
        validation_errors_list = []
        for error in validation_errors:
            validation_errors_list.append(error.to_dict())
        
        # Calculate summary
        total_variables = len(self.config_loader.get_all_variables()) if self.config_loader else 95
        mapped_count = len(mapped_variables)
        unmapped_count = len(unmapped_list)
        low_conf_count = len(low_conf_list)
        validation_error_count = len(validation_errors_list)
        
        summary = {
            "total_variables": total_variables,
            "mapped": mapped_count,
            "unmapped": unmapped_count,
            "low_confidence": low_conf_count,
            "validation_errors": validation_error_count
        }
        
        return {
            "mapped_variables": mapped_variables,
            "unmapped_variables": unmapped_list,
            "low_confidence_mappings": low_conf_list,
            "validation_errors": validation_errors_list,
            "summary": summary
        }
    
    def _calculate_overall_confidence(
        self,
        analysis_result: Dict[str, Any],
        mapping_report: Dict[str, Any]
    ) -> float:
        """Calculate overall confidence score."""
        matches = analysis_result.get("matches", [])
        if not matches:
            return 0.0
        
        # Average confidence of all matches
        confidences = [m.get("confidence", 0.0) for m in matches]
        avg_confidence = sum(confidences) / len(confidences) if confidences else 0.0
        
        # Penalize for unmapped variables
        summary = mapping_report.get("summary", {})
        total = summary.get("total_variables", 95)
        mapped = summary.get("mapped", 0)
        if total > 0:
            coverage_penalty = 1.0 - (mapped / total) * 0.2  # Up to 20% penalty
            avg_confidence *= coverage_penalty
        
        return round(avg_confidence, 2)
    
    def _is_multi_period(self, data: Dict[str, Any]) -> bool:
        """True if data is period -> { variable -> value } (e.g. {"Exercice N": {...}}, {"2024": {...}})."""
        if not isinstance(data, dict) or not data:
            return False
        return all(isinstance(v, dict) for v in data.values())
    
    def save_json(self, database: Dict[str, Any], output_path: str):
        """
        Save database to JSON file.
        
        Args:
            database: Database structure
            output_path: Output file path
        """
        with open(output_path, 'w', encoding='utf-8') as f:
            json.dump(database, f, indent=2, ensure_ascii=False)
        
        logger.info(f"Database saved to {output_path}")
