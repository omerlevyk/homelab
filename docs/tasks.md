# Homelab Tasks

Date created: 2026-11-28
Owner: Omer
Status rule: check the box only when the validation line under that task is true.

---

## Open

### Service configuration

- [ ] Finish configuring [Actual Budget](https://actual-budget.omerlevy03.com). Set up the budget, accounts and categories.
  Validation: Reopen the budget in a second session and verify that the accounts and categories have synced.

### Optional

- [ ] Add n8n backup and certificate checks with Discord alerts.
  Validation: A daily run reports the last backup age of the n8n data and Vaultwarden.
  Depends on the Velero + Kopia task.

- [ ] Add an n8n weekly Actual Budget spending summary to Discord.
  Validation: A manual run posts spending by category. Depends on the Actual Budget
  setup and an Actual HTTP API sidecar.

- [ ] Add live service widgets to Homepage.
  Validation: Widgets display live data from services such as Sonarr, Radarr,
  qBittorrent, Jellyfin and Uptime Kuma. API keys come from a Kubernetes Secret.

### New Services

- [ ] Authentik - Provide single sign-on
- [ ] Paperless-ngx - Organize PDFs and documents
- [ ] ZFS and Nextcloud - Build a NAS and share files
- [ ] Audiobookshelf and Kavita - Host audiobooks and ebooks
- [ ] Immich - Back up and browse photos and videos
- [ ] Velero + Kopia - Back up Kubernetes resources and persistent volume data, then test recovery

## Done

- [x] Add n8n automations with Discord notifications (2026-12-22, `8d95559`).
  Validation: Manual runs of the daily digest, tech briefing, stuck downloads alert and
  weekly watch suggestions posted to Discord. Sonarr and Radarr test events reached the
  import language check. A synthetic Uptime Kuma DOWN event posted an enriched alert,
  and the Uptime Kuma webhook notification (all monitors) sent its test successfully.
  n8n reads the cluster through a read-only `kubectl proxy` sidecar; Secrets return 403.
  Workflows use `qwen3:1.7b`, because `qwen3:4b` writes its reasoning into the reply.

- [x] Finish configuring [n8n](https://n8n.omerlevy03.com) with a first workflow (2026-12-22).
  Validation: The manual run of `Homelab Ollama test` (Manual Trigger, Basic LLM Chain,
  Ollama Chat Model `qwen3:1.7b` via `Homelab Ollama`, thinking off) succeeded in 2.5 s
  and returned the expected reply `homelab ok`.

- [x] Finish configuring [SearXNG](https://searxng.omerlevy03.com) (2026-12-22, `f6718f8`).
  Validation: A JSON search from the Open WebUI pod for “latest stable kubernetes release”
  returned 25 English results led by kubernetes.io (v1.38), with no unresponsive engines.
  Default language is English, Bing is enabled, and SearXNG is the Homepage search provider.

- [x] Connect Open WebUI to SearXNG (2026-12-22).
  Validation: WebUI returned search results for “Kubernetes documentation”
  through the internal search service. Search uses snippets, without loading full pages.

- [x] Enable local Whisper transcription in Open WebUI (2026-12-22).
  Validation: The transcription endpoint returned text for a synthetic speech clip.

- [x] Deploy [n8n](https://n8n.omerlevy03.com) and connect Ollama (2026-12-22).
  Validation: HTTPS and owner login succeeded. n8n tested the internal Ollama URL
  successfully. Select `Homelab Ollama` in an Ollama node to use the connection.
  The initial owner password is in the `n8n-owner` Secret in `apps`.
  Back up the separate `n8n-auth` encryption key with the n8n data volume.

- [x] Enable GPU acceleration for Ollama (2026-12-22, `e11f9f4`).
  Validation: Argo CD reported Synced and Healthy. Ollama used the GTX 1060 for
  all 29 layers of `qwen3:1.7b` and 33 of 37 layers of `qwen3:4b`.

  | Model | CPU cold | GPU cold | CPU warm | GPU warm |
  | --- | ---: | ---: | ---: | ---: |
  | Qwen3 1.7B | 4.82 s | 4.93 s | 0.62 s | 0.25 s |
  | Qwen3 4B | 8.42 s | 8.07 s | 1.64 s | 0.80 s |

  Single “hello” requests from the WebUI pod to Ollama with four threads,
  thinking disabled and a 16-token cap. The 1.7B model finished in 10 tokens.
  Both 4B runs reached the cap before completing the reply.

- [x] Verify the GTX 1060 in Kubernetes on `homeserver2` (2026-12-22).
  Validation: After raising `fs.inotify.max_user_instances` to 512 in
  `/etc/sysctl.d/90-homelab-inotify.conf`, the device plugin registered one
  allocatable GPU and `nvidia-smi -L` identified the card in the test pod.

- [x] Verify the NVIDIA driver and container runtime on the host (2026-12-22).
  Validation: After reboot, `nvidia-smi` reported a GTX 1060 with 3072 MiB and
  driver 580.196.07. The NVIDIA container runtime reported version 1.20.3.

- [x] Stage the NVIDIA device plugin and optional Ollama GPU support (2026-12-22).
  Validation: Argo CD reported the plugin synced and healthy with zero eligible
  nodes before reboot. Ollama stayed on CPU with `apps.ollama.gpu: false`.

- [x] Set Ollama keep-alive to 15 minutes and install `qwen3:1.7b` (2026-12-22).
  Validation: `ollama ps` confirmed model retention. On CPU, a direct Ollama
  request for “hello” took 4.82 seconds cold and 0.62 seconds warm with four
  threads and thinking disabled.

- [x] Deploy [Open WebUI](https://open-webui.omerlevy03.com) (2026-12-22).
  Validation: Argo CD reported a healthy deployment. Admin login and the
  Ollama model list through WebUI both returned HTTP 200.

- [x] Deploy [Actual Budget](https://actual-budget.omerlevy03.com) (2026-12-21).
  Validation: Kubernetes completed the rollout and Argo CD reported Synced and Healthy.

- [x] Deploy [IT-Tools](https://it-tools.omerlevy03.com) (2026-12-21).
  Validation: Kubernetes completed the rollout and Argo CD reported Synced and Healthy.

- [x] Configure Tailscale Serve on `homeserver` for private Vaultwarden HTTPS (2026-12-20).
  Validation: From a Tailscale client, `https://homeserver.tail73dbc9.ts.net` opens the
  web vault with a trusted certificate and `/alive` succeeds over HTTPS.

- [x] Verify Vaultwarden account access after HTTPS works (2026-12-20).
  Validation: New registrations are blocked and the existing account can sign in and sync
  a test item using a Bitwarden client configured with the self-hosted URL above.

- [x] Enable Vaultwarden in GitOps and verify the deployment (2026-12-19).
  Validation: `vaultwarden.enabled` is true, the deployment in `apps` is 1/1 ready,
  `vaultwarden-data-pvc` is bound (2 GiB) and mounted at `/data`, and the Traefik
  ingress routes HTTP requests to the service with a successful `/alive` response.
