# backend/services/analysis/graph_analyzer.py
# Uses NetworkX to model co-change pairs as a graph.
# Finds clusters of tightly coupled files and computes centrality.
# Most academically impressive analysis in the project.

import networkx as nx
from models.schemas import CoChangePair
from utils.logger import get_logger

logger = get_logger(__name__)


def analyze_coupling_graph(co_change_pairs: list[CoChangePair]) -> dict:
    """
    Builds a file coupling graph from co-change pairs and computes
    graph metrics: clusters, central files, isolated modules.

    Args:
        co_change_pairs: Output from cochange_detector
    Returns:
        Dict with graph insights:
        - clusters: groups of tightly coupled files
        - central_files: most connected files (high betweenness centrality)
        - isolated_files: files with no coupling
        - graph_density: overall coupling density
        - total_nodes: number of files in graph
        - total_edges: number of coupling relationships
    """
    if not co_change_pairs:
        logger.info("No co-change pairs, skipping graph analysis")
        return _empty_result()

    logger.info(f"Building coupling graph from {len(co_change_pairs)} pairs...")

    # Build undirected weighted graph
    G = nx.Graph()

    for pair in co_change_pairs:
        G.add_edge(
            pair.file_a,
            pair.file_b,
            weight=pair.co_change_count,
            coupling=pair.coupling_degree,
        )

    total_nodes = G.number_of_nodes()
    total_edges = G.number_of_edges()
    logger.info(f"Graph: {total_nodes} files, {total_edges} coupling edges")

    # ── Find connected clusters ───────────────────────────────────────────────
    components = list(nx.connected_components(G))
    clusters = []
    for i, component in enumerate(
        sorted(components, key=len, reverse=True)[:5]  # Top 5 clusters
    ):
        subgraph = G.subgraph(component)
        clusters.append({
            "cluster_id": i + 1,
            "files": sorted(list(component)),
            "file_count": len(component),
            "internal_edges": subgraph.number_of_edges(),
            "description": f"Cluster of {len(component)} tightly coupled files",
        })

    # ── Compute betweenness centrality ────────────────────────────────────────
    # Files with high centrality = architectural bottlenecks
    try:
        centrality = nx.betweenness_centrality(G, weight="weight")
        central_files = sorted(
            centrality.items(), key=lambda x: x[1], reverse=True
        )[:10]
        central_files = [
            {"file": f, "centrality_score": round(score, 4)}
            for f, score in central_files
            if score > 0
        ]
    except Exception as e:
        logger.warning(f"Centrality computation failed: {e}")
        central_files = []

    # ── Graph density ─────────────────────────────────────────────────────────
    density = nx.density(G) if total_nodes > 1 else 0.0

    result = {
        "clusters": clusters,
        "central_files": central_files,
        "graph_density": round(density, 4),
        "total_nodes": total_nodes,
        "total_edges": total_edges,
        "cluster_count": len(components),
        "largest_cluster_size": len(components[0]) if components else 0,
    }

    logger.info(
        f"Graph analysis complete: {len(components)} clusters, "
        f"density={density:.4f}"
    )
    return result


def _empty_result() -> dict:
    return {
        "clusters": [],
        "central_files": [],
        "graph_density": 0.0,
        "total_nodes": 0,
        "total_edges": 0,
        "cluster_count": 0,
        "largest_cluster_size": 0,
    }