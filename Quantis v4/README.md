# Financial Data Mapping Tool

A tool that processes Excel/CSV files, uses AI to understand structure, maps to standardized variables, and outputs JSON databases.

## Features

- **Intelligent Mapping**: Uses AI to understand any financial file structure
- **Standardized Output**: Maps to 95 standardized variables (CERFA 2033)
- **Multi-Period Support**: Handles multiple years/periods in one file
- **Multi-File Support**: Combines data from multiple files
- **Caching**: Caches structure analysis for faster processing
- **Validation**: Validates balance sheet equality and calculated fields
- **Low-Cost**: Optimized to use 1-2 LLM calls per file (50-66% cost reduction)

## Installation

1. Install dependencies:
```bash
pip install -r requirements.txt
```

2. Set up environment variables:
```bash
cp .env.example .env
# Edit .env and add your OpenAI API key
```

## Usage

### CLI

```bash
# Process a single file
python -m data_mapper.main input.xlsx

# Process multiple files
python -m data_mapper.main file1.xlsx file2.csv

# Specify output file
python -m data_mapper.main input.xlsx --output results.json

# Verbose output
python -m data_mapper.main input.xlsx --verbose

# Disable caching
python -m data_mapper.main input.xlsx --no-cache

# Disable refinement
python -m data_mapper.main input.xlsx --no-refinement
```

### REST API

```bash
uvicorn api:app --host 0.0.0.0 --port 8000
# Documentation Swagger : http://localhost:8000/docs
```

### Streamlit UI

```bash
streamlit run app.py
```

### Python API

```python
from data_mapper import DataMapper

# Initialize mapper
mapper = DataMapper()

# Process file
result = mapper.process_file("input.xlsx")

# Access data
data = result.get_data()
report = result.get_report()
metadata = result.get_metadata()

# Save to file
result.save_json("output.json")
```

## Output Format

The tool outputs a standardized JSON structure:

```json
{
  "metadata": {
    "source_files": ["file.xlsx"],
    "mapping_date": "2026-02-05T10:30:00",
    "overall_confidence_score": 0.87,
    "periods_detected": ["2024", "2023"]
  },
  "data": {
    "2024": {
      "actif_circ_disponibilites_net": 100000.00,
      "passif_capitaux_propres_capital": 200000.00,
      ...
    },
    "2023": {
      ...
    }
  },
  "mapping_report": {
    "mapped_variables": [...],
    "unmapped_variables": [...],
    "low_confidence_mappings": [...],
    "validation_errors": [...],
    "summary": {
      "total_variables": 95,
      "mapped": 87,
      "unmapped": 8
    }
  }
}
```

## Architecture

The tool uses an optimized pipeline:

1. **File Processing**: Validates and extracts file structure
2. **Caching**: Checks cache for similar files
3. **Combined LLM Analysis**: Single call for structure analysis + variable matching
4. **Direct Extraction**: Extracts data using instructions (no code generation)
5. **Validation**: Validates data types, balance sheet equality, calculated fields
6. **Optional Refinement**: Refines low-confidence mappings if needed
7. **Database Building**: Creates standardized JSON output

## Configuration

Variables are defined in `config/variables.json`. Each variable includes:
- Name and description
- Category
- Synonyms (for matching)
- Validation rules
- Source location (for reference)

## Performance

- **Cost**: $0.10-0.20 per file (vs $0.30 in original design)
- **Speed**: 2-3 seconds per file (vs 6+ seconds)
- **Cache hits**: Instant, $0 cost
- **Accuracy**: >85% mapping accuracy for standard formats

## Requirements

- Python 3.8+
- OpenAI API key
- See `requirements.txt` for dependencies

## Deployment

See `RENDER_DEPLOY.md` for deployment on Render.

## License

[Your License Here]
