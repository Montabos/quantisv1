"""
KPI calculator for mapped financial data.

Computes financial KPIs from standardized variables (CERFA 2033).
If required variables are not present or not numeric, the KPI is not computed.
"""

import logging
from typing import Dict, Any, List, Optional, Tuple

logger = logging.getLogger(__name__)


def _get_value(data: Dict[str, Any], key: str) -> Optional[float]:
    """Extract numeric value for a variable; returns None if missing or non-numeric."""
    val = data.get(key)
    if val is None:
        return None
    if isinstance(val, (int, float)):
        return float(val)
    if isinstance(val, str):
        try:
            cleaned = val.replace("\u202f", "").replace(" ", "").replace(",", ".")
            return float(cleaned)
        except (ValueError, TypeError):
            return None
    return None


def _require_all(data: Dict[str, Any], keys: List[str]) -> Tuple[bool, List[str], Dict[str, float]]:
    """
    Check that all required variables are present and numeric.
    Returns (ok, missing_keys, values_dict).
    """
    missing = []
    values = {}
    for k in keys:
        v = _get_value(data, k)
        if v is None:
            missing.append(k)
        else:
            values[k] = v
    return (len(missing) == 0, missing, values)


# ---------------------------------------------------------------------------
# 1. EBITDA (EBE)
# ---------------------------------------------------------------------------
def kpi_ebitda(data: Dict[str, Any]) -> Optional[float]:
    """
    EBITDA = Operating Income + Depreciation and Amortization.
    Variables: cdr_resultat_exploitation, cdr_charges_dotations_amortissements.
    """
    ok, missing, v = _require_all(
        data,
        ["cdr_resultat_exploitation", "cdr_charges_dotations_amortissements"],
    )
    if not ok:
        logger.info("KPI EBITDA: non calculable (variables manquantes ou non numériques: %s)", missing)
        return None
    return v["cdr_resultat_exploitation"] + v["cdr_charges_dotations_amortissements"]


# ---------------------------------------------------------------------------
# 2. Working Capital Requirement (BFR / WCR)
# ---------------------------------------------------------------------------
def kpi_working_capital_requirement(data: Dict[str, Any]) -> Optional[float]:
    """
    WCR = Inventories + Trade Receivables - Trade Payables.
    Variables: actif_circ_stocks_net, actif_circ_creances_clients_net, passif_dettes_fournisseurs.
    """
    ok, missing, v = _require_all(
        data,
        [
            "actif_circ_stocks_net",
            "actif_circ_creances_clients_net",
            "passif_dettes_fournisseurs",
        ],
    )
    if not ok:
        logger.info("KPI WCR: non calculable (variables manquantes ou non numériques: %s)", missing)
        return None
    return (
        v["actif_circ_stocks_net"]
        + v["actif_circ_creances_clients_net"]
        - v["passif_dettes_fournisseurs"]
    )


# ---------------------------------------------------------------------------
# 3. Working Capital Requirement in Days
# ---------------------------------------------------------------------------
def kpi_wcr_days(data: Dict[str, Any], wcr: Optional[float] = None) -> Optional[float]:
    """
    WCR Days = (WCR / Revenue) × 365.
    Uses revenue = cdr_produits_exploitation_total.
    """
    revenue = _get_value(data, "cdr_produits_exploitation_total")
    if revenue is None or revenue == 0:
        logger.info("KPI WCR Days: non calculable (cdr_produits_exploitation_total manquant ou nul)")
        return None
    if wcr is None:
        wcr = kpi_working_capital_requirement(data)
    if wcr is None:
        return None
    return (wcr / revenue) * 365


# ---------------------------------------------------------------------------
# 4. Days Sales Outstanding (DSO)
# ---------------------------------------------------------------------------
def kpi_dso(data: Dict[str, Any]) -> Optional[float]:
    """
    DSO = (Trade Receivables / Revenue) × 365.
    Variables: actif_circ_creances_clients_net, cdr_produits_exploitation_total.
    """
    ok, missing, v = _require_all(
        data,
        ["actif_circ_creances_clients_net", "cdr_produits_exploitation_total"],
    )
    if not ok:
        logger.info("KPI DSO: non calculable (variables manquantes ou non numériques: %s)", missing)
        return None
    if v["cdr_produits_exploitation_total"] == 0:
        return None
    return (v["actif_circ_creances_clients_net"] / v["cdr_produits_exploitation_total"]) * 365


# ---------------------------------------------------------------------------
# 5. Net Fixed Asset Ratio
# ---------------------------------------------------------------------------
def kpi_net_fixed_asset_ratio(data: Dict[str, Any]) -> Optional[float]:
    """
    Net Fixed Asset Ratio = (Net Fixed Assets / Gross Fixed Assets) × 100.
    Variables: actif_immo_total_net, actif_immo_total_brut.
    """
    ok, missing, v = _require_all(
        data,
        ["actif_immo_total_net", "actif_immo_total_brut"],
    )
    if not ok:
        logger.info("KPI Net Fixed Asset Ratio: non calculable (variables manquantes ou non numériques: %s)", missing)
        return None
    if v["actif_immo_total_brut"] == 0:
        return None
    return (v["actif_immo_total_net"] / v["actif_immo_total_brut"]) * 100


# ---------------------------------------------------------------------------
# 6. Debt Repayment Capacity (Net Debt / EBITDA)
# ---------------------------------------------------------------------------
def kpi_debt_repayment_capacity(
    data: Dict[str, Any], ebitda: Optional[float] = None
) -> Optional[float]:
    """
    Debt Repayment Capacity = Net Financial Debt / EBITDA.
    Net Debt = Financial Debt - Cash. EBITDA computed if not provided.
    """
    if ebitda is None:
        ebitda = kpi_ebitda(data)
    if ebitda is None or ebitda == 0:
        logger.info("KPI Debt Repayment Capacity: non calculable (EBITDA manquant ou nul)")
        return None
    ok, missing, v = _require_all(
        data,
        ["passif_dettes_emprunts", "actif_circ_disponibilites_net"],
    )
    if not ok:
        logger.info("KPI Debt Repayment Capacity: non calculable (variables manquantes ou non numériques: %s)", missing)
        return None
    net_debt = v["passif_dettes_emprunts"] - v["actif_circ_disponibilites_net"]
    return net_debt / ebitda


# ---------------------------------------------------------------------------
# 7. Cash Flow Capacity (CAF)
# ---------------------------------------------------------------------------
def kpi_cash_flow_capacity(data: Dict[str, Any]) -> Optional[float]:
    """
    CAF = Net Income + Depreciation and Amortization.
    Variables: cdr_resultat_net, cdr_charges_dotations_amortissements.
    """
    ok, missing, v = _require_all(
        data,
        ["cdr_resultat_net", "cdr_charges_dotations_amortissements"],
    )
    if not ok:
        logger.info("KPI CAF: non calculable (variables manquantes ou non numériques: %s)", missing)
        return None
    return v["cdr_resultat_net"] + v["cdr_charges_dotations_amortissements"]


# ---------------------------------------------------------------------------
# 8. Current Ratio
# ---------------------------------------------------------------------------
def kpi_current_ratio(data: Dict[str, Any]) -> Optional[float]:
    """
    Current Ratio = Current Assets / Current Liabilities.
    Variables: actif_circ_total_net, passif_dettes_total.
    """
    ok, missing, v = _require_all(
        data,
        ["actif_circ_total_net", "passif_dettes_total"],
    )
    if not ok:
        logger.info("KPI Current Ratio: non calculable (variables manquantes ou non numériques: %s)", missing)
        return None
    if v["passif_dettes_total"] == 0:
        logger.info("KPI Current Ratio: non calculable (passif_dettes_total = 0)")
        return None
    return v["actif_circ_total_net"] / v["passif_dettes_total"]


# ---------------------------------------------------------------------------
# 9. Quick Ratio
# ---------------------------------------------------------------------------
def kpi_quick_ratio(data: Dict[str, Any]) -> Optional[float]:
    """
    Quick Ratio = (Trade Receivables + Cash) / Current Liabilities.
    Variables: actif_circ_creances_clients_net, actif_circ_disponibilites_net, passif_dettes_total.
    """
    ok, missing, v = _require_all(
        data,
        [
            "actif_circ_creances_clients_net",
            "actif_circ_disponibilites_net",
            "passif_dettes_total",
        ],
    )
    if not ok:
        logger.info("KPI Quick Ratio: non calculable (variables manquantes ou non numériques: %s)", missing)
        return None
    if v["passif_dettes_total"] == 0:
        return None
    return (v["actif_circ_creances_clients_net"] + v["actif_circ_disponibilites_net"]) / v[
        "passif_dettes_total"
    ]


# ---------------------------------------------------------------------------
# 10. Cash Ratio
# ---------------------------------------------------------------------------
def kpi_cash_ratio(data: Dict[str, Any]) -> Optional[float]:
    """
    Cash Ratio = Cash and Cash Equivalents / Current Liabilities.
    Variables: actif_circ_disponibilites_net, passif_dettes_total.
    """
    ok, missing, v = _require_all(
        data,
        ["actif_circ_disponibilites_net", "passif_dettes_total"],
    )
    if not ok:
        logger.info("KPI Cash Ratio: non calculable (variables manquantes ou non numériques: %s)", missing)
        return None
    if v["passif_dettes_total"] == 0:
        return None
    return v["actif_circ_disponibilites_net"] / v["passif_dettes_total"]


# ---------------------------------------------------------------------------
# 11. Return on Equity (ROE)
# ---------------------------------------------------------------------------
def kpi_roe(data: Dict[str, Any]) -> Optional[float]:
    """
    ROE = (Net Income / Equity) × 100.
    Variables: cdr_resultat_net, passif_capitaux_propres_total.
    """
    ok, missing, v = _require_all(
        data,
        ["cdr_resultat_net", "passif_capitaux_propres_total"],
    )
    if not ok:
        logger.info("KPI ROE: non calculable (variables manquantes ou non numériques: %s)", missing)
        return None
    if v["passif_capitaux_propres_total"] == 0:
        return None
    return (v["cdr_resultat_net"] / v["passif_capitaux_propres_total"]) * 100


# ---------------------------------------------------------------------------
# 12. Financial Leverage Ratio
# ---------------------------------------------------------------------------
def kpi_financial_leverage(data: Dict[str, Any]) -> Optional[float]:
    """
    Financial Leverage = Financial Debt / Equity.
    Variables: passif_dettes_emprunts, passif_capitaux_propres_total.
    """
    ok, missing, v = _require_all(
        data,
        ["passif_dettes_emprunts", "passif_capitaux_propres_total"],
    )
    if not ok:
        logger.info("KPI Financial Leverage: non calculable (variables manquantes ou non numériques: %s)", missing)
        return None
    if v["passif_capitaux_propres_total"] == 0:
        return None
    return v["passif_dettes_emprunts"] / v["passif_capitaux_propres_total"]


# ---------------------------------------------------------------------------
# Compute all KPIs for one period
# ---------------------------------------------------------------------------
# Variables requises par KPI (pour le log de diagnostic)
_KPI_REQUIRED_VARS = {
    "ebitda": ["cdr_resultat_exploitation", "cdr_charges_dotations_amortissements"],
    "working_capital_requirement": ["actif_circ_stocks_net", "actif_circ_creances_clients_net", "passif_dettes_fournisseurs"],
    "wcr_days": ["cdr_produits_exploitation_total"],
    "dso": ["actif_circ_creances_clients_net", "cdr_produits_exploitation_total"],
    "net_fixed_asset_ratio": ["actif_immo_total_net", "actif_immo_total_brut"],
    "debt_repayment_capacity": ["passif_dettes_emprunts", "actif_circ_disponibilites_net"],
    "cash_flow_capacity": ["cdr_resultat_net", "cdr_charges_dotations_amortissements"],
    "current_ratio": ["actif_circ_total_net", "passif_dettes_total"],
    "quick_ratio": ["actif_circ_creances_clients_net", "actif_circ_disponibilites_net", "passif_dettes_total"],
    "cash_ratio": ["actif_circ_disponibilites_net", "passif_dettes_total"],
    "roe": ["cdr_resultat_net", "passif_capitaux_propres_total"],
    "financial_leverage": ["passif_dettes_emprunts", "passif_capitaux_propres_total"],
}


def compute_all(data: Dict[str, Any]) -> Dict[str, Any]:
    """
    Compute all KPIs from mapped data for a single period.

    data: dict variable_name -> value (from result.get_data() or one period of multi-period data).

    Returns dict kpi_name -> value (float) or None if not computable.
    """
    # Log de diagnostic : variables présentes / manquantes pour les KPI
    total_vars = len(data)
    missing_by_kpi = {}
    for kpi_name, vars_required in _KPI_REQUIRED_VARS.items():
        missing = [k for k in vars_required if _get_value(data, k) is None]
        if missing:
            missing_by_kpi[kpi_name] = missing
    if missing_by_kpi:
        logger.info(
            "KPI – données reçues: %d variables. KPI non calculables (variables manquantes ou nulles): %s",
            total_vars,
            missing_by_kpi,
        )
    else:
        logger.info("KPI – données reçues: %d variables, toutes les variables requises pour les KPI sont présentes.", total_vars)

    ebitda = kpi_ebitda(data)
    wcr = kpi_working_capital_requirement(data)

    return {
        "ebitda": ebitda,
        "working_capital_requirement": wcr,
        "wcr_days": kpi_wcr_days(data, wcr=wcr),
        "dso": kpi_dso(data),
        "net_fixed_asset_ratio": kpi_net_fixed_asset_ratio(data),
        "debt_repayment_capacity": kpi_debt_repayment_capacity(data, ebitda=ebitda),
        "cash_flow_capacity": kpi_cash_flow_capacity(data),
        "current_ratio": kpi_current_ratio(data),
        "quick_ratio": kpi_quick_ratio(data),
        "cash_ratio": kpi_cash_ratio(data),
        "roe": kpi_roe(data),
        "financial_leverage": kpi_financial_leverage(data),
    }


def _is_multi_period_structure(data: Dict[str, Any]) -> bool:
    """True if data is period -> { variable_name -> value } (e.g. {"Exercice N": {...}}, {"2024": {...}})."""
    if not isinstance(data, dict) or not data:
        return False
    return all(isinstance(v, dict) for v in data.values())


def compute_all_multi_period(data: Dict[str, Any]) -> Dict[str, Any]:
    """
    Compute all KPIs for each period when data is multi-period.

    data: dict period -> { variable_name -> value } (e.g. {"Exercice N": {...}}, {"2024": {...}}).

    Returns dict period -> { kpi_name -> value }.
    """
    if not data:
        return {}
    if _is_multi_period_structure(data):
        return {period: compute_all(data[period]) for period in data}
    return {"default": compute_all(data)}
