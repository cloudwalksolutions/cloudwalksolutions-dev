terraform {
  backend "gcs" {
    bucket = "cws-cloudwalksolutions-dev-tfstate"
    prefix = "terraform/main"
  }

  required_providers {
    cloudflare = {
      source  = "cloudflare/cloudflare"
      version = "~> 5.0"
    }
  }
}

variable "cloudflare_api_token" {
  type        = string
  sensitive   = true
  description = "org-admin's Cloudflare credential, handed to this repo as CLOUDFLARE_API_TOKEN"
}

provider "cloudflare" {
  api_token = var.cloudflare_api_token
}

data "cloudflare_accounts" "this" {}

data "cloudflare_zones" "site" {
  name = "cloudwalksolutions.dev"
}

locals {
  assets = {
    tools      = jsondecode(file("${path.module}/../tools.json"))
    installSh  = file("${path.module}/../installer/install.sh")
    installPs1 = file("${path.module}/../installer/install.ps1")
    page       = file("${path.module}/../page/index.html")
  }
}

resource "cloudflare_workers_script" "site" {
  account_id         = data.cloudflare_accounts.this.result[0].id
  script_name        = "cloudwalksolutions-dev"
  main_module        = "worker.js"
  compatibility_date = "2026-11-01"
  content = join("\n", [
    "const ASSETS = ${jsonencode(local.assets)};",
    file("${path.module}/../worker/route.js"),
    file("${path.module}/../worker/entry.js"),
  ])
}

resource "cloudflare_workers_route" "site" {
  zone_id = data.cloudflare_zones.site.result[0].id
  pattern = "cloudwalksolutions.dev/*"
  script  = cloudflare_workers_script.site.script_name
}
