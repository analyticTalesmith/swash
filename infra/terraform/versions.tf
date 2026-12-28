terraform {
  required_version = ">= 1.9"
  required_providers {
    google = {
      source  = "hashicorp/google"
      version = "~> 8.0"
    }
  }

  # State lives in a private bucket that is never named in this repository.
  # Initialise with: terraform init -backend-config=backend.hcl  (backend.hcl is git-ignored)
  backend "gcs" {}
}

provider "google" {
  project = var.project_id
  region  = var.region
}
