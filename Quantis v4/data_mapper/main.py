"""
CLI interface for data mapper.
"""

import sys
import logging
from pathlib import Path
import click
from rich.console import Console
from rich.table import Table
from rich.progress import Progress, SpinnerColumn, TextColumn
from data_mapper.mapper import DataMapper
from data_mapper.utils.llm_client import get_llm_client

# Configure logging
logging.basicConfig(
    level=logging.INFO,
    format='%(asctime)s - %(name)s - %(levelname)s - %(message)s'
)

console = Console()


@click.command()
@click.argument('files', nargs=-1, required=True, type=click.Path(exists=True))
@click.option('--output', '-o', default='output/mapped_data.json', help='Output file path')
@click.option('--verbose', '-v', is_flag=True, help='Verbose output')
@click.option('--config', '-c', default=None, help='Path to variables.json config file')
@click.option('--no-cache', is_flag=True, help='Disable caching')
@click.option('--no-refinement', is_flag=True, help='Disable low-confidence refinement')
@click.option('--no-parallel', is_flag=True, help='Use one combined LLM call for all files (slower, larger payload)')
def main(files, output, verbose, config, no_cache, no_refinement, no_parallel):
    """Map financial files to standardized variables."""
    
    if verbose:
        logging.getLogger().setLevel(logging.DEBUG)
    
    console.print(f"[bold blue]Financial Data Mapper[/bold blue]")
    console.print(f"Processing {len(files)} file(s)...\n")
    
    # Initialize mapper
    try:
        mapper = DataMapper(config_path=config)
    except Exception as e:
        console.print(f"[bold red]Error initializing mapper: {e}[/bold red]")
        sys.exit(1)
    
    # Process files
    with Progress(
        SpinnerColumn(),
        TextColumn("[progress.description]{task.description}"),
        console=console
    ) as progress:
        task = progress.add_task("Processing files...", total=None)
        
        try:
            result = mapper.process_files(
                list(files),
                use_cache=not no_cache,
                refine_low_confidence=not no_refinement,
                parallel_analysis=not no_parallel,
            )
        except Exception as e:
            console.print(f"[bold red]Error processing files: {e}[/bold red]")
            if verbose:
                import traceback
                console.print(traceback.format_exc())
            sys.exit(1)
        
        progress.update(task, completed=True)
    
    # Display results
    console.print("\n[bold green]✓ Processing complete![/bold green]\n")
    
    # Show summary
    report = result.get_report()
    summary = report.get("summary", {})
    
    table = Table(title="Mapping Summary")
    table.add_column("Metric", style="cyan")
    table.add_column("Value", style="magenta")
    
    table.add_row("Total Variables", str(summary.get("total_variables", 0)))
    table.add_row("Mapped", f"[green]{summary.get('mapped', 0)}[/green]")
    table.add_row("Unmapped", f"[yellow]{summary.get('unmapped', 0)}[/yellow]")
    table.add_row("Low Confidence", f"[yellow]{summary.get('low_confidence', 0)}[/yellow]")
    table.add_row("Validation Errors", f"[red]{summary.get('validation_errors', 0)}[/red]")
    
    metadata = result.get_metadata()
    overall_confidence = metadata.get("overall_confidence_score", 0.0)
    table.add_row("Overall Confidence", f"[bold]{overall_confidence:.2%}[/bold]")
    
    console.print(table)
    
    # Show LLM stats
    llm_client = get_llm_client()
    stats = llm_client.get_stats()
    console.print(f"\n[dim]LLM Calls: {stats['call_count']}, Cost: ${stats['total_cost']:.4f}[/dim]")
    
    # Compute KPIs and add to output
    result.database["kpis"] = result.get_kpis()

    # Save output
    output_path = Path(output)
    output_path.parent.mkdir(parents=True, exist_ok=True)
    result.save_json(str(output_path))
    console.print(f"\n[bold green]✓ Results saved to: {output_path}[/bold green]")
    
    # Show warnings if any
    if summary.get("unmapped", 0) > 0:
        console.print(f"\n[yellow]⚠ Warning: {summary.get('unmapped')} variables were not mapped[/yellow]")
    
    if summary.get("validation_errors", 0) > 0:
        console.print(f"\n[red]⚠ Warning: {summary.get('validation_errors')} validation errors found[/red]")
        if verbose:
            errors = report.get("validation_errors", [])
            for error in errors[:5]:  # Show first 5
                console.print(f"  - {error.get('variable')}: {error.get('message')}")


if __name__ == '__main__':
    main()
