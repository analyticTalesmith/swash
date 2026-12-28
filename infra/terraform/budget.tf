data "google_project" "this" {}

# Budget alerts go to a Pub/Sub topic. The spend-cap handler (next step, see docs/adr/0005) listens
# here and stops the service at 100%, so a bill can't run past the budget while nobody is watching.
resource "google_pubsub_topic" "budget" {
  name       = "swash-budget"
  depends_on = [google_project_service.enabled]
}

resource "google_billing_budget" "monthly" {
  billing_account = var.billing_account
  display_name    = "swash monthly"

  budget_filter {
    projects = ["projects/${data.google_project.this.number}"]
  }

  amount {
    specified_amount {
      currency_code = "USD"
      units         = tostring(var.monthly_budget_usd)
    }
  }

  threshold_rules {
    threshold_percent = 0.5
  }
  threshold_rules {
    threshold_percent = 0.9
  }
  threshold_rules {
    threshold_percent = 1.0
  }

  all_updates_rule {
    pubsub_topic   = google_pubsub_topic.budget.id
    schema_version = "1.0"
  }
}
