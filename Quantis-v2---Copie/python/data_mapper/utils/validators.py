"""
Data validation functions.

Validates extracted data against rules from variables.json.
"""

import logging
from typing import Dict, List, Any, Optional, Tuple

logger = logging.getLogger(__name__)


class ValidationError:
    """Represents a validation error."""
    
    def __init__(self, variable: str, error_type: str, message: str, value: Any = None):
        self.variable = variable
        self.error_type = error_type
        self.message = message
        self.value = value
    
    def to_dict(self) -> Dict[str, Any]:
        """Convert to dictionary."""
        return {
            "variable": self.variable,
            "error_type": self.error_type,
            "message": self.message,
            "value": self.value
        }


class DataValidator:
    """Validates extracted financial data."""
    
    def __init__(self, config_loader=None):
        """
        Initialize validator.
        
        Args:
            config_loader: ConfigLoader instance (optional)
        """
        self.config_loader = config_loader
        if config_loader:
            self.validation_rules = config_loader.get_validation_rules()
            self.variables = {v["name"]: v for v in config_loader.get_all_variables()}
        else:
            self.validation_rules = {}
            self.variables = {}
    
    def validate_data(self, data: Dict[str, Any]) -> List[ValidationError]:
        """
        Validate extracted data.
        
        Args:
            data: Dictionary of variable_name -> value
            
        Returns:
            List of validation errors
        """
        errors = []
        
        # Validate each variable
        for var_name, value in data.items():
            if value is None:
                continue  # Skip null values
            
            var_def = self.variables.get(var_name)
            if not var_def:
                continue  # Unknown variable, skip
            
            # Data type validation
            type_error = self._validate_type(var_name, value, var_def)
            if type_error:
                errors.append(type_error)
            
            # Range validation
            range_error = self._validate_range(var_name, value, var_def)
            if range_error:
                errors.append(range_error)
        
        # Balance sheet equality validation
        balance_error = self._validate_balance_sheet_equality(data)
        if balance_error:
            errors.append(balance_error)
        
        # Calculated fields validation
        calc_errors = self._validate_calculated_fields(data)
        errors.extend(calc_errors)
        
        return errors
    
    def _validate_type(self, var_name: str, value: Any, var_def: Dict) -> Optional[ValidationError]:
        """Validate data type."""
        expected_type = var_def.get("data_type", "float")
        
        if expected_type == "float":
            try:
                float(value)
            except (ValueError, TypeError):
                return ValidationError(
                    var_name,
                    "type_error",
                    f"Expected float, got {type(value).__name__}",
                    value
                )
        
        return None
    
    def _validate_range(self, var_name: str, value: Any, var_def: Dict) -> Optional[ValidationError]:
        """Validate value range."""
        validation = var_def.get("validation", {})
        
        # Check min value
        if "min" in validation:
            try:
                min_val = float(validation["min"])
                if float(value) < min_val:
                    return ValidationError(
                        var_name,
                        "range_error",
                        f"Value {value} is below minimum {min_val}",
                        value
                    )
            except (ValueError, TypeError):
                pass
        
        # Check max value
        if "max" in validation:
            try:
                max_val = float(validation["max"])
                if float(value) > max_val:
                    return ValidationError(
                        var_name,
                        "range_error",
                        f"Value {value} is above maximum {max_val}",
                        value
                    )
            except (ValueError, TypeError):
                pass
        
        # Check allow_negative
        if validation.get("allow_negative", True) is False:
            try:
                if float(value) < 0:
                    return ValidationError(
                        var_name,
                        "range_error",
                        f"Value {value} is negative but should be non-negative",
                        value
                    )
            except (ValueError, TypeError):
                pass
        
        return None
    
    def _validate_balance_sheet_equality(self, data: Dict[str, Any]) -> Optional[ValidationError]:
        """Validate that Actif = Passif (balance sheet equality)."""
        actif_total = data.get("actif_total_general_net")
        passif_total = data.get("passif_total_general")
        
        if actif_total is None or passif_total is None:
            return None  # Can't validate if totals are missing
        
        try:
            actif_val = float(actif_total)
            passif_val = float(passif_total)
            
            tolerance = self.validation_rules.get("balance_sheet_equality", {}).get("tolerance", 0.01)
            difference = abs(actif_val - passif_val)
            
            if difference > tolerance:
                return ValidationError(
                    "balance_sheet_equality",
                    "balance_error",
                    f"Balance sheet imbalance: Actif ({actif_val}) != Passif ({passif_val}), "
                    f"difference: {difference}",
                    {"actif": actif_val, "passif": passif_val, "difference": difference}
                )
        except (ValueError, TypeError) as e:
            logger.warning(f"Error validating balance sheet equality: {e}")
        
        return None
    
    def _validate_calculated_fields(self, data: Dict[str, Any]) -> List[ValidationError]:
        """Validate that calculated fields match their component sums."""
        errors = []
        
        # Define calculated field relationships
        calculated_fields = {
            "actif_immo_total_net": [
                "actif_immo_fonds_commercial_net",
                "actif_immo_immobilisations_incorporelles_net",
                "actif_immo_immobilisations_corporelles_net",
                "actif_immo_immobilisations_financieres_net"
            ],
            "actif_circ_total_net": [
                "actif_circ_stocks_net",
                "actif_circ_avances_acomptes_verses_net",
                "actif_circ_creances_clients_net",
                "actif_circ_autres_creances_net",
                "actif_circ_valeurs_mobilieres_net",
                "actif_circ_disponibilites_net",
                "actif_circ_charges_constatees_avance_net"
            ],
            "passif_capitaux_propres_total": [
                "passif_capitaux_propres_capital",
                "passif_capitaux_propres_ecarts_reevaluation",
                "passif_capitaux_propres_reserve_legale",
                "passif_capitaux_propres_reserves_reglementees",
                "passif_capitaux_propres_autres_reserves",
                "passif_capitaux_propres_report_nouveau",
                "passif_capitaux_propres_resultat_exercice",
                "passif_capitaux_propres_provisions_reglementees"
            ],
            "cdr_produits_exploitation_total": [
                "cdr_produits_ventes_marchandises",
                "cdr_produits_production_vendue",
                "cdr_produits_production_stockee",
                "cdr_produits_production_immobilisee",
                "cdr_produits_subventions_exploitation",
                "cdr_produits_autres_produits"
            ],
            "cdr_charges_exploitation_total": [
                "cdr_charges_achats_marchandises",
                "cdr_charges_variation_stocks_marchandises",
                "cdr_charges_achats_matieres_premieres",
                "cdr_charges_variation_stocks_matieres",
                "cdr_charges_autres_charges_externes",
                "cdr_charges_impots_taxes",
                "cdr_charges_remunerations_personnel",
                "cdr_charges_charges_sociales",
                "cdr_charges_dotations_amortissements",
                "cdr_charges_dotations_provisions",
                "cdr_charges_autres_charges"
            ]
        }
        
        tolerance = 0.01
        
        for total_var, components in calculated_fields.items():
            total_value = data.get(total_var)
            if total_value is None:
                continue
            
            # Sum components (skip None values)
            component_values = [data.get(comp) for comp in components]
            component_values = [v for v in component_values if v is not None]
            
            if not component_values:
                continue  # No components to sum
            
            try:
                total_val = float(total_value)
                sum_val = sum(float(v) for v in component_values)
                difference = abs(total_val - sum_val)
                
                if difference > tolerance:
                    errors.append(ValidationError(
                        total_var,
                        "calculated_field_error",
                        f"Total {total_var} ({total_val}) doesn't match sum of components ({sum_val}), "
                        f"difference: {difference}",
                        {"total": total_val, "sum": sum_val, "difference": difference}
                    ))
            except (ValueError, TypeError):
                pass
        
        return errors
