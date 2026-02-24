"""
Optional refinement engine for low-confidence mappings.

Makes an additional LLM call to refine ambiguous mappings.
"""

import logging
from typing import Dict, Any, List, Optional
from data_mapper.utils.llm_client import get_llm_client
from data_mapper.utils.config_loader import get_config_loader

logger = logging.getLogger(__name__)


class RefinementEngine:
    """Refines low-confidence mappings."""
    
    CONFIDENCE_THRESHOLD = 0.7
    
    def __init__(self, config_path: Optional[str] = None):
        """
        Initialize refinement engine.
        
        Args:
            config_path: Path to variables.json config file
        """
        self.llm_client = get_llm_client()
        self.config_loader = get_config_loader(config_path)
        self.config_loader.load()
    
    def refine(
        self,
        low_confidence_mappings: List[Dict[str, Any]],
        high_confidence_data: Dict[str, Any],
        structure_metadata: Dict[str, Any],
        original_analysis: Dict[str, Any]
    ) -> Dict[str, Any]:
        """
        Refine low-confidence mappings.
        
        Args:
            low_confidence_mappings: List of low-confidence matches
            high_confidence_data: Already extracted high-confidence data
            structure_metadata: Structure metadata
            original_analysis: Original analysis result
            
        Returns:
            Refined extraction instructions for low-confidence items
        """
        if not low_confidence_mappings:
            logger.info("No low-confidence mappings to refine")
            return {"refined_matches": []}
        
        logger.info(f"Refining {len(low_confidence_mappings)} low-confidence mappings")
        
        # Build refinement prompt
        prompt = self._build_refinement_prompt(
            low_confidence_mappings,
            high_confidence_data,
            structure_metadata
        )
        system_message = self._build_system_message()
        
        # Call LLM for refinement
        response = self.llm_client.call_llm(
            prompt=prompt,
            system_message=system_message,
            temperature=0.2,  # Lower temperature for refinement
            max_tokens=2000,
            response_format={"type": "json_object"}
        )
        
        # Parse response
        if isinstance(response, dict) and "content" in response:
            refined_result = self._parse_response(response["content"])
        else:
            refined_result = response
        
        return refined_result
    
    def _build_system_message(self) -> str:
        """Build system message for refinement."""
        return """You are a financial document expert helping to refine ambiguous variable mappings.

Given low-confidence mappings and context from high-confidence extractions, provide refined matching with better confidence scores and clearer extraction instructions.

Focus on:
- Improving confidence scores based on context
- Providing more accurate extraction instructions
- Explaining reasoning for refinements"""
    
    def _build_refinement_prompt(
        self,
        low_confidence_mappings: List[Dict[str, Any]],
        high_confidence_data: Dict[str, Any],
        structure_metadata: Dict[str, Any]
    ) -> str:
        """Build refinement prompt."""
        import json
        
        # Format low-confidence mappings
        mappings_str = json.dumps(low_confidence_mappings, indent=2, ensure_ascii=False)
        
        # Format high-confidence context (sample)
        high_conf_sample = {k: v for k, v in list(high_confidence_data.items())[:10]}
        context_str = json.dumps(high_conf_sample, indent=2, ensure_ascii=False)
        
        # Get variable list for reference
        variables = self.config_loader.get_variable_list_for_llm()
        variables_str = json.dumps(
            [v for v in variables if v["name"] in [m.get("variable") for m in low_confidence_mappings]],
            indent=2,
            ensure_ascii=False
        )
        
        prompt = f"""Refine these low-confidence variable mappings using context from high-confidence extractions.

LOW-CONFIDENCE MAPPINGS TO REFINE:
{mappings_str}

HIGH-CONFIDENCE CONTEXT (sample of already extracted data):
{context_str}

VARIABLE DEFINITIONS:
{variables_str}

FILE STRUCTURE:
{json.dumps(structure_metadata, indent=2, ensure_ascii=False)}

TASK:
Review each low-confidence mapping and provide:
1. Refined confidence score (should be higher if context helps)
2. More accurate extraction instructions if needed
3. Clear reasoning for the refinement

OUTPUT FORMAT (JSON):
{{
    "refined_matches": [
        {{
            "variable": "variable_name",
            "confidence": 0.85,
            "extraction": {{
                "method": "cell",
                "sheet": "ACTIF",
                "row": 12,
                "column": 3,
                "period": "2024",
                "transformation": null
            }},
            "source_label": "Label",
            "reasoning": "Refined reasoning based on context"
        }}
    ]
}}

Provide refined mappings."""
        
        return prompt
    
    def _parse_response(self, content: str) -> Dict[str, Any]:
        """Parse refinement response."""
        import json
        
        content = content.strip()
        
        # Remove markdown code blocks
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
            logger.error(f"Failed to parse refinement response: {e}")
            return {"refined_matches": []}
