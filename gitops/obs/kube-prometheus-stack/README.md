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
