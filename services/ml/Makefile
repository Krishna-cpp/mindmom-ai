# MindMom ML service. Works in Git Bash on Windows (use `mingw32-make` or `make`) and on Linux/macOS.
# Every target has a `python -m ...` equivalent, listed in README.md.

ifeq ($(OS),Windows_NT)
PY := .venv/Scripts/python.exe
else
PY := .venv/bin/python
endif
export PYTHONIOENCODING := utf-8

.PHONY: setup synth train eval personas serve test all clean

setup:
	python -m venv .venv
	$(PY) -m pip install --upgrade pip
	$(PY) -m pip install -r requirements.txt

synth:
	$(PY) -m synth

train:
	$(PY) -m models.train
	$(PY) -m safety.train

eval:
	$(PY) -m eval.run
	$(PY) -m personas.build
	$(PY) -m personas.demo_exports

personas:
	$(PY) -m personas.build
	$(PY) -m personas.demo_exports

serve:
	$(PY) -m uvicorn api.main:app --port 8000

test:
	$(PY) -m pytest

all: synth train eval test

clean:
	rm -rf data artifacts/v*/*.joblib reports/*.png reports/*.html reports/*.md reports/metrics.json
