"""
Mini UI : déposer des fichiers, voir les logs, les appels API et les KPI.
"""

import sys
import logging
from pathlib import Path

import streamlit as st

project_root = Path(__file__).parent
sys.path.insert(0, str(project_root))


# Handler qui envoie les logs vers une liste (affichée dans l'UI) + console
class ListLogHandler(logging.Handler):
    def __init__(self, log_list):
        super().__init__()
        self.log_list = log_list

    def emit(self, record):
        try:
            msg = self.format(record)
            self.log_list.append(msg)
            # Aussi en terminal pour voir l’avancement
            print(msg, file=sys.stderr, flush=True)
        except Exception:
            pass


# Libellés KPI pour l'affichage
KPI_LABELS = {
    "ebitda": "EBITDA / EBE",
    "working_capital_requirement": "BFR",
    "wcr_days": "BFR (jours)",
    "dso": "DSO (jours)",
    "net_fixed_asset_ratio": "Taux usure immo (%)",
    "debt_repayment_capacity": "Capacité remboursement (x)",
    "cash_flow_capacity": "CAF",
    "current_ratio": "Current ratio",
    "quick_ratio": "Quick ratio",
    "cash_ratio": "Cash ratio",
    "roe": "ROE (%)",
    "financial_leverage": "Levier financier (x)",
}


def format_kpi_value(val):
    if val is None:
        return "—"
    if isinstance(val, float):
        return f"{val:,.2f}"
    return str(val)


def main():
    st.set_page_config(page_title="Quantis – Mapping & KPI", page_icon="📊", layout="wide")
    st.title("📊 Quantis – Mapping & KPI")
    st.caption("Déposez vos fichiers → Lancez le mapping → Consultez les logs, appels API et KPI.")
    st.markdown(
        "*Après avoir cliqué sur « Lancer le mapping », la page peut rester figée 1–2 min (appels API). "
        "Regardez le **terminal** où vous avez lancé `streamlit run app.py` pour voir les logs en direct.*"
    )

    # Upload
    uploaded = st.file_uploader("Fichiers Excel / CSV", type=["xlsx", "xls", "csv"], accept_multiple_files=True)

    if not uploaded:
        st.info("Déposez un ou plusieurs fichiers pour commencer.")
        return

    st.write(f"**{len(uploaded)} fichier(s)** : {', '.join(f.name for f in uploaded)}")

    if not st.button("Lancer le mapping", type="primary"):
        return

    # Logs en mémoire + terminal
    log_lines = []
    formatter = logging.Formatter("%(asctime)s [%(levelname)s] %(name)s – %(message)s")
    handler = ListLogHandler(log_lines)
    handler.setFormatter(formatter)
    root = logging.getLogger()
    root.addHandler(handler)
    root.setLevel(logging.INFO)
    # Capturer aussi les logs des sous-modules data_mapper
    for name in ("data_mapper", "data_mapper.mapper", "data_mapper.utils.llm_client",
                 "data_mapper.structure_analyzer", "data_mapper.extraction_engine"):
        log = logging.getLogger(name)
        log.addHandler(handler)
        log.setLevel(logging.INFO)

    try:
        # Message tout de suite pour que l’utilisateur voie que ça a démarré
        status = st.empty()
        status.info("⏳ Démarrage du mapping… (regardez aussi le terminal pour les logs en direct)")

        import data_mapper.mapper  # force init des loggers avant process_files
        from data_mapper.mapper import DataMapper
        from data_mapper.utils.llm_client import get_llm_client

        # Fichiers temporaires
        temp_dir = project_root / "temp_upload"
        temp_dir.mkdir(exist_ok=True)
        paths = []
        for f in uploaded:
            p = temp_dir / f.name
            p.write_bytes(f.getbuffer())
            paths.append(str(p))

        status.info("⏳ Mapping en cours (appels API…) – les logs s’affichent dans le terminal.")
        mapper = DataMapper()
        with st.spinner("Mapping en cours… Ne fermez pas la page."):
            result = mapper.process_files(paths, use_cache=True, refine_low_confidence=True, parallel_analysis=True)
        status.empty()
        st.success("✅ Mapping terminé.")

        # Nettoyage
        for p in paths:
            try:
                Path(p).unlink(missing_ok=True)
            except Exception:
                pass

        # === LOGS ===
        st.subheader("📋 Logs")
        st.code("\n".join(log_lines) if log_lines else "(aucun log)", language="text")

        # === APPELS API (input / output) ===
        st.subheader("🔌 Appels API")
        client = get_llm_client()
        stats = client.get_stats()
        c1, c2, c3, c4 = st.columns(4)
        c1.metric("Appels", stats.get("call_count", 0))
        c2.metric("Tokens entrée", f"{stats.get('total_input_tokens', 0):,}")
        c3.metric("Tokens sortie", f"{stats.get('total_output_tokens', 0):,}")
        c4.metric("Coût", f"${stats.get('total_cost', 0):.4f}")
        st.caption(f"Modèle : {stats.get('model', '—')}")

        # === KPI ===
        st.subheader("📈 KPI (calculs)")
        kpis = result.get_kpis()
        if not kpis:
            st.warning("Aucune donnée pour calculer les KPI.")
        else:
            # Une période ou plusieurs
            if "default" in kpis:
                data = kpis["default"]
                period_label = None
            else:
                period_label = st.selectbox("Période", options=list(kpis.keys()))
                data = kpis.get(period_label, {})

            if data:
                rows = []
                for key, label in KPI_LABELS.items():
                    val = data.get(key)
                    rows.append({"KPI": label, "Valeur": format_kpi_value(val)})
                st.dataframe(rows, use_container_width=True, hide_index=True)
            else:
                st.warning("Aucun KPI calculable pour cette période.")

    except Exception as e:
        st.error(f"Erreur : {e}")
        import traceback
        st.code(traceback.format_exc())
        print(traceback.format_exc(), file=sys.stderr, flush=True)
    finally:
        root.removeHandler(handler)
        for name in ("data_mapper", "data_mapper.mapper", "data_mapper.utils.llm_client",
                     "data_mapper.structure_analyzer", "data_mapper.extraction_engine"):
            try:
                logging.getLogger(name).removeHandler(handler)
            except Exception:
                pass


if __name__ == "__main__":
    main()
