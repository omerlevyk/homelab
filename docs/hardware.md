# Hardware

Date created: 2026-05-01 · Updated: 2026-12-24 · Owner: Omer

The whole homelab runs on one bare-metal machine, `homeserver2`. This page
lists its hardware, how the disks are split, and the install history.

[Server](#homeserver2-current-node) · [Disks](#disk-layout) ·
[Previous machine](#homeserver-previous-machine) · [Install timeline](#install-timeline) ·
[Open items](#open-items)

---

## homeserver2 (current node)

| Item | Value |
| --- | --- |
| Model | Dell OptiPlex 7070 Tower |
| Role | Single-node k3s cluster (control plane + workloads) |
| OS | Ubuntu Server 24.04 (full, not minimized) |
| RAM | 16 GB (15 GiB usable) |
| CPU | Not recorded yet |
| GPU | NVIDIA GTX 1060 (Pascal), driver `nvidia-*-580-server` + NVIDIA container toolkit ([install script](../scripts/install-nvidia-k3s.sh)); used by Ollama |
| Video transcoding | `/dev/dri`, used by Jellyfin and Tdarr |
| Optical drive | PLDS DVD+/-RW DU-8A5LH (unused) |
| Remote access | SSH with key auth (`ssh homeserver2`), Tailscale |

---

## Disk layout

```mermaid
flowchart LR
    subgraph SSD["SSD 480 GB - PNY CS900"]
        R["/  (437 G)<br/>Ubuntu + k3s"]
    end
    subgraph HDD["HDD 1 TB - Seagate ST1000LM024"]
        S1["/srv/local-path-provisioner<br/>app config PVCs"]
        S2["/srv/media<br/>media library PV"]
    end
    subgraph NVMe["NVMe 256 GB - Toshiba KBG40ZNS256G"]
        D["/data<br/>spare fast storage"]
    end
```

| Disk | Device | Size | Filesystem | Mount | Role |
| --- | --- | ---: | --- | --- | --- |
| PNY CS900 480 GB SSD | `sda` | 447.1 G | `ext4` on LVM `ubuntu-vg` (`sda3`), plus `/boot` and `/boot/efi` | `/` | Ubuntu + k3s |
| Seagate ST1000LM024 HDD | `sdb1` | 931.5 G | `ext4` | `/srv` | All persistent homelab data |
| Toshiba KBG40ZNS256G NVMe | `nvme0n1p1` | 238.5 G | `ext4` | `/data` | Spare: downloads, cache or transcode |

- `/` was expanded to the full LVM size (437 G).
- `/srv` holds the k3s `local-path` volumes (the provisioner was moved from
  `/var/lib/rancher/k3s/storage` to `/srv/local-path-provisioner`) and the
  shared media PV at `/srv/media`.
- `/srv` and `/data` are mounted from `/etc/fstab` by filesystem UUID.

---

## homeserver (previous machine)

| Item | Value |
| --- | --- |
| RAM | 7.6 GiB |
| Status | Its 1 TB HDD was moved to `homeserver2` on 2026-05-21 |
| Old disk layout | `sda1` 1 G `/boot/efi`, `sda2` 2 G `/boot`, `sda3` 928.5 G LVM `/` |

---

## Install timeline

| Date | What happened |
| --- | --- |
| 2026-05-01 | Started the Ubuntu Server install on the OptiPlex. |
| 2026-05-05 | Install done. Hostname `homeserver2`, OpenSSH server, SSH key access from the workstation. Tools: `htop`, `tree`, `oh-my-posh` (prompt config copied from `homeserver`), `lazygit`. |
| 2026-05-09 | Expanded the root LV to the full SSD. Wiped the NVMe, created one `ext4` partition and mounted it at `/data`. |
| 2026-05-21 | Moved the HDD from `homeserver`, wiped its old Ubuntu/LVM signatures (they clashed with `ubuntu-vg`), formatted it as one `ext4` partition and mounted it at `/srv`. Installed k3s, moved the `local-path` provisioner to `/srv`, tested a PVC on the HDD, created `/srv/media`. Set up a remote kubeconfig on the workstation and applied the Terraform bootstrap namespaces. |

Later setup (ArgoCD, Cloudflare Tunnel, DNS, apps) is described in
[architecture.md](architecture.md).

---

## Open items

- [ ] Record the CPU model.
- [ ] Record the BIOS settings in use.
- [ ] Switch Terraform to a scoped Cloudflare API token before managing tunnel
  routes or DNS with Terraform.
