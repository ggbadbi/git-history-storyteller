# backend/services/analysis/nlp_analyzer.py
# Uses spaCy NLP to extract structured entities from commit messages.
# Finds: technology names, component names, version references, issue numbers.
# Enriches the narrative with specific technical context.

import re
from collections import Counter
from models.schemas import CommitData
from utils.logger import get_logger

logger = get_logger(__name__)

# Lazy-load spaCy to avoid slow startup
_nlp = None

def _get_nlp():
    global _nlp
    if _nlp is None:
        import spacy
        try:
            _nlp = spacy.load("en_core_web_sm")
            logger.info("spaCy model loaded")
        except OSError:
            logger.warning("spaCy model not found, using basic NLP")
            _nlp = None
    return _nlp

# Technology keywords to detect in commit messages
TECH_KEYWORDS = [
    "redis", "postgres", "postgresql", "mysql", "sqlite", "mongodb",
    "docker", "kubernetes", "react", "vue", "angular", "fastapi",
    "flask", "django", "express", "nginx", "redis", "celery",
    "aws", "gcp", "azure", "s3", "lambda", "graphql", "rest",
    "jwt", "oauth", "ssl", "tls", "webpack", "vite", "typescript",
]

ISSUE_PATTERN = re.compile(r"#(\d+)", re.I)
VERSION_PATTERN = re.compile(r"\bv?\d+\.\d+(\.\d+)?\b")


def analyze_commit_messages(commits: list[CommitData]) -> dict:
    """
    Runs NLP analysis on all commit messages.

    Args:
        commits: Full commit list
    Returns:
        Dict with extracted insights:
        - top_technologies: most mentioned tech names
        - issue_references: issue/PR numbers referenced
        - version_mentions: version numbers mentioned
        - top_verbs: most common action words
        - keywords_over_time: tech mentions by phase
    """
    logger.info(f"Running NLP analysis on {len(commits)} commit messages...")

    messages = [c.message for c in commits if c.message]

    tech_counter = Counter()
    issue_refs = []
    version_refs = []
    verbs = Counter()

    nlp = _get_nlp()

    for i, commit in enumerate(commits):
        msg = commit.message.lower()

        # Technology detection
        for tech in TECH_KEYWORDS:
            if tech in msg:
                tech_counter[tech] += 1

        # Issue references (#123)
        for match in ISSUE_PATTERN.findall(commit.message):
            issue_refs.append(int(match))

        # Version mentions
        for match in VERSION_PATTERN.findall(commit.message):
            version_refs.append(match)

        # Verb extraction with spaCy (on first 500 commits for performance)
        if nlp and i < 500:
            try:
                doc = nlp(commit.message[:200])
                for token in doc:
                    if token.pos_ == "VERB" and token.is_alpha and not token.is_stop:
                        verbs[token.lemma_.lower()] += 1
            except Exception:
                pass

    result = {
        "top_technologies": [
            {"name": tech, "count": count}
            for tech, count in tech_counter.most_common(10)
        ],
        "issue_references_count": len(set(issue_refs)),
        "unique_versions_mentioned": len(set(version_refs)),
        "top_verbs": [
            {"verb": verb, "count": count}
            for verb, count in verbs.most_common(10)
        ],
        "total_messages_analyzed": len(messages),
    }

    logger.info(
        f"NLP complete: {len(tech_counter)} technologies found, "
        f"{len(set(issue_refs))} unique issues referenced"
    )
    return result