"""
API REST : envoi de fichiers Excel/CSV → JSON des KPI (+ données mappées et métadonnées).

Lancer l'API :
  uvicorn api:app --host 0.0.0.0 --port 8000

Exemple d'appel depuis un autre outil (curl) :
  curl -X POST http://localhost:8000/map -F "files=@bilan.xlsx" -F "files=@compte_resultat.csv"

Réponse : JSON avec kpis, metadata, optionnellement data et mapping_summary.
"""

import sys
import logging
import tempfile
import shutil
from pathlib import Path
from typing import List, Optional

from fastapi import FastAPI, File, UploadFile, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel

project_root = Path(__file__).parent
sys.path.insert(0, str(project_root))

# Activer les logs de diagnostic lors des appels API (extraction, database builder, KPI)
# Force la config sur stderr pour que les logs data_mapper.* s'affichent dans le terminal uvicorn
_root = logging.getLogger()
_root.setLevel(logging.INFO)
# Éviter doublons si un handler stderr existe déjà
_has_stderr = any(getattr(h, "stream", None) is sys.stderr for h in _root.handlers)
if not _has_stderr:
    _h = logging.StreamHandler(sys.stderr)
    _h.setFormatter(logging.Formatter("%(asctime)s [%(levelname)s] %(name)s – %(message)s"))
    _root.addHandler(_h)
for _name in ("data_mapper", "data_mapper.mapper", "data_mapper.extraction_engine",
              "data_mapper.database_builder", "data_mapper.kpi_calculator", "data_mapper.result"):
    logging.getLogger(_name).setLevel(logging.INFO)


app = FastAPI(
    title="Quantis Mapping & KPI API",
    description="Envoyez des fichiers Excel/CSV, recevez les KPI (et données mappées) en JSON.",
    version="1.0",
)

# CORS : accepter les requêtes depuis Vercel et localhost
app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "https://quantis-two.vercel.app",
        "http://localhost:3000",
    ],
    allow_origin_regex=r"https://.*\.vercel\.app",
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


class KPIsResponse(BaseModel):
    """Réponse standard : KPI par période, données brutes optionnelles, métadonnées."""
    kpis: dict  # { "default" | "2024" | "2023" | ... : { kpi_name: value } }
    metadata: dict  # source_files, mapping_date, confidence, etc.
    data: Optional[dict] = None  # variables mappées (variable -> value) si demandé
    mapping_summary: Optional[dict] = None  # total/mapped/unmapped si demandé


@app.get("/")
def root():
    return {
        "service": "Quantis Mapping & KPI API",
        "docs": "/docs",
        "endpoint": "POST /map avec fichiers Excel/CSV en form-data",
    }


@app.get("/health")
def health():
    return {"status": "ok"}


@app.post("/map", response_model=KPIsResponse)
async def map_files(
    files: List[UploadFile] = File(..., description="Fichiers Excel (.xlsx, .xls) ou CSV (.csv)"),
    include_data: bool = False,
    include_summary: bool = True,
):
    """
    Envoi de fichiers Excel/CSV en multipart/form-data.
    Retourne les KPI calculés (+ optionnellement les données mappées et le résumé du mapping).
    """
    logging.getLogger("api").info("POST /map: début du mapping pour %d fichier(s)", len(files))
    if not files:
        raise HTTPException(status_code=400, detail="Aucun fichier fourni")

    # Vérifier les types
    allowed = (".xlsx", ".xls", ".csv")
    paths = []
    tmpdir = Path(tempfile.mkdtemp(prefix="quantis_"))

    try:
        for f in files:
            suf = Path(f.filename or "").suffix.lower()
            if suf not in allowed:
                raise HTTPException(
                    status_code=400,
                    detail=f"Type non supporté: {f.filename}. Utilisez .xlsx, .xls ou .csv"
                )
            path = tmpdir / (f.filename or "file")
            path.write_bytes(await f.read())
            paths.append(str(path))

        from data_mapper.mapper import DataMapper

        mapper = DataMapper()
        result = mapper.process_files(
            paths,
            use_cache=True,
            refine_low_confidence=True,
            parallel_analysis=True,
        )

        kpis = result.get_kpis()
        metadata = result.get_metadata()
        out = {
            "kpis": kpis,
            "metadata": metadata,
            "data": result.get_data() if include_data else None,
            "mapping_summary": (result.get_report().get("summary", {})) if include_summary else None,
        }
        return out

    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))
    finally:
        shutil.rmtree(tmpdir, ignore_errors=True)


@app.post("/kpis", response_model=dict)
async def kpis_only(files: List[UploadFile] = File(...)):
    """
    Même chose que /map mais retourne uniquement les KPI (et metadata minimal).
    Pratique pour un autre outil qui ne veut que les indicateurs.
    """
    r = await map_files(files=files, include_data=False, include_summary=False)
    return {"kpis": r["kpis"], "metadata": r["metadata"]}


if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="0.0.0.0", port=8000)
