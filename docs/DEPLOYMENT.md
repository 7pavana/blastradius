# Deploy a stateless sample
The public container hosts the same sample UI and analysis engine but will not connect to MongoDB or persist user data. Its graph edits and history are limited to the current browser page. The local MERN setup exercises real storage.

```powershell
docker build -t blastradius:demo .
docker run --rm -p 127.0.0.1:4030:4030 blastradius:demo
```

For Docker hosting, use this Dockerfile with PUBLIC_DEMO=true, HOST=0.0.0.0, and the platform's PORT (or 4030). Configure /api/health as the health check and use the platform's HTTPS URL. Do not provide MongoDB credentials for public sample mode. Verify UI, real sample simulation, and rejection of /api/projects on the resulting host. Never expose writable local mode publicly.
