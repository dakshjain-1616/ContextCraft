"""
ContextCraft CLI - Command line interface for the ContextCraft application.
"""
import os
import subprocess
import sys
from pathlib import Path

import click
from rich.console import Console
from rich.panel import Panel
from rich.text import Text

console = Console()

# Get the project root directory
PROJECT_ROOT = Path(__file__).parent.parent
SERVER_DIR = PROJECT_ROOT / "server"
FRONTEND_DIR = PROJECT_ROOT / "frontend"


@click.group()
@click.version_option(version="0.1.0", prog_name="contextcraft")
def cli():
    """ContextCraft - A canvas-based interactive workbench for LLM context windows."""
    pass


@cli.command()
@click.option("--host", default="0.0.0.0", help="Host to bind the server to")
@click.option("--port", default=8000, help="Port to run the server on")
@click.option("--reload", is_flag=True, help="Enable auto-reload for development")
@click.option("--frontend", is_flag=True, help="Also serve the frontend")
def serve(host, port, reload, frontend):
    """Start the ContextCraft server."""
    console.print(Panel.fit(
        Text("🚀 Starting ContextCraft Server", style="bold blue"),
        border_style="blue"
    ))
    
    # Check if server directory exists
    if not SERVER_DIR.exists():
        console.print("[red]Error: Server directory not found![/red]")
        sys.exit(1)
    
    env = os.environ.copy()
    
    # Set environment variables
    env["CONTEXTCRAFT_HOST"] = host
    env["CONTEXTCRAFT_PORT"] = str(port)
    
    if frontend:
        env["SERVE_FRONTEND"] = "true"
        console.print(f"[green]Frontend will be served from {FRONTEND_DIR}[/green]")
    
    console.print(f"[blue]Server starting at http://{host}:{port}[/blue]")
    console.print(f"[dim]API docs available at http://{host}:{port}/docs[/dim]")
    console.print()
    
    try:
        # Run uvicorn
        cmd = [
            sys.executable, "-m", "uvicorn",
            "server.main:app",
            "--host", host,
            "--port", str(port),
        ]
        
        if reload:
            cmd.append("--reload")
        
        subprocess.run(cmd, cwd=PROJECT_ROOT, env=env)
    except KeyboardInterrupt:
        console.print("\n[yellow]Server stopped.[/yellow]")
    except Exception as e:
        console.print(f"[red]Error starting server: {e}[/red]")
        sys.exit(1)


@cli.command()
def init():
    """Initialize ContextCraft (create data directory, etc.)."""
    console.print(Panel.fit(
        Text("🔧 Initializing ContextCraft", style="bold green"),
        border_style="green"
    ))
    
    # Create data directory
    data_dir = PROJECT_ROOT / "data"
    data_dir.mkdir(exist_ok=True)
    console.print(f"[green]✓ Created data directory: {data_dir}[/green]")
    
    # Check for required environment variables
    missing_vars = []
    if not os.environ.get("OPENROUTER_API_KEY"):
        missing_vars.append("OPENROUTER_API_KEY")
    
    if missing_vars:
        console.print(f"[yellow]⚠ Optional environment variables not set:[/yellow]")
        for var in missing_vars:
            console.print(f"  - {var}")
        console.print("[dim]Some features may be limited without these.[/dim]")
    else:
        console.print("[green]✓ All environment variables configured[/green]")
    
    console.print("[green]✓ Initialization complete![/green]")


@cli.command()
@click.option("--dev", is_flag=True, help="Run in development mode with hot reload")
def frontend(dev):
    """Start the frontend development server."""
    if not FRONTEND_DIR.exists():
        console.print("[red]Error: Frontend directory not found![/red]")
        sys.exit(1)
    
    console.print(Panel.fit(
        Text("🎨 Starting Frontend Development Server", style="bold purple"),
        border_style="purple"
    ))
    
    try:
        if dev:
            subprocess.run(["npm", "run", "dev"], cwd=FRONTEND_DIR)
        else:
            # Build first, then preview
            console.print("[blue]Building frontend...[/blue]")
            result = subprocess.run(["npm", "run", "build"], cwd=FRONTEND_DIR)
            if result.returncode == 0:
                console.print("[green]✓ Build complete![/green]")
                subprocess.run(["npm", "run", "preview"], cwd=FRONTEND_DIR)
            else:
                console.print("[red]Build failed![/red]")
                sys.exit(1)
    except KeyboardInterrupt:
        console.print("\n[yellow]Frontend server stopped.[/yellow]")
    except Exception as e:
        console.print(f"[red]Error: {e}[/red]")
        sys.exit(1)


@cli.command()
def build():
    """Build the frontend for production."""
    if not FRONTEND_DIR.exists():
        console.print("[red]Error: Frontend directory not found![/red]")
        sys.exit(1)
    
    console.print(Panel.fit(
        Text("🔨 Building Frontend", style="bold yellow"),
        border_style="yellow"
    ))
    
    try:
        result = subprocess.run(["npm", "run", "build"], cwd=FRONTEND_DIR)
        if result.returncode == 0:
            console.print("[green]✓ Build complete![/green]")
            console.print(f"[dim]Output: {FRONTEND_DIR / 'dist'}[/dim]")
        else:
            console.print("[red]Build failed![/red]")
            sys.exit(1)
    except Exception as e:
        console.print(f"[red]Error: {e}[/red]")
        sys.exit(1)


@cli.command()
@click.option("--name", "-n", default="Untitled Canvas", help="Name for the new canvas")
def new(name):
    """Create a blank canvas."""
    import json
    from datetime import datetime
    
    console.print(Panel.fit(
        Text("🎨 Creating New Canvas", style="bold green"),
        border_style="green"
    ))
    
    # Create data directory if needed
    data_dir = PROJECT_ROOT / "data"
    data_dir.mkdir(exist_ok=True)
    
    # Generate canvas ID
    canvas_id = f"canvas_{datetime.now().strftime('%Y%m%d_%H%M%S')}"
    
    canvas_data = {
        "id": canvas_id,
        "name": name,
        "blocks": [],
        "metadata": {
            "created_at": datetime.now().isoformat(),
            "updated_at": datetime.now().isoformat(),
            "version": 1
        }
    }
    
    # Save canvas file
    canvas_file = data_dir / f"{canvas_id}.json"
    with open(canvas_file, "w") as f:
        json.dump(canvas_data, f, indent=2)
    
    console.print(f"[green]✓ Created new canvas:[/green] {name}")
    console.print(f"[dim]Canvas ID: {canvas_id}[/dim]")
    console.print(f"[dim]Saved to: {canvas_file}[/dim]")
    console.print(f"\n[blue]Start the server with:[/blue] contextcraft serve")
    console.print(f"[blue]Then open:[/blue] http://localhost:5173/?canvas={canvas_id}")


@cli.command()
@click.option("--file", "-f", required=True, type=click.Path(exists=True), help="Path to canvas JSON file to import")
@click.option("--name", "-n", help="Optional new name for the imported canvas")
def import_file(file, name):
    """Import a saved canvas from file."""
    import json
    from datetime import datetime
    
    console.print(Panel.fit(
        Text("📥 Importing Canvas", style="bold blue"),
        border_style="blue"
    ))
    
    file_path = Path(file)
    
    try:
        with open(file_path, "r") as f:
            canvas_data = json.load(f)
        
        # Validate basic structure
        if "blocks" not in canvas_data:
            console.print("[red]Error: Invalid canvas file - missing 'blocks' field[/red]")
            sys.exit(1)
        
        # Create data directory if needed
        data_dir = PROJECT_ROOT / "data"
        data_dir.mkdir(exist_ok=True)
        
        # Generate new canvas ID
        canvas_id = f"canvas_{datetime.now().strftime('%Y%m%d_%H%M%S')}_imported"
        
        # Update canvas data
        canvas_data["id"] = canvas_id
        if name:
            canvas_data["name"] = name
        elif "name" not in canvas_data:
            canvas_data["name"] = f"Imported from {file_path.name}"
        
        canvas_data["metadata"] = canvas_data.get("metadata", {})
        canvas_data["metadata"]["imported_at"] = datetime.now().isoformat()
        canvas_data["metadata"]["imported_from"] = str(file_path)
        canvas_data["metadata"]["updated_at"] = datetime.now().isoformat()
        
        # Save imported canvas
        canvas_file = data_dir / f"{canvas_id}.json"
        with open(canvas_file, "w") as f:
            json.dump(canvas_data, f, indent=2)
        
        block_count = len(canvas_data.get("blocks", []))
        console.print(f"[green]✓ Imported canvas:[/green] {canvas_data['name']}")
        console.print(f"[dim]Canvas ID: {canvas_id}[/dim]")
        console.print(f"[dim]Blocks: {block_count}[/dim]")
        console.print(f"[dim]Saved to: {canvas_file}[/dim]")
        console.print(f"\n[blue]Start the server with:[/blue] contextcraft serve")
        console.print(f"[blue]Then open:[/blue] http://localhost:5173/?canvas={canvas_id}")
        
    except json.JSONDecodeError as e:
        console.print(f"[red]Error: Invalid JSON file - {e}[/red]")
        sys.exit(1)
    except Exception as e:
        console.print(f"[red]Error importing canvas: {e}[/red]")
        sys.exit(1)


@cli.command()
def status():
    """Check the status of ContextCraft services."""
    console.print(Panel.fit(
        Text("📊 ContextCraft Status", style="bold cyan"),
        border_style="cyan"
    ))
    
    # Check directories
    checks = [
        ("Server directory", SERVER_DIR.exists()),
        ("Frontend directory", FRONTEND_DIR.exists()),
        ("Data directory", (PROJECT_ROOT / "data").exists()),
    ]
    
    for name, exists in checks:
        status = "[green]✓[/green]" if exists else "[red]✗[/red]"
        console.print(f"{status} {name}")
    
    # Check environment
    console.print("\n[bold]Environment:[/bold]")
    if os.environ.get("OPENROUTER_API_KEY"):
        console.print("[green]✓[/green] OPENROUTER_API_KEY configured")
    else:
        console.print("[yellow]⚠[/yellow] OPENROUTER_API_KEY not set (optional)")
    
    console.print("\n[dim]Run 'contextcraft serve' to start the application.[/dim]")


if __name__ == "__main__":
    cli()