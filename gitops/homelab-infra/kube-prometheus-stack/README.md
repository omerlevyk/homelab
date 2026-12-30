# kube-prometheus-stack

This ArgoCD application installs Prometheus and Grafana into the `obs` namespace from the official `prometheus-community/kube-prometheus-stack` Helm chart.

## Scope
- Prometheus
- Grafana
- Prometheus Operator
- kube-state-metrics
- node-exporter

## Intentional exclusions for this homelab baseline
- `Alertmanager` disabled for now
- `kubeEtcd`, `kubeControllerManager`, `kubeScheduler`, and `kubeProxy` scrapes disabled to avoid noisy single-node k3s failures

## Private access
- Grafana: `https://grafana.omerlevy03.com`
- Prometheus: `https://prometheus.omerlevy03.com`

Both are behind the Cloudflare Access login (`homelab-private`).

## Grafana login
The chart creates the Grafana admin secret in-cluster. After sync, retrieve it with:

```bash
kubectl -n obs get secret obs-grafana -o jsonpath='{.data.admin-password}' | base64 -d; echo
```

The secret is only used on Grafana's first start; after that the password lives in the Grafana database on
the PVC. If the secret value does not work, reset the `admin` password (prompted, not echoed):

```bash
kubectl -n obs exec -it sts/obs-grafana -c grafana -- sh -c 'read -s -p "New password: " p; echo; printf "%s" "$p" | grafana cli admin reset-admin-password --password-from-stdin'
```

## Extra scrape targets
- cloudflared: `PodMonitor` in `gitops/homelab-infra/cloudflared/templates/podmonitor.yaml` (port `metrics`, `:2000`).
- ArgoCD: `PodMonitor` in `gitops/clusters/argocd/podmonitor.yaml` (port `metrics` of every ArgoCD pod that has one).
- Traefik (k3s built-in, `kube-system`): `PodMonitor` in `gitops/homelab-infra/traefik-dashboard/templates/podmonitor.yaml` (`:9100`).
- n8n: `PodMonitor` in `gitops/homelab-apps/n8n/templates/podmonitor.yaml` (`N8N_METRICS=true`, port `http`).
- Uptime Kuma: `ServiceMonitor` in `gitops/homelab-infra/uptime-kuma/templates/servicemonitor.yaml`. `/metrics`
  needs basic auth; it reuses the Kuma admin login in the `autokuma-credentials` Secret (no API keys in Kuma,
  otherwise Kuma expects an API key instead).

Monitors need the label `release: obs` to be picked up.
