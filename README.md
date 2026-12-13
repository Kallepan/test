# test

This is a test repository to try out the template functionality of backstage

## Development

Requires Node.js 26 or newer.

```sh
npm test
npm start
```

The service listens on port `8080`. `GET /health` is the readiness endpoint.
The in-memory items API supports `GET /api/items`, `POST /api/items` with a
JSON `name` and optional non-negative `quantity`, and `GET /api/items/{id}`.
Data is kept in memory and resets when the process restarts.

## Backstage

The generated `catalog-info.yaml` descriptor registers both the service and its
`<name>-api` OpenAPI entity. The API documents the health and items endpoints.
The component includes Kubernetes annotations matching the Helm release and
namespace. Update the descriptor if the service's owner, lifecycle, or system
changes.

## CI, Container, and Helm

GitHub Actions runs the tests and builds the container on pull requests. Pushes
to `main` publish the image to GitHub Container Registry with `latest` and
commit-SHA tags. Publishing requires a classic personal access token with the
`write:packages` scope, saved as the repository Actions secret `GHCR_TOKEN`.
The first published GHCR package is private by default; make it public in
GitHub Packages if you need unauthenticated Kubernetes pulls.

```sh
docker build -t ghcr.io/Kallepan/test:latest .
```

Deploy it to Kubernetes with Helm:

```sh
helm upgrade --install test ./helm \
  --set image.repository=ghcr.io/Kallepan/test \
  --set image.tag=latest
```

The chart exposes the service on port `8080`, uses `/health` for readiness and
liveness probes, and leaves Ingress and HTTPRoute disabled by default. Set
`httpRoute.enabled`, `httpRoute.parentRefs`, and `httpRoute.hostnames` in
`helm/values.yaml` to expose it through a Gateway API Gateway.

The generated Argo CD Application is in `argocd/application.yaml`. Copy it to
your GitOps repository so Argo CD can manage it. It deploys the chart from this
repository into a namespace named after the service. Configure the HTTPRoute
values in the Application or chart values to match your Gateway and hostname.
The Gateway API CRDs must be installed before enabling HTTPRoute.
