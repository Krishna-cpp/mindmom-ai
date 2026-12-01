"""python -m safety.train -> artifacts/v<ver>/safety.joblib (synthetic corpus; never reads tests/redteam)."""
import json

from safety.classifier import train

if __name__ == "__main__":
    print(json.dumps(train(), indent=2, ensure_ascii=False))
