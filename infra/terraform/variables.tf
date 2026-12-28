variable "project_id" {
  description = "Google Cloud project that holds only this service."
  type        = string
}

variable "region" {
  description = "Cloud Run region. Tier-1 regions get the larger free allowance."
  type        = string
  default     = "us-central1"
}

variable "billing_account" {
  description = "Billing account ID, for the budget. Supplied from a private tfvars file, never committed."
  type        = string
  sensitive   = true
}

variable "monthly_budget_usd" {
  description = "Monthly budget. Alerts at 50%, 90% and 100%; the spend cap acts at 100%."
  type        = number
  default     = 5
}

variable "github_repository" {
  description = "owner/name of the only repository allowed to deploy."
  type        = string
}

variable "image" {
  description = "Container image to run. CI passes the digest of the image it just built."
  type        = string
}

variable "max_instances" {
  description = "Hard ceiling on Cloud Run instances: the main guard against a runaway bill."
  type        = number
  default     = 3
}
