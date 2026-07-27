# Gilli Danda Arena

Gilli Danda Arena is the playable showcase workload created from the DevSecOps
IDP golden path.

## Gameplay

1. Move the aim left or right.
2. Lift the gilli.
3. Lock the power meter.
4. Swing when the timing meter enters the target.
5. The service calculates distance and runs and saves the result.

## Platform journey

- Backstage owns the component and TechDocs.
- GitHub Actions tests, scans and builds it.
- ACR stores the immutable image.
- Cosign signs the resolved image digest.
- Git stores the desired deployment state.
- Argo CD reconciles the application into AKS.
- Kyverno validates workload security requirements.
- Grafana provides operational evidence.

## API

- `GET /health`
- `GET /ready`
- `GET /api/scores`
- `POST /api/scores`
- `GET /docs`
