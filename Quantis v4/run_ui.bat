@echo off
set PYTHONUNBUFFERED=1
echo Starting Financial Data Mapper Test UI...
echo.
echo L'interface va s'ouvrir dans votre navigateur a l'adresse: http://localhost:8501
echo.
python -m streamlit run ui_test.py
pause
