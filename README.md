# Urdr: Time logging made easy

## Miro board

[Miro board](https://miro.com/app/board/uXjVOVRByuw=/)

## Team project in Figma

[Figma project](https://www.figma.com/file/Bf2OgUIIqRBMUREMuVcxs9/draft?node-id=0%3A1)

## Development setup


### Redmine

There are two alternatives for local development, one is to run a complete
local redmine setup, the other is to use the light weight mock redmine service.
The mock redmine service was developed with AI to ease development and to make
super extra sure that no real data is touched and make it very easy to restore
the "redmine" data to a known state that is easy to review.

The screenshot runs only work with the mock redmine, since it needs credentials
to login with to properly capture the views.

#### Local Redmine setup

To run a local installation of Redmine. The NBIS Redmine installation is
currently maintained in the
[ops-redmine repository](https://github.com/NBISweden/ops-redmine).

Follow
[the instructions](https://github.com/NBISweden/ops-redmine/blob/main/README.md)
to set up and run Redmine locally. The repository may be cloned in a
separate directory, away from where you cloned the `urdr` repository.

The setup of Redmine includes importing a database dump of Redmine
in your local Redmine database. The database dump file should be
named `redmine_db.dump`, and it should be placed in that repository's
`initdb.d` directory.

#### Mock Redmine (alternative)

Instead of running a real local Redmine, you can run the bundled mock,
which serves the handful of Redmine endpoints that the Urdr backend
proxies to. It keeps its time entries in memory and re-seeds them
every time it starts: a realistic previous-plus-current month of
reported time, and planned absences across the fourteen weeks ahead
that the vacation overview displays.

The "Urdr setup" section below ends with instructions on how to initialize the
backend database. Skip all of that and follow these steps instead.

Point Urdr at the mock, and give the mock a database of its own so
its rows do not land on top of users and groups copied from the real
Redmine. In `urdr.env`:

```shell
REDMINE_URL="http://redmine-mock:3456"
BACKEND_DB_PATH="./mock-database.db"
```

Create the database before starting the stack:

```shell
sqlite3 backend/mock-database.db <backend/sql/schema.sql
sqlite3 backend/mock-database.db <backend/sql/mock-users-groups.sql
```

Reloading the second file is harmless; its inserts replace rather than
conflict.

Then start the stack with the `mock` profile:

```shell
docker compose --profile mock up
```

Log in with user `dev`, password `dev`.

If the stack was started before the database was created, the backend
container has created `backend/mock-database.db` itself, owned by
`root`, and both `sqlite3` commands fail with `attempt to write a
readonly database` (the first also reports `table ... already
exists`). To fix that, take ownership of the file, run both commands
again, and restart the stack:

```shell
sudo chown "$USER":"$USER" backend/mock-database.db
sqlite3 backend/mock-database.db <backend/sql/schema.sql
sqlite3 backend/mock-database.db <backend/sql/mock-users-groups.sql
```

### Screenshot runs

With the stack running, this captures a full-page screenshot of every page
listed in the `pages` array in `e2e/screenshots.js`. The screenshots are
stored in `e2e/shots/`:

```shell
docker compose --profile screenshots run --rm screenshots
```

The run is configured from the environment, so another month or a wider
window needs no edit:

```shell
EU_REPORT_MONTH=2026/11 VIEWPORT=1920x1080 \
    docker compose --profile screenshots run --rm screenshots
```

`URDR_USER` and `URDR_PASSWORD` default to the mock's `dev`/`dev`,
`EU_REPORT_MONTH` to last month and `VIEWPORT` to `1440x900`. The EU
report's month grid is around 22 weekday columns, so it needs a
`VIEWPORT` of about `2200x1200` before the whole table fits.

The playwright version in `e2e/package.json` must match the image tag
of the `screenshots` service in `docker-compose.yml`.

### Urdr setup

In the top-most directory of the `urdr` repository, create the
file `urdr.env`, using `urdr.env.default` as the template. If you
are on Linux, you need to set the variables `REDMINE_URL` and
`PUBLIC_REDMINE_URL` to the
value `"http://172.17.0.1:3000"`. The `PUBLIC_API_URL`
variable should be set to the URL from which the service is publicly
accessible, e.g. `"http://localhost:4567"` during development.

The database used by the Urdr backend containing the Urdr schema and
default values is created automatically when it is first accessed by
the backend Go code. If this database, for whatever reason, needs to
be manually be re-created, you may do so using the following set of
commands:

```shell
rm -f backend/database.db
sqlite3 backend/database.db <backend/sql/schema.sql
sqlite3 backend/database.db <backend/sql/setting-defaults.sql
```

The database must also contain information about invalid issue+activity
pairs, as well as information about Redmine groups and users.  In
production, this is information that is updated on a regular basis
by running the two update script in `backend/sql`.  On a development
system, these scripts may be invoked like so:

```shell
./backend/sql/update-invalid_entry.sh "$REDMINE_REPO"/docker-compose.yml backend/database.db
./backend/sql/update-users-groups.sh  "$REDMINE_REPO"/docker-compose.yml backend/database.db
```

... where `"$REDMINE_REPO"` is some path to the cloned `ops-redmine`
repository.  Note that the Redmine `postgres` container is assumed to be
running when these scripts are called.

The name and location of the database file are configurable by setting
`BACKEND_DB_PATH` in the `urdr.env` file. The value of that variable is
a pathname relative to the `backend` directory, and the default value is
`./database.db`.

Finally, you can start Urdr by using:

```command
docker compose build
docker compose up
```

## Database migrations

The Urdr service has a local database.  The schema of this database is
defined in `backend/sql/schema.sql`.  If the schema is updated, the
database must be migrated to the new schema (unless the database instead
is recreated from scratch).  This is done by running the `migrate.sh`
script in the `backend/sql` directory.

```command
backend/sql/migrate.sh backend/database.db
```

## Tests

There are tests for each part of the backend API, which can be tested by the following command:

```command
go test -v ./...
```

## API specification

In order to rebuild the API spec you should run:

```command
# For installing swag, follow https://github.com/swaggo/swag
swag init -g api/api.go
```

[Swagger](http://localhost:8080/swagger/index.html)

## Frontend dev server

In order to run the node-urdr server in a Docker container, you don't need to install frontend packages locally. However, for your IDE (e.g. VSCode) to deal properly with React and other packages, a local install might be needed. To do that:

- Move to the `/frontend` directory
- Run `npm ci`.

### Building with Vite

The frontend is built with [Vite](https://vite.dev/). Its configuration is in `frontend/vite.config.ts`. The following scripts can be run from the `frontend` directory:

- `npm start` runs the dev server on port 4242. When running in Docker, use the nginx server on port 4567 instead, which also handles hot reloading.
- `npm run build` creates a production build in `frontend/dist/`.
- `npm run typecheck` checks the types. The build only removes the types, so type errors do not make it fail.

Static files that should be copied to the build as they are, such as favicons, go in `frontend/public/`.

### Installing and updating packages

In order to avoid dependency differences between local environments we create our `package-lock.json` file in a separate Docker container.

If you want to add a new dependency to the project:

- add it in the `package.json` file using semantic versioning. We usually specify versions using the Caret (^) to automatically include minor releases, for example

```json
"typescript": "^5"
```

- move to the `frontend` folder and run `./update-package-lock`. A new `package-lock.json` file will be created.
- add, commit and push `package.json` and `package-lock.json` to GitHub.

Have in mind that these steps will also update existing dependencies according to the rules specified in `package.json`.

Afterwards, you will have to rebuild the Docker container that runs the Node.js server. Do like this:

```command
docker compose down node-urdr --volumes
docker compose build node-urdr
docker compose up node-urdr
```

If you only want to update dependencies, follow the same steps but skip adding a new dependency.

## Frontend

[Nginx server](http://localhost:4567)

## Backend

[Urdr API](http://localhost:8080/issues)

---

[![GitHub Super-Linter](https://github.com/NBISweden/urdr/workflows/Lint%20Code%20Base/badge.svg)](https://github.com/marketplace/actions/super-linter)
