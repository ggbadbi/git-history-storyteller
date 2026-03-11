# backend/test_pydriller.py
# Temporary test file - delete after Stage 5 is verified

from services.pydriller_service import extract_repo_data

print("Starting extraction... (takes 30-60 seconds)")

result = extract_repo_data('https://github.com/pallets/flask')

print("repo_name:", result.repo_name)
print("total_commits:", result.total_commits)
print("contributors:", len(result.contributors))
print("tags:", len(result.tags))
print("first_commit:", result.commits[0].timestamp)
print("last_commit:", result.commits[-1].timestamp)

print("STATUS:", result.status)