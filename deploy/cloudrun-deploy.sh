#!/usr/bin/env bash
set -euo pipefail

# One-command Google Cloud Run + BigQuery deployment for Opusgen (Startup Buildathon India 2026)
# Usage:
#   export GCP_PROJECT_ID="your-gcp-project-id"
#   export GEMINI_API_KEY="your-gemini-api-key"
#   bash deploy/cloudrun-deploy.sh

PROJECT_ID="${GCP_PROJECT_ID:?Set GCP_PROJECT_ID first}"
REGION="${GCP_REGION:-asia-south1}"
SERVICE_NAME="${SERVICE_NAME:-opusgen-web}"

echo "1. Enabling required Google Cloud services on ${PROJECT_ID}..."
gcloud services enable \
  run.googleapis.com \
  cloudbuild.googleapis.com \
  bigquery.googleapis.com \
  generativelanguage.googleapis.com \
  --project="${PROJECT_ID}"

echo "2. Creating BigQuery dataset & agent_events wide table..."
bq --project_id="${PROJECT_ID}" query --use_legacy_sql=false < deploy/bigquery-schema.sql

echo "3. Building and deploying to Google Cloud Run (${REGION})..."
gcloud run deploy "${SERVICE_NAME}" \
  --source . \
  --project="${PROJECT_ID}" \
  --region="${REGION}" \
  --allow-unauthenticated \
  --memory=1Gi \
  --cpu=1 \
  --timeout=300 \
  --set-env-vars="GCP_PROJECT_ID=${PROJECT_ID},BIGQUERY_DATASET=opusgen_analytics,BIGQUERY_TABLE=agent_events,GEMINI_API_KEY=${GEMINI_API_KEY:?Set GEMINI_API_KEY first}"

echo "Deployment complete!"
