"""
Main DataMapper class - orchestrates the entire mapping process.
"""

import logging
from concurrent.futures import ThreadPoolExecutor, as_completed
from typing import List, Dict, Any, Optional, cast
from pathlib import Path
from data_mapper.file_handler import FileHandler
from data_mapper.pandas_extractor import PandasExtractor
from data_mapper.structure_analyzer import StructureAnalyzer
from data_mapper.extraction_engine import ExtractionEngine
from data_mapper.refinement_engine import RefinementEngine
from data_mapper.database_builder import DatabaseBuilder
from data_mapper.result import MappingResult
from data_mapper.utils.config_loader import get_config_loader

logger = logging.getLogger(__name__)


class DataMapper:
    """Main mapper class that orchestrates the mapping process."""
    
    def __init__(self, config_path: Optional[str] = None):
        """
        Initialize DataMapper.
        
        Args:
            config_path: Path to variables.json config file
        """
        self.config_loader = get_config_loader(config_path)
        self.file_handler = FileHandler()
        self.pandas_extractor = PandasExtractor()
        self.structure_analyzer = StructureAnalyzer(config_path)
        self.extraction_engine = ExtractionEngine()
        self.refinement_engine = RefinementEngine(config_path)
        self.database_builder = DatabaseBuilder(self.config_loader)
    
    def process_file(self, file_path: str, use_cache: bool = True, refine_low_confidence: bool = True) -> MappingResult:
        """
        Process a single file.
        
        Args:
            file_path: Path to file
            use_cache: Whether to use cache
            refine_low_confidence: Whether to refine low-confidence mappings
            
        Returns:
            MappingResult object
        """
        return self.process_files([file_path], use_cache, refine_low_confidence)
    
    def process_files(
        self,
        file_paths: List[str],
        use_cache: bool = True,
        refine_low_confidence: bool = True,
        parallel_analysis: bool = True,
    ) -> MappingResult:
        """
        Process multiple files.

        Args:
            file_paths: List of file paths
            use_cache: Whether to use cache
            refine_low_confidence: Whether to refine low-confidence mappings
            parallel_analysis: If True and multiple files, run one LLM call per file in parallel
                               (faster; each call has less data). If False, one combined LLM call.

        Returns:
            MappingResult object
        """
        # Validate files
        valid_files = self.file_handler.get_valid_files(file_paths)
        if not valid_files:
            raise ValueError("No valid files to process")

        # 1) Extract structure for all files (no LLM yet)
        all_structure_metadata = []
        for file_path in valid_files:
            file_metadata = self.file_handler.validate_file(file_path)
            structure_metadata = self.pandas_extractor.extract_structure(file_path, file_metadata)
            all_structure_metadata.append(structure_metadata)

        # 2) LLM analysis: parallel = one call per (file, sheet); else single or combined call
        if not parallel_analysis and len(valid_files) == 1:
            logger.info("Processing file: %s", valid_files[0])
            combined_analysis = self.structure_analyzer.analyze(
                all_structure_metadata[0], use_cache
            )
        elif not parallel_analysis and len(valid_files) > 1:
            logger.info("Processing %d files in one LLM call", len(valid_files))
            combined_analysis = self.structure_analyzer.analyze_multiple(
                all_structure_metadata, valid_files, use_cache
            )
        else:
            total_sheets = sum(
                len(s.get("sheets", [])) for s in all_structure_metadata
            )
            logger.info(
                "Processing %d file(s) / %d sheet(s) in parallel (one LLM call per sheet)",
                len(valid_files),
                total_sheets,
            )
            combined_analysis = self._analyze_files_and_sheets_parallel(
                all_structure_metadata, valid_files, use_cache
            )
        
        # 3) Per-file extraction (filter matches by source_file for multi-file)
        all_extracted_data = {}
        refined_matches = None
        
        for idx, file_path in enumerate(valid_files):
            structure_metadata = all_structure_metadata[idx]
            file_basename = Path(file_path).name
            
            # Matches for this file only
            if len(valid_files) == 1:
                matches_for_file = combined_analysis.get("matches", [])
            else:
                matches_for_file = [
                    m for m in combined_analysis.get("matches", [])
                    if (m.get("extraction", {}) or {}).get("source_file") == file_basename
                ]
                # Fallback: no source_file -> assign to file that has this sheet
                sheet_names = {s["name"] for s in structure_metadata.get("sheets", [])}
                for m in combined_analysis.get("matches", []):
                    ext = (m.get("extraction") or {})
                    if ext.get("source_file"):
                        continue
                    if ext.get("sheet") in sheet_names:
                        ext["source_file"] = file_basename
                        if m not in matches_for_file:
                            matches_for_file.append(m)
            
            analysis_for_file = {
                **combined_analysis,
                "matches": matches_for_file
            }
            
            extracted_data = self.extraction_engine.extract(
                file_path, analysis_for_file, structure_metadata
            )
            
            # Refinement only for single-file (per-file refinement)
            if len(valid_files) == 1 and refine_low_confidence:
                low_conf_mappings = combined_analysis.get("low_confidence_mappings", [])
                if low_conf_mappings:
                    high_conf_data = {}
                    for match in combined_analysis.get("matches", []):
                        if match.get("confidence", 0) >= 0.7:
                            var = match.get("variable")
                            if isinstance(extracted_data, dict):
                                if self._is_multi_period(extracted_data):
                                    period_data = list(extracted_data.values())[0] if extracted_data else {}
                                    high_conf_data[var] = period_data.get(var)
                                else:
                                    high_conf_data[var] = extracted_data.get(var)
                    refinement_result = self.refinement_engine.refine(
                        low_conf_mappings,
                        high_conf_data,
                        structure_metadata,
                        combined_analysis
                    )
                    refined_matches = refinement_result.get("refined_matches", [])
                    if refined_matches:
                        for refined in refined_matches:
                            var = refined.get("variable")
                            for match in combined_analysis.get("matches", []):
                                if match.get("variable") == var:
                                    match.update(refined)
                                    break
            
            # Merge extracted data
            if self._is_multi_period(extracted_data):
                for period, period_data in extracted_data.items():
                    if period not in all_extracted_data:
                        all_extracted_data[period] = {}
                    all_extracted_data[period].update(period_data)
            else:
                all_extracted_data.update(extracted_data)
        
        # 4) Build database
        database = self.database_builder.build(
            all_extracted_data,
            combined_analysis,
            all_structure_metadata[0] if all_structure_metadata else {},
            valid_files,
            refined_matches=refined_matches
        )
        
        return MappingResult(database)

    def _analyze_files_and_sheets_parallel(
        self,
        structures_list: List[Dict[str, Any]],
        file_paths: List[str],
        use_cache: bool,
    ) -> Dict[str, Any]:
        """
        Run one LLM analysis per (file, sheet) in parallel, then merge results.
        Each call has a minimal payload (one onglet structure + full variable list).
        """
        tasks: List[tuple] = []  # (structure_one_sheet, file_basename, sheet_name)
        for idx, (structure_metadata, file_path) in enumerate(
            zip(structures_list, file_paths)
        ):
            file_basename = Path(file_path).name
            for sheet_info in structure_metadata.get("sheets", []):
                sheet_name = sheet_info.get("name", "")
                if not sheet_name:
                    continue
                structure_one_sheet = {
                    "file_info": structure_metadata.get("file_info", {}),
                    "sheets": [sheet_info],
                }
                tasks.append((structure_one_sheet, file_basename, sheet_name))

        if not tasks:
            return self._merge_parallel_analysis_results([])

        results: List[Dict[str, Any]] = [None] * len(tasks)  # type: ignore

        def analyze_one_sheet(task_index: int) -> Dict[str, Any]:
            struct, basename, sheet = tasks[task_index]
            return self.structure_analyzer.analyze_sheet(
                struct, basename, sheet, use_cache
            )

        max_workers = min(len(tasks), 20)  # cap concurrency (files × sheets)
        with ThreadPoolExecutor(max_workers=max_workers) as executor:
            futures = {
                executor.submit(analyze_one_sheet, i): i
                for i in range(len(tasks))
            }
            for future in as_completed(futures):
                task_index = futures[future]
                struct, basename, sheet = tasks[task_index]
                try:
                    results[task_index] = future.result()
                except Exception as e:
                    logger.exception(
                        "Parallel analysis failed for sheet '%s' in %s",
                        sheet,
                        basename,
                    )
                    raise RuntimeError(
                        f"Analysis failed for sheet '{sheet}' in {basename}: {e}"
                    ) from e

        return self._merge_parallel_analysis_results(
            cast(List[Dict[str, Any]], results)
        )

    def _merge_parallel_analysis_results(
        self, analysis_results: List[Dict[str, Any]]
    ) -> Dict[str, Any]:
        """
        Merge N per-file/sheet analysis results: concatenate matches (each has source_file),
        union periods. Unmapped and low_confidence are NOT concatenated: each sheet says
        "not found here", but the variable may be mapped in another sheet. So we only keep
        matches and periods; unmapped_variables / low_confidence_mappings are left empty
        and will be recomputed in database_builder from the catalog (unmapped = catalog minus matched).
        """
        if not analysis_results:
            return {
                "document_type": "Unknown",
                "periods_detected": [],
                "matches": [],
                "unmapped_variables": [],
                "low_confidence_mappings": [],
            }
        if len(analysis_results) == 1:
            return analysis_results[0]

        all_matches: List[Dict[str, Any]] = []
        all_periods: set = set()

        for r in analysis_results:
            all_matches.extend(r.get("matches", []))
            all_periods.update(r.get("periods_detected", []))

        doc_type = analysis_results[0].get("document_type", "Combined")
        if any(r.get("document_type") != doc_type for r in analysis_results[1:]):
            doc_type = "Combined"

        # Do not concatenate unmapped_variables / low_confidence: they are per-sheet "not found here"
        # and would double-count. database_builder will recompute unmapped = catalog \ matched.
        return {
            "document_type": doc_type,
            "periods_detected": sorted(all_periods),
            "matches": all_matches,
            "unmapped_variables": [],
            "low_confidence_mappings": [],
        }
    def _is_multi_period(self, data: Dict[str, Any]) -> bool:
        """True if data is period -> { variable -> value } (e.g. {"Exercice N": {...}}, {"2024": {...}})."""
        if not isinstance(data, dict) or not data:
            return False
        return all(isinstance(v, dict) for v in data.values())
    
    def _combine_analysis_results(self, analysis_results: List[Dict[str, Any]]) -> Dict[str, Any]:
        """Combine multiple analysis results."""
        if not analysis_results:
            return {
                "document_type": "Unknown",
                "periods_detected": [],
                "matches": [],
                "unmapped_variables": [],
                "low_confidence_mappings": []
            }
        
        # Use first result as base
        combined = analysis_results[0].copy()
        
        # Merge matches from other results (prefer higher confidence)
        matches_dict = {m["variable"]: m for m in combined.get("matches", [])}
        
        for result in analysis_results[1:]:
            for match in result.get("matches", []):
                var = match["variable"]
                if var not in matches_dict or match.get("confidence", 0) > matches_dict[var].get("confidence", 0):
                    matches_dict[var] = match
        
        combined["matches"] = list(matches_dict.values())
        
        # Merge periods
        all_periods = set(combined.get("periods_detected", []))
        for result in analysis_results[1:]:
            all_periods.update(result.get("periods_detected", []))
        combined["periods_detected"] = sorted(list(all_periods))
        
        return combined
