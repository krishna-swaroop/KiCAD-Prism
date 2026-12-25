"""Deployment schemes, provider tables, sizing presets, and input validators."""

from __future__ import annotations

import re
from dataclasses import dataclass

HTTP_01 = "http-01"
DNS_01 = "dns-01"
INTERNAL_CA = "internal-ca"
EXTERNAL_PROXY = "external-proxy"
PLAIN_HTTP = "plain-http"
TAILSCALE = "tailscale"


@dataclass(frozen=True)
class Scheme:
    key: str
    label: str
    description: str
    runs_caddy: bool
    needs_dns_provider: bool
    needs_certificates: bool


SCHEMES: dict[str, Scheme] = {
    HTTP_01: Scheme(
        HTTP_01,
        "Public ACME over HTTP-01",
        "internet-reachable host, ports 80 and 443 open",
        runs_caddy=True,
        needs_dns_provider=False,
        needs_certificates=False,
    ),
    DNS_01: Scheme(
        DNS_01,
        "Public ACME over DNS-01",
        "internal-only host, publicly trusted certificate",
        runs_caddy=True,
        needs_dns_provider=True,
        needs_certificates=False,
    ),
    INTERNAL_CA: Scheme(
        INTERNAL_CA,
        "Internal CA / own certificate",
        "you provide prism.crt and prism.key",
        runs_caddy=True,
        needs_dns_provider=False,
        needs_certificates=True,
    ),
    EXTERNAL_PROXY: Scheme(
        EXTERNAL_PROXY,
        "Existing reverse proxy",
        "nginx, Traefik, or a load balancer terminates TLS",
        runs_caddy=False,
        needs_dns_provider=False,
        needs_certificates=False,
    ),
    TAILSCALE: Scheme(
        TAILSCALE,
        "Tailscale (MagicDNS + Serve)",
        "reachable on your tailnet only; certificate handled for you",
        runs_caddy=False,
        needs_dns_provider=False,
        needs_certificates=False,
    ),
    PLAIN_HTTP: Scheme(
        PLAIN_HTTP,
        "Plain HTTP (no TLS)",
        "evaluation only; the KiCad remote panel is unsupported",
        runs_caddy=False,
        needs_dns_provider=False,
        needs_certificates=False,
    ),
}

# Plain HTTP sits last: it is the only option that is not a way to run Prism
# properly, and it should not be the one a hurried operator lands on first.
SCHEME_ORDER = [TAILSCALE, DNS_01, HTTP_01, INTERNAL_CA, EXTERNAL_PROXY, PLAIN_HTTP]


@dataclass(frozen=True)
class CompanionVar:
    """A second setting a provider needs before it can answer a challenge.

    Only Cloudflare and deSEC authenticate with a single token. The rest need an
    access key beside a secret, or a tenant beside a client. These used to be
    mentioned in a hint and never collected, so the interview finished, preflight
    passed, and issuance failed on the first attempt with a provider error.
    """

    key: str
    label: str
    hint: str
    example: str
    secret: bool = False


@dataclass(frozen=True)
class DnsProvider:
    key: str
    label: str
    module: str
    directive: str
    env_var: str
    credential_label: str
    credential_hint: str
    credential_example: str
    credential_docs: str
    companions: tuple[CompanionVar, ...] = ()


# The directive body is what goes inside the `tls { dns ... }` block. Providers
# read their own environment variables; see https://github.com/caddy-dns.
DNS_PROVIDERS: dict[str, DnsProvider] = {
    "cloudflare": DnsProvider(
        "cloudflare",
        "Cloudflare",
        "github.com/caddy-dns/cloudflare",
        "dns cloudflare {env.CLOUDFLARE_API_TOKEN}",
        "CLOUDFLARE_API_TOKEN",
        "Cloudflare API token",
        "Scoped token with Zone / DNS / Edit on this zone. Not the Global API Key.",
        "cfut_xxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx",
        "https://dash.cloudflare.com/profile/api-tokens",
    ),
    "route53": DnsProvider(
        "route53",
        "AWS Route 53",
        "github.com/caddy-dns/route53",
        "dns route53",
        "AWS_SECRET_ACCESS_KEY",
        "AWS secret access key",
        "The secret half of an access key pair for a user with Route 53 change rights.",
        "wJalrXUtnFEMI/K7MDENG/bPxRfiCYEXAMPLEKEY",
        "https://docs.aws.amazon.com/IAM/latest/UserGuide/id_credentials_access-keys.html",
        companions=(
            CompanionVar(
                "AWS_ACCESS_KEY_ID",
                "AWS access key ID",
                "The public half of the same key pair.",
                "AKIAIOSFODNN7EXAMPLE",
            ),
            CompanionVar(
                "AWS_REGION",
                "AWS region",
                "Any region the credentials are valid in; Route 53 itself is global.",
                "us-east-1",
            ),
        ),
    ),
    "digitalocean": DnsProvider(
        "digitalocean",
        "DigitalOcean",
        "github.com/caddy-dns/digitalocean",
        "dns digitalocean {env.DO_AUTH_TOKEN}",
        "DO_AUTH_TOKEN",
        "DigitalOcean API token",
        "Personal access token with write scope.",
        "dop_v1_xxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx",
        "https://cloud.digitalocean.com/account/api/tokens",
    ),
    "googleclouddns": DnsProvider(
        "googleclouddns",
        "Google Cloud DNS",
        "github.com/caddy-dns/googleclouddns",
        "dns googleclouddns {\n"
        "\tgcp_project {env.GCE_PROJECT}\n"
        "\tgcp_application_default {env.GOOGLE_APPLICATION_CREDENTIALS}\n"
        "}",
        "GCE_PROJECT",
        "Google Cloud project ID",
        "The project that owns the managed zone.",
        "my-gcp-project-123456",
        "https://console.cloud.google.com/net-services/dns",
        companions=(
            CompanionVar(
                "GOOGLE_APPLICATION_CREDENTIALS",
                "Service account key path",
                "Path to the JSON key inside the Caddy container. Mount it yourself; "
                "the installer does not copy files into the image.",
                "/etc/caddy/gcp-dns.json",
            ),
        ),
    ),
    "azure": DnsProvider(
        "azure",
        "Azure DNS",
        "github.com/caddy-dns/azure",
        "dns azure {\n"
        "\ttenant_id {env.AZURE_TENANT_ID}\n"
        "\tclient_id {env.AZURE_CLIENT_ID}\n"
        "\tclient_secret {env.AZURE_CLIENT_SECRET}\n"
        "\tsubscription_id {env.AZURE_SUBSCRIPTION_ID}\n"
        "\tresource_group_name {env.AZURE_RESOURCE_GROUP_NAME}\n"
        "}",
        "AZURE_CLIENT_SECRET",
        "Azure client secret",
        "The secret for an app registration with DNS Zone Contributor on this zone.",
        "Abc8Q~xxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx",
        "https://portal.azure.com",
        companions=(
            CompanionVar("AZURE_TENANT_ID", "Azure tenant ID", "The directory the app registration lives in.",
                         "72f988bf-86f1-41af-91ab-2d7cd011db47"),
            CompanionVar("AZURE_CLIENT_ID", "Azure client ID", "The app registration's application ID.",
                         "a1b2c3d4-5678-90ab-cdef-1234567890ab"),
            CompanionVar("AZURE_SUBSCRIPTION_ID", "Azure subscription ID", "The subscription holding the DNS zone.",
                         "00000000-1111-2222-3333-444444444444"),
            CompanionVar("AZURE_RESOURCE_GROUP_NAME", "Azure resource group", "The resource group holding the DNS zone.",
                         "rg-dns-prod"),
        ),
    ),
    "desec": DnsProvider(
        "desec",
        "deSEC",
        "github.com/caddy-dns/desec",
        "dns desec {env.DESEC_TOKEN}",
        "DESEC_TOKEN",
        "deSEC API token",
        "Token scoped to the delegation zone.",
        "xxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx",
        "https://desec.io/tokens",
    ),
}

PROVIDER_ORDER = ["cloudflare", "route53", "azure", "googleclouddns", "digitalocean", "desec"]


@dataclass(frozen=True)
class Sizing:
    key: str
    label: str
    description: str
    values: dict[str, str]


GIB = 1024**3
# Backend defaults the memory presets are derived from. test_prism_deploy reads
# the backend sources and fails if these drift.
#: Largest default per-stage heap cap passed to prism-kicad (the board stage,
#: backend/app/core/design_bundle_config.py).
BUNDLE_LARGEST_STAGE_CAP_BYTES = 6 * GIB
#: The Linux backstop's overhead over a stage cap (cli-spec.md §7.4).
BUNDLE_BACKSTOP_OVERHEAD_BYTES = GIB + GIB // 4
#: PRISM_DESIGN_BUNDLE_MEMORY_BUDGET_BYTES when unset.
BUNDLE_DEFAULT_MEMORY_BUDGET_BYTES = 8 * GIB
#: backend/app/core/worker_memory.py: the default worker budget's floor (the
#: heaviest job kind must fit) and the unit it is rounded down to.
WORKER_MIN_BUDGET_MIB = 4096
WORKER_MEMORY_UNIT_MIB = 256


def bundle_memory_budget_bytes(concurrency: int) -> int:
    """The PRISM_DESIGN_BUNDLE_MEMORY_BUDGET_BYTES for this many bundle builds.

    The backend refuses to start when CONCURRENCY x (largest stage cap +
    1.25 GiB) exceeds the budget (.env.example,
    https://krishna-swaroop.github.io/KiCAD-Prism/admin/configuration/). This is
    the smallest budget that passes, and never below the backend's own default.
    """
    needed = concurrency * (BUNDLE_LARGEST_STAGE_CAP_BYTES + BUNDLE_BACKSTOP_OVERHEAD_BYTES)
    return max(BUNDLE_DEFAULT_MEMORY_BUDGET_BYTES, needed)


def worker_memory_budget_mib(worker_memory_limit: str) -> int:
    """PRISM_WORKER_MEMORY_BUDGET_MIB: half the prism-worker container.

    The same derivation as the backend's default, which also clamps to 8 GiB,
    so a larger container only gets its half when the value is written out.
    """
    half = int(worker_memory_limit.removesuffix("g")) * 1024 // 2
    return max(WORKER_MIN_BUDGET_MIB, half // WORKER_MEMORY_UNIT_MIB * WORKER_MEMORY_UNIT_MIB)


def _with_derived(values: dict[str, str]) -> dict[str, str]:
    """Add the memory budgets that follow from a preset's limits and concurrency."""
    budget = worker_memory_budget_mib(values["PRISM_WORKER_MEMORY_LIMIT"])
    bundles = int(values["PRISM_DESIGN_BUNDLE_CONCURRENCY"])
    return {
        **values,
        "PRISM_WORKER_MEMORY_BUDGET_MIB": str(budget),
        "PRISM_DESIGN_BUNDLE_MEMORY_BUDGET_BYTES": str(bundle_memory_budget_bytes(bundles)),
    }


SIZINGS: dict[str, Sizing] = {
    "evaluation": Sizing(
        "evaluation",
        "Private evaluation",
        "4 vCPU, 16 GB",
        _with_derived({
            "UVICORN_WORKERS": "1",
            "PRISM_WORKER_CONCURRENCY": "2",
            "CATALOG_WORKER_CONCURRENCY": "1",
            "PRISM_DESIGN_BUNDLE_CONCURRENCY": "1",
            "PRISM_BACKEND_CPU_LIMIT": "1.0",
            "PRISM_BACKEND_MEMORY_LIMIT": "2g",
            "PRISM_WORKER_CPU_LIMIT": "2.0",
            "PRISM_WORKER_MEMORY_LIMIT": "6g",
            "CATALOG_WORKER_CPU_LIMIT": "2.0",
            "CATALOG_WORKER_MEMORY_LIMIT": "4g",
        }),
    ),
    "small-team": Sizing(
        "small-team",
        "Small team",
        "8 vCPU, 32 GB",
        _with_derived({
            "UVICORN_WORKERS": "2",
            "PRISM_WORKER_CONCURRENCY": "4",
            "CATALOG_WORKER_CONCURRENCY": "2",
            "PRISM_DESIGN_BUNDLE_CONCURRENCY": "1",
            "PRISM_BACKEND_CPU_LIMIT": "2.0",
            "PRISM_BACKEND_MEMORY_LIMIT": "4g",
            "PRISM_WORKER_CPU_LIMIT": "6.0",
            "PRISM_WORKER_MEMORY_LIMIT": "12g",
            "CATALOG_WORKER_CPU_LIMIT": "4.0",
            "CATALOG_WORKER_MEMORY_LIMIT": "8g",
        }),
    ),
    "large": Sizing(
        "large",
        "Larger installation",
        "16 vCPU, 64 GB",
        _with_derived({
            "UVICORN_WORKERS": "4",
            "PRISM_WORKER_CONCURRENCY": "8",
            "CATALOG_WORKER_CONCURRENCY": "3",
            # Two builds need a 14.5 GiB bundle budget; only the 24 GiB worker
            # has that beside its other heavy jobs.
            "PRISM_DESIGN_BUNDLE_CONCURRENCY": "2",
            "PRISM_BACKEND_CPU_LIMIT": "4.0",
            "PRISM_BACKEND_MEMORY_LIMIT": "8g",
            "PRISM_WORKER_CPU_LIMIT": "10.0",
            "PRISM_WORKER_MEMORY_LIMIT": "24g",
            "CATALOG_WORKER_CPU_LIMIT": "6.0",
            "CATALOG_WORKER_MEMORY_LIMIT": "16g",
        }),
    ),
}

SIZING_ORDER = ["evaluation", "small-team", "large"]

STAGING_ACME = "https://acme-staging-v02.api.letsencrypt.org/directory"

_HOSTNAME = re.compile(r"^(?=.{1,253}$)(?!-)[A-Za-z0-9-]{1,63}(?<!-)(\.(?!-)[A-Za-z0-9-]{1,63}(?<!-))+$")


def validate_host_or_local(value: str) -> str | None:
    """Like validate_hostname, but also accepts localhost and bare IPs.

    Plain-HTTP evaluation commonly runs on localhost or a short LAN name, and
    neither is a fully qualified domain name.
    """
    import ipaddress

    if value.startswith(("http://", "https://")):
        return "Enter a bare hostname, without a scheme."
    if "/" in value:
        return "Enter a bare hostname, without a path."
    if ":" in value:
        return "Enter the hostname only; the port is asked for separately."
    if value == "localhost":
        return None
    try:
        ipaddress.ip_address(value)
    except ValueError:
        pass
    else:
        return None
    if not _HOSTNAME.match(value) and not value.replace("-", "").isalnum():
        return "Enter a hostname, an IP address, or localhost."
    return None


def validate_hostname(value: str) -> str | None:
    if value.startswith(("http://", "https://")):
        return "Enter a bare hostname, without a scheme."
    if "/" in value or ":" in value:
        return "Enter a bare hostname, without a path or port."
    if not _HOSTNAME.match(value):
        return "Enter a fully qualified domain name, for example prism.example.com."
    return None


def validate_issuer(value: str) -> str | None:
    if not value.startswith("https://"):
        # The backend rejects a non-HTTPS issuer at startup; catch it here instead.
        return "The OIDC issuer must use https://."
    if value.endswith("/"):
        return "Drop the trailing slash; discovery appends its own path."
    return None


def validate_emails(value: str) -> str | None:
    for entry in value.split(","):
        candidate = entry.strip()
        if not candidate:
            return "Remove the empty entry from the comma-separated list."
        if "@" not in candidate or candidate.startswith("@") or candidate.endswith("@"):
            return f"'{candidate}' is not an email address."
    return None


def validate_port(value: str) -> str | None:
    if not value.isdigit() or not 1 <= int(value) <= 65535:
        return "Enter a port between 1 and 65535."
    return None


def validate_session_secret(value: str) -> str | None:
    """Mirror the backend's own rules so a bad value fails here, not at startup."""
    if len(value) < 32:
        return "Must be at least 32 characters."
    if len(set(value)) < 8:
        return "Must contain at least 8 distinct characters."
    return None


def validate_resolver(value: str) -> str | None:
    """Accept an IPv4 or IPv6 literal. A hostname here cannot be resolved yet."""
    import ipaddress

    try:
        ipaddress.ip_address(value)
    except ValueError:
        return "Enter an IP address, not a hostname. Docker needs a literal here."
    return None


def validate_magicdns(value: str) -> str | None:
    """A MagicDNS name: <node>.<tailnet>.ts.net.

    Tailscale issues certificates only for MagicDNS names, so the hostname is
    not a free choice here the way it is for the other schemes.
    """
    if value.startswith(("http://", "https://")):
        return "Enter the bare MagicDNS name, without a scheme."
    if not value.endswith(".ts.net"):
        return "MagicDNS names end in .ts.net; find yours on the DNS page of the admin console."
    if len(value.split(".")) < 4:
        return "Expected <node>.<tailnet>.ts.net, for example prism.tail1a2b3c.ts.net."
    if not _HOSTNAME.match(value):
        return "That is not a valid hostname."
    return None


def validate_tailscale_authkey(value: str) -> str | None:
    if not value.startswith("tskey-"):
        return "Tailscale auth keys start with 'tskey-'. Generate one under Settings / Keys."
    if value.startswith("tskey-client-"):
        return "That is an OAuth client secret. Generate an auth key instead."
    return None
