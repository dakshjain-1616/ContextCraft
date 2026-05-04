"""Version history management with SQLite."""
import json
import sqlite3
from datetime import datetime
from typing import Dict, List, Optional
from pathlib import Path

from server.models import Canvas, VersionSaveRequest, VersionCompareRequest, VersionCompareResponse


DEFAULT_DB_PATH = Path("./data/contextcraft.db")


def get_db_connection(db_path: Optional[Path] = None) -> sqlite3.Connection:
    """Get a database connection with row factory."""
    path = db_path or DEFAULT_DB_PATH
    path.parent.mkdir(parents=True, exist_ok=True)
    
    conn = sqlite3.connect(str(path))
    conn.row_factory = sqlite3.Row
    return conn


def init_database(db_path: Optional[Path] = None) -> None:
    """Initialize the database with required tables."""
    conn = get_db_connection(db_path)
    cursor = conn.cursor()
    
    # Canvas versions table
    cursor.execute("""
        CREATE TABLE IF NOT EXISTS canvas_versions (
            id TEXT PRIMARY KEY,
            canvas_id TEXT NOT NULL,
            version_number INTEGER NOT NULL,
            name TEXT NOT NULL,
            description TEXT,
            canvas_data TEXT NOT NULL,
            comment TEXT,
            tags TEXT,
            created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
            UNIQUE(canvas_id, version_number)
        )
    """)
    
    # Block library table
    cursor.execute("""
        CREATE TABLE IF NOT EXISTS block_library (
            id TEXT PRIMARY KEY,
            name TEXT NOT NULL,
            description TEXT,
            block_type TEXT NOT NULL,
            content_template TEXT NOT NULL,
            tags TEXT,
            variables TEXT,
            usage_count INTEGER DEFAULT 0,
            created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
        )
    """)
    
    # Indexes for performance
    cursor.execute("""
        CREATE INDEX IF NOT EXISTS idx_canvas_versions_canvas_id 
        ON canvas_versions(canvas_id)
    """)
    
    cursor.execute("""
        CREATE INDEX IF NOT EXISTS idx_block_library_tags 
        ON block_library(tags)
    """)
    
    conn.commit()
    conn.close()


def save_version(request: VersionSaveRequest, db_path: Optional[Path] = None) -> Dict:
    """Save a new version of a canvas."""
    conn = get_db_connection(db_path)
    cursor = conn.cursor()
    
    cursor.execute(
        "SELECT MAX(version_number) FROM canvas_versions WHERE canvas_id = ?",
        (request.canvas.id,)
    )
    result = cursor.fetchone()
    next_version = (result[0] or 0) + 1
    
    version_id = f"{request.canvas.id}_v{next_version}"
    canvas_data = json.dumps(request.canvas.model_dump(), default=str)
    
    cursor.execute("""
        INSERT INTO canvas_versions 
        (id, canvas_id, version_number, name, description, canvas_data, comment, tags)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?)
    """, (
        version_id,
        request.canvas.id,
        next_version,
        request.canvas.name,
        request.canvas.description,
        canvas_data,
        request.comment,
        json.dumps(request.tags) if request.tags else None
    ))
    
    conn.commit()
    conn.close()
    
    return {
        "version_id": version_id,
        "canvas_id": request.canvas.id,
        "version_number": next_version,
        "name": request.canvas.name,
        "comment": request.comment,
        "created_at": datetime.utcnow().isoformat()
    }


def get_versions(canvas_id: str, db_path: Optional[Path] = None) -> List[Dict]:
    """Get all versions for a canvas."""
    conn = get_db_connection(db_path)
    cursor = conn.cursor()
    
    cursor.execute("""
        SELECT id, canvas_id, version_number, name, description, 
               comment, tags, created_at
        FROM canvas_versions
        WHERE canvas_id = ?
        ORDER BY version_number DESC
    """, (canvas_id,))
    
    rows = cursor.fetchall()
    conn.close()
    
    versions = []
    for row in rows:
        versions.append({
            "version_id": row["id"],
            "canvas_id": row["canvas_id"],
            "version_number": row["version_number"],
            "name": row["name"],
            "description": row["description"],
            "comment": row["comment"],
            "tags": json.loads(row["tags"]) if row["tags"] else [],
            "created_at": row["created_at"]
        })
    
    return versions


def get_version(version_id: str, db_path: Optional[Path] = None) -> Optional[Dict]:
    """Get a specific version by ID."""
    conn = get_db_connection(db_path)
    cursor = conn.cursor()
    
    cursor.execute("""
        SELECT id, canvas_id, version_number, name, description, 
               canvas_data, comment, tags, created_at
        FROM canvas_versions
        WHERE id = ?
    """, (version_id,))
    
    row = cursor.fetchone()
    conn.close()
    
    if not row:
        return None
    
    return {
        "version_id": row["id"],
        "canvas_id": row["canvas_id"],
        "version_number": row["version_number"],
        "name": row["name"],
        "description": row["description"],
        "canvas": json.loads(row["canvas_data"]),
        "comment": row["comment"],
        "tags": json.loads(row["tags"]) if row["tags"] else [],
        "created_at": row["created_at"]
    }


def compare_versions(request: VersionCompareRequest, db_path: Optional[Path] = None) -> VersionCompareResponse:
    """Compare two versions of a canvas."""
    v1 = get_version(request.version_id_1, db_path)
    v2 = get_version(request.version_id_2, db_path)
    
    if not v1 or not v2:
        raise ValueError("One or both versions not found")
    
    canvas1 = v1["canvas"]
    canvas2 = v2["canvas"]
    
    blocks1 = {b["id"]: b for b in canvas1.get("blocks", [])}
    blocks2 = {b["id"]: b for b in canvas2.get("blocks", [])}
    
    differences = []
    block_changes = {"added": 0, "removed": 0, "modified": 0, "unchanged": 0}
    
    for block_id, block2 in blocks2.items():
        if block_id not in blocks1:
            differences.append({
                "type": "added",
                "block_id": block_id,
                "block_type": block2.get("type"),
                "details": block2
            })
            block_changes["added"] += 1
        elif blocks1[block_id] != block2:
            differences.append({
                "type": "modified",
                "block_id": block_id,
                "before": blocks1[block_id],
                "after": block2
            })
            block_changes["modified"] += 1
        else:
            block_changes["unchanged"] += 1
    
    for block_id, block1 in blocks1.items():
        if block_id not in blocks2:
            differences.append({
                "type": "removed",
                "block_id": block_id,
                "block_type": block1.get("type"),
                "details": block1
            })
            block_changes["removed"] += 1
    
    content1 = canvas1.get("total_content", "")
    content2 = canvas2.get("total_content", "")
    token_diff = len(content2.split()) - len(content1.split())
    
    return VersionCompareResponse(
        version_1={
            "version_id": v1["version_id"],
            "version_number": v1["version_number"],
            "name": v1["name"],
            "created_at": v1["created_at"]
        },
        version_2={
            "version_id": v2["version_id"],
            "version_number": v2["version_number"],
            "name": v2["name"],
            "created_at": v2["created_at"]
        },
        differences=differences,
        token_diff=token_diff,
        block_changes=block_changes
    )


def restore_version(version_id: str, db_path: Optional[Path] = None) -> Optional[Canvas]:
    """Restore a canvas from a version."""
    version = get_version(version_id, db_path)
    
    if not version:
        return None
    
    canvas_data = version["canvas"]
    canvas_data["version"] = canvas_data.get("version", 0) + 1
    canvas_data["updated_at"] = datetime.utcnow().isoformat()
    
    return Canvas(**canvas_data)


def delete_version(version_id: str, db_path: Optional[Path] = None) -> bool:
    """Delete a version."""
    conn = get_db_connection(db_path)
    cursor = conn.cursor()
    
    cursor.execute("DELETE FROM canvas_versions WHERE id = ?", (version_id,))
    deleted = cursor.rowcount > 0
    
    conn.commit()
    conn.close()
    
    return deleted


# Block Library Functions

def add_block_to_library(
    name: str,
    block_type: str,
    content_template: str,
    description: Optional[str] = None,
    tags: Optional[List[str]] = None,
    variables: Optional[List[str]] = None,
    db_path: Optional[Path] = None
) -> Dict:
    """Add a block to the library."""
    conn = get_db_connection(db_path)
    cursor = conn.cursor()
    
    block_id = f"lib_{datetime.utcnow().timestamp()}"
    
    cursor.execute("""
        INSERT INTO block_library 
        (id, name, description, block_type, content_template, tags, variables)
        VALUES (?, ?, ?, ?, ?, ?, ?)
    """, (
        block_id,
        name,
        description,
        block_type,
        content_template,
        json.dumps(tags) if tags else None,
        json.dumps(variables) if variables else None
    ))
    
    conn.commit()
    conn.close()
    
    return {
        "id": block_id,
        "name": name,
        "block_type": block_type,
        "tags": tags or []
    }


def get_library_blocks(
    tags: Optional[List[str]] = None,
    db_path: Optional[Path] = None
) -> List[Dict]:
    """Get blocks from the library."""
    conn = get_db_connection(db_path)
    cursor = conn.cursor()
    
    if tags:
        conditions = [f"tags LIKE '%{tag}%'" for tag in tags]
        where_clause = " OR ".join(conditions)
        query = f"""
            SELECT id, name, description, block_type, content_template, 
                   tags, variables, usage_count, created_at
            FROM block_library
            WHERE {where_clause}
            ORDER BY usage_count DESC, name ASC
        """
        cursor.execute(query)
    else:
        cursor.execute("""
            SELECT id, name, description, block_type, content_template, 
                   tags, variables, usage_count, created_at
            FROM block_library
            ORDER BY usage_count DESC, name ASC
        """)
    
    rows = cursor.fetchall()
    conn.close()
    
    blocks = []
    for row in rows:
        blocks.append({
            "id": row["id"],
            "name": row["name"],
            "description": row["description"],
            "block_type": row["block_type"],
            "content_template": row["content_template"],
            "tags": json.loads(row["tags"]) if row["tags"] else [],
            "variables": json.loads(row["variables"]) if row["variables"] else [],
            "usage_count": row["usage_count"],
            "created_at": row["created_at"]
        })
    
    return blocks


def increment_block_usage(block_id: str, db_path: Optional[Path] = None) -> bool:
    """Increment the usage count of a library block."""
    conn = get_db_connection(db_path)
    cursor = conn.cursor()
    
    cursor.execute("""
        UPDATE block_library 
        SET usage_count = usage_count + 1 
        WHERE id = ?
    """, (block_id,))
    
    updated = cursor.rowcount > 0
    conn.commit()
    conn.close()
    
    return updated


def delete_library_block(block_id: str, db_path: Optional[Path] = None) -> bool:
    """Delete a block from the library."""
    conn = get_db_connection(db_path)
    cursor = conn.cursor()
    
    cursor.execute("DELETE FROM block_library WHERE id = ?", (block_id,))
    deleted = cursor.rowcount > 0
    
    conn.commit()
    conn.close()
    
    return deleted
