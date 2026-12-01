# MindMom: top-level tasks. On Windows without GNU make, use mingw32-make or run the commands directly.
.PHONY: setup db ml web dev test eval redteam demo

setup:
	pnpm install
	cd services/ml && $(MAKE) setup

db:            ## Docker-free Postgres on :54329 (leave running)
	pnpm --filter web localdb

schema:
	pnpm --filter web exec prisma db push
	pnpm --filter web exec prisma db execute --file prisma/sql/audit_append_only.sql --schema prisma/schema.prisma

ml:            ## ML service on :8000
	cd services/ml && $(MAKE) serve

web:           ## web app on :3000
	pnpm dev

test:
	pnpm --filter web test
	cd services/ml && $(MAKE) test

eval:          ## regenerate services/ml/reports and apps/web/data/demo
	cd services/ml && $(MAKE) all

redteam:
	pnpm --filter web redteam

demo:          ## reset demo data and seed cohort + Ananya/Meera/Lakshmi
	pnpm --filter web demo:reset
