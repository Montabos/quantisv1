"""
Structure analysis caching.

Caches LLM analysis results to avoid redundant API calls.
"""

import hashlib
import json
import time
import logging
from typing import Dict, Any, Optional
from pathlib import Path

logger = logging.getLogger(__name__)


class StructureCache:
    """Cache for structure analysis results."""
    
    def __init__(self, cache_dir: Optional[str] = None, ttl: int = 86400):
        """
        Initialize cache.
        
        Args:
            cache_dir: Directory for cache files. Defaults to .cache/ in project root
            ttl: Time-to-live in seconds (default: 24 hours)
        """
        if cache_dir is None:
            project_root = Path(__file__).parent.parent.parent
            cache_dir = project_root / ".cache"
        
        self.cache_dir = Path(cache_dir)
        self.cache_dir.mkdir(exist_ok=True)
        self.ttl = ttl
        
        # In-memory cache for faster access
        self._memory_cache: Dict[str, Dict[str, Any]] = {}
        
        # Statistics
        self.hits = 0
        self.misses = 0
    
    def _generate_key(self, structure_metadata: Dict[str, Any], variable_list_version: str = "1.0") -> str:
        """
        Generate cache key from structure metadata.
        
        Args:
            structure_metadata: Structure metadata from pandas extractor
            variable_list_version: Version of variable list (for invalidation)
            
        Returns:
            Cache key (hash)
        """
        # Create hashable representation
        key_data = {
            "structure": structure_metadata,
            "variable_version": variable_list_version
        }
        key_str = json.dumps(key_data, sort_keys=True)
        return hashlib.sha256(key_str.encode()).hexdigest()
    
    def get(self, structure_metadata: Dict[str, Any], variable_list_version: str = "1.0") -> Optional[Dict[str, Any]]:
        """
        Get cached analysis result.
        
        Args:
            structure_metadata: Structure metadata
            variable_list_version: Variable list version
            
        Returns:
            Cached result if found and not expired, None otherwise
        """
        cache_key = self._generate_key(structure_metadata, variable_list_version)
        
        # Check memory cache first
        if cache_key in self._memory_cache:
            cached = self._memory_cache[cache_key]
            if self._is_valid(cached):
                self.hits += 1
                logger.debug(f"Cache hit (memory): {cache_key[:8]}...")
                return cached["data"]
            else:
                # Expired, remove from memory
                del self._memory_cache[cache_key]
        
        # Check file cache
        cache_file = self.cache_dir / f"{cache_key}.json"
        if cache_file.exists():
            try:
                with open(cache_file, 'r', encoding='utf-8') as f:
                    cached = json.load(f)
                
                if self._is_valid(cached):
                    # Load into memory cache
                    self._memory_cache[cache_key] = cached
                    self.hits += 1
                    logger.debug(f"Cache hit (file): {cache_key[:8]}...")
                    return cached["data"]
                else:
                    # Expired, delete file
                    cache_file.unlink()
                    self.misses += 1
                    return None
            except Exception as e:
                logger.warning(f"Error reading cache file: {e}")
                self.misses += 1
                return None
        
        self.misses += 1
        return None
    
    def set(
        self,
        structure_metadata: Dict[str, Any],
        analysis_result: Dict[str, Any],
        variable_list_version: str = "1.0"
    ):
        """
        Cache analysis result.
        
        Args:
            structure_metadata: Structure metadata
            analysis_result: Analysis result to cache
            variable_list_version: Variable list version
        """
        cache_key = self._generate_key(structure_metadata, variable_list_version)
        
        cached_data = {
            "data": analysis_result,
            "timestamp": time.time(),
            "ttl": self.ttl
        }
        
        # Store in memory cache
        self._memory_cache[cache_key] = cached_data
        
        # Store in file cache
        cache_file = self.cache_dir / f"{cache_key}.json"
        try:
            with open(cache_file, 'w', encoding='utf-8') as f:
                json.dump(cached_data, f, indent=2)
            logger.debug(f"Cached analysis: {cache_key[:8]}...")
        except Exception as e:
            logger.warning(f"Error writing cache file: {e}")
    
    def _is_valid(self, cached: Dict[str, Any]) -> bool:
        """Check if cached entry is still valid."""
        timestamp = cached.get("timestamp", 0)
        ttl = cached.get("ttl", self.ttl)
        age = time.time() - timestamp
        return age < ttl
    
    def clear(self):
        """Clear all cache entries."""
        self._memory_cache.clear()
        
        # Delete cache files
        for cache_file in self.cache_dir.glob("*.json"):
            try:
                cache_file.unlink()
            except Exception as e:
                logger.warning(f"Error deleting cache file {cache_file}: {e}")
        
        logger.info("Cache cleared")
    
    def get_stats(self) -> Dict[str, Any]:
        """Get cache statistics."""
        total = self.hits + self.misses
        hit_rate = (self.hits / total * 100) if total > 0 else 0
        
        return {
            "hits": self.hits,
            "misses": self.misses,
            "hit_rate": hit_rate,
            "memory_cache_size": len(self._memory_cache),
            "file_cache_size": len(list(self.cache_dir.glob("*.json")))
        }


# Singleton instance
_cache: Optional[StructureCache] = None


def get_cache(**kwargs) -> StructureCache:
    """Get singleton cache instance."""
    global _cache
    if _cache is None:
        _cache = StructureCache(**kwargs)
    return _cache
