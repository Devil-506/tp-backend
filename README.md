# MOVIX · Local QC records API

For a single-user radiology teaching exercise with fictional inputs. Use Node.js 22 and run `npm ci`, `node --test` and `npm start`. The service listens on http://127.0.0.1:5000. Build the [web client](https://github.com/Devil-506/tp-frontend) in a sibling folder named `tp-frontend` to serve it here, or set `FRONTEND_DIST`.

- `GET /api/qc` returns the local records.
- `POST /api/qc` accepts JSON such as `{"kv":70,"ma":100}`. The server calculates the outcome and timestamp, ignoring any client-supplied result.

The simplified ranges are teaching examples. This unauthenticated JSON store supports one process only. Keep it local. Use synthetic measurements and never commit the working log. Set `QC_FILE` to the path of an existing JSON array for a separate log.
