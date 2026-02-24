@echo off
cd /d "%~dp0"
set PYTHONUNBUFFERED=1
echo Financial Data Mapper - Console
echo.
echo Input files:
echo   - datagenerator\2033_Bilan_Structure.xlsx
echo   - datagenerator\2033_CDR_Structure.xlsx
echo.
python -m data_mapper.main "datagenerator\2033_Bilan_Structure.xlsx" "datagenerator\2033_CDR_Structure.xlsx" -o output\mapped_data.json
echo.
pause
