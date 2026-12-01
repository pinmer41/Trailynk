# Trailynk Admin Website

A separate, static (HTML/CSS/JS) admin site that talks to the **same**
PHP/MySQL backend the Trailynk Flutter app already uses. Nothing about the
Flutter project or its existing endpoints is broken — everything here is
additive.

## What's included

```
sql/migration.sql   → run once in phpMyAdmin against db_hiking_system1
api/                → new PHP endpoints — copy into your EXISTING api/ folder
                      (the same folder that already has config.php, login.php, …)
                      Also includes an UPDATED create_organize_hike.php that
                      REPLACES the current one (adds organizer tracking and pending approval).
web/                → the admin website itself (open web/index.html)
assets/             → empty upload folders (trails/, trail_images/, geotags/)
                      — copy this whole folder next to your api/ folder, i.e.
                      .../htdocs/trailynk/assets/
```

## Setup (XAMPP)

1. **Base database migration** — run `sql/migration.sql` only if its added
   columns/tables are not already present. The supplied database dump already
   includes some of these additions, so do not rerun that migration against
   an already-migrated database.
2. **API files** — copy every file from `api/` into your project's existing
   `api/` folder (e.g. `C:\xampp\htdocs\trailynk\api\`). When prompted,
   **overwrite** `create_organize_hike.php` with the updated version here.
3. **Assets folder** — copy the `assets/` folder so it sits *next to*
   `api/`, e.g. `C:\xampp\htdocs\trailynk\assets\`. It needs to be
   writable by the web server (XAMPP/Apache can write to it by default on
   Windows/macOS dev setups).
4. **Hike approval schema** — run `sql/hike_approval_migration.sql` once
   against `db_hiking_system1`. Existing hikes are backfilled as approved so
   they remain published; future organized hikes default to pending review.
5. **Admin website** — copy the `web/` folder anywhere convenient, e.g.
   `C:\xampp\htdocs\trailynk_admin\`, then open
   `http://localhost/trailynk_admin/index.html` in a browser.
6. **API/media URLs** — `web/js/config.js` resolves the sibling `api/` and
   `assets/` directories from the current page host. Keep those folders next
   to `web/` and the site works from both `localhost` and a LAN IP without
   changing the configuration for each device.
7. **Log in** with the seed admin account already in your `admins` table:
   `admin` / `admin123` (change this in production).

## Local phone access and HTTPS geolocation

Modern Chrome only exposes device geolocation to secure contexts. A page
opened at `http://10.143.103.218/...` is not secure (unlike `http://localhost`),
so Chrome can return `PERMISSION_DENIED` even when the phone's site permission
appears allowed. The admin map reports the browser error code/message and
secure-context/permission state to distinguish that from unavailable GPS or
a timeout.

The XAMPP Apache SSL virtual host uses a development certificate for IP
`10.143.103.218`:

- Apache certificate: `C:\xampp\apache\conf\ssl.crt\trailynk-lan.crt`
- Private key (keep on the laptop; do not copy/share): `C:\xampp\apache\conf\ssl.key\trailynk-lan.key`
- Public CA certificate to install on the Android phone:
  `http://10.143.103.218/trailynk_admin/dev-certs/trailynk-lan-ca.crt`

On Android, download the public `.crt` file while connected to the laptop's
trusted Wi-Fi, then open **Settings → Security & privacy → More security
settings → Encryption & credentials → Install a certificate → CA certificate**
(labels vary by Android manufacturer). Select the downloaded certificate and
confirm installation. Android may require a screen lock. Verify the certificate
fingerprint on the laptop before trusting it:

```powershell
C:\xampp\apache\bin\openssl.exe x509 -in C:\xampp\apache\conf\ssl.crt\trailynk-lan.crt -noout -fingerprint -sha256
```

The expected SHA-256 fingerprint for the generated certificate is
`13:A7:94:4D:73:9B:C0:44:0D:D8:39:75:B8:EB:2E:88:A0:DA:4E:FA:B7:9B:08:35:9F:C2:14:F5:F4:B2:16:28`.
After installing/trusting it, open
`https://10.143.103.218/trailynk_admin/web/maps.html` in Chrome. Use the HTTPS
URL for **Get My Location** / **Use Current Location**. Apache must be running
with ports 80 and 443 allowed through the laptop firewall. The self-issued
certificate is for local development only; its SAN is tied to this IP and it
expires on 2029-01-07. If the laptop's LAN IP changes, generate a new IP-SAN
certificate and reinstall its CA on the phone.

If Chrome still rejects the HTTPS page, verify the installed CA certificate
fingerprint matches the value above, fully close/reopen Chrome, and confirm
the certificate is installed as a **CA certificate** (not only as a VPN/app
certificate). The page's temporary diagnostics show the complete URL,
`window.isSecureContext`, Permissions API state, and native geolocation error
code/message. If HTTPS is secure and error code 1 remains, inspect Chrome's
permission for the **HTTPS origin** (it is separate from the HTTP origin),
Android's Chrome app location permission, and any browser/device policy.

The location is requested by the phone's own browser with
`navigator.geolocation.getCurrentPosition()`; no laptop coordinate or map
default is substituted. The map uses one steady blue current-location marker,
updating it in place rather than flashing a marker.

## What each page does

- **Maps** — Leaflet/OpenStreetMap view of all trails (drawn from their GPX
  files) and geotagged attractions. "Add Trail" opens a form with a GPX +
  image upload; the GPX is saved to `assets/trails/` and only its filename
  is stored in the `trail` table. **Right-click** anywhere on the map to
  open "Add Geotagged Location" pre-filled with that exact lat/lng. The
  separate **Add Geotag** control uses the admin device's GPS; either form
  can switch to **Use Current Location**. Geotag images can be selected or
  captured with the device camera and previewed before saving.
- **Organizers** — lists every user who has organized at least one hike
  (their `organizer_requested_at` gets stamped automatically by the updated
  `create_organize_hike.php`), with Confirm/Reject actions that set
  `user.organizer_status`. A `rejected` organizer is blocked from creating
  further hikes by that same endpoint.
- **Hike Approvals** — lists pending, approved, and rejected organized hikes.
  Admins can inspect the complete submission, then approve or reject pending
  hikes. Review decisions are recorded against the admin account, and a
  persistent organizer notification is created with any rejection reason.
- **Joiners** — lists every organized hike; clicking one shows every user
  who requested to join it (any status), by email, with join date — read
  only, for monitoring.

## New/changed database objects

- `trail`: + `location`, `terrain`, `distance`, `description`, `image_path`, `created_at`
- `user`: + `organizer_status`, `organizer_requested_at`
- `joiner`: `schedule_date` supports time; + `approval_status`,
  `approval_reviewed_by`, `approval_reviewed_at`, `approval_rejection_reason`
- new table `hike_approval_notifications`
- new table `geotags`

## New API endpoints (drop into the existing `api/` folder)

| Endpoint | Purpose |
|---|---|
| `admin_login.php` | Admin authentication |
| `add_trail.php` / `update_trail.php` / `delete_trail.php` / `get_trail_by_id.php` | Trail CRUD (multipart uploads) |
| `add_geotag.php` / `update_geotag.php` / `delete_geotag.php` / `get_geotags.php` / `get_geotag.php` | Geotag CRUD |
| `get_organizer_requests.php` / `verify_organizer.php` / `reject_organizer.php` / `get_organizer_status.php` | Organizer verification |
| `get_organized_hikes_admin.php` / `get_hike_joiners_admin.php` | Admin monitoring (no ownership restriction) |
| `get_hike_approvals.php` / `review_organized_hike.php` | Admin review; requires the admin session established by `admin_login.php` |
| `get_organizer_hikes.php` / `get_hike_approval_notifications.php` | Organizer status list and persisted decision notifications (pass the signed-in user's `user_id`) |
| `get_approved_organized_hikes.php` | Public/mobile listing; returns only approved organized hikes |
| `request_hike_join.php` | Creates a join request only for approved upcoming hikes |
| `create_organize_hike.php` (replaces existing) | Saves new hikes as pending, stamps organizer request time, and blocks rejected organizers |

**Geotag retrieval:** `get_geotags.php` returns each stored geotag with
`geotag_id`, `name`, `description`, `latitude`, `longitude`, and
`image_path` (plus `images`). The latitude/longitude values are read from
MariaDB without coordinate substitution. The separate Flutter app must
consume this existing endpoint to render markers and their detail popups;
its source code is not part of this admin project.

**Mobile app integration:** the Flutter source is not included in this
workspace. Configure its public organized-hike listing to consume
`get_approved_organized_hikes.php`, show `approval_status` from
`get_organizer_hikes.php` in the organizer's management screen, and use
`get_hike_approval_notifications.php` for approval/rejection notifications.
Route join requests through `request_hike_join.php`; it rejects pending,
rejected, and past hikes. Existing app endpoints outside this repository
cannot be changed here, so they must not continue querying all `joiner` rows
without an `approval_status = 'approved'` condition.

## Notes / things to harden before real deployment

- The new admin review APIs require the PHP session established by
  `admin_login.php`; the frontend page gate still uses `sessionStorage`.
  Organizer-facing APIs follow the existing app convention of accepting a
  `user_id` and do not authenticate that identity server-side. Add a user
  session/token layer and enforce ownership before exposing those endpoints
  publicly.
- Hash the seed admin password (`UPDATE admins SET password_hash = ...`
  with `password_hash('yourpassword', PASSWORD_DEFAULT)`), though
  `admin_login.php` also accepts the legacy plain-text value so it works
  either way, matching `login.php`'s existing pattern for hikers.
