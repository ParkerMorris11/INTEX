# Parker tonight — Mon Nov 30 to Tue Dec 1, 2026

**8:30 PM–4:00 AM Mountain Time (MST).** Outcome: start the Sydney critical path first, then make three real screens easier to use, prove the handoffs on a synthetic dataset, and end with an externally verifiable HTTPS checkpoint or a precise blocker. **Thursday, December 3 at noon MT is code freeze**, not the portal deadline. Command Center's hello-world gate is Tuesday at 11:59 PM MT (`docs/BUILD_COMMAND_CENTER.md:9`). This is an execution plan for Parker, not a record of work completed.

One Trello card at a time. Do not work in files while another agent owns the fix; ask for the integrated commit or an explicit file handoff. Use an isolated database for checks and demo-only data on any exposed test environment; keep Bedrock off. No timing claims based on DNS or RDS provisioning finishing inside a block.

## 1 · Mon 8:30–9:30 PM — Start the slow AWS work

**Card:** Set up the VPC, RDS, and Secrets Manager

- **8:30–8:45:** Confirm team AWS account/role with `aws sts get-caller-identity`, Sydney `ap-southeast-2`, and billing owner/budget alert in USD; an alert is not a cap. Ask Spencer for hosted-zone name servers, registrar delegation status and current records (especially MX/TXT). Use `dig +trace srca.life NS` and query a Route 53 authoritative server directly; do not change delegation or app records independently.
- **8:45–9:15:** With Spencer coordinating DNS, request an ACM certificate for `srca.life` (add only authorized alternate names) in Sydney; have Spencer add the validation records in the authoritative zone. Confirm no reusable VPC stack already exists, then validate and start `app/infra/cloudformation/srca-vpc.yaml` in Sydney. Verify two public and two private subnets over two AZs, no NAT, ALB → web → DB security group chain.
- **9:15–9:30:** Once stack outputs are ready, start private RDS Postgres using the two private subnets and DB SG; verify backup retention selection. Plan separate app and migration credentials; scope instance-profile secret access to named ARNs. Record stack, DB and certificate status/IDs, not secret values. If the stack is pending, record the next exact action and return in block 2.

**Done means:** ACM request and stack are submitted or independently confirmed existing, RDS requested if prerequisites are ready, Spencer owns the DNS follow-up, and every unstarted action has a precise dependency. Do not mark the whole card done until private DB connectivity and injection are proved.

## 2 · Mon 9:30–10:45 PM — Launch an ALB-backed smoke target

**Card:** Beanstalk across 2 AZs + custom domain + HTTPS redirect

- **9:30–10:10:** Start the load-balanced Node.js EB environment in Sydney with the small EB sample or a minimal Express `Hello SR&C` bundle (no credentials, no staff data). Attach the ALB and instances to the approved public subnets; with the no-NAT design allow app outbound via public IP but app inbound only from the ALB. Check effective SGs created by EB, not only the intended stack diagram. Set health check to the sample's 200 route, later `/health` for the real app. Verify the chosen EB platform supports ARN-backed secret env vars and check whether the existing postdeploy hook sees them without exposing values.
- **10:10–10:35:** If ACM is issued, bind it to the ALB 443 listener, set port 80 to redirect to the approved HTTPS host, and coordinate the Route 53 alias change with Spencer. If pending, prove target health privately/at the approved temporary smoke endpoint, then record the exact unresolved DNS/ACM step; don't accept a certificate mismatch or replace existing mail records. Start RDS now if it was blocked in block 1.
- **10:35–10:45:** Break away from the screen; let provisioning run.

**Done means:** Environment ID, app version, two AZ subnet IDs, target health state and certificate/listener/alias status are known. No assertion of redundancy unless there are healthy instances in both AZs; a healthy sample isn't evidence of a DB connection.

AWS implementation references: [HTTPS termination at the load balancer](https://docs.aws.amazon.com/elasticbeanstalk/latest/dg/configuring-https-elb.html) and [Secrets Manager environment variables](https://docs.aws.amazon.com/elasticbeanstalk/latest/dg/AWSHowTo.secrets.env-vars.html). Keep secrets out of logs and saved config; confirm injection and refresh behavior on the selected platform.

## 3 · Mon 10:45 PM–Tue 12:00 AM — Apply a small Neon UI slice

**Card:** Comment code, QA, zip the repo, AI disclosure

- **10:45–11:00:** Check `docs/neon-ui/` for an actual reviewed design. Give Liam a three-screen list: `/` impact and Get Involved CTA, `/admin/review` clarity of pending/conflict/return/approve, `/field/#/new` capture/saved/offline/upload states. Get lane handoff before editing. If Neon is late, capture the existing screenshots and make a punch list against approved brand tokens and real states; don't recreate unseen mockups. Flag the Monday PNG deadline to Liam if still open.
- **11:00–11:45:** Apply only agreed, low-risk tokens, spacing, focus, labels and feedback. Keep existing form field names, CSRF tokens, DOM hooks, permission gates, offline cache paths and photo/consent language. No new fonts, JS framework, large imagery or invented client copy. If handoff is blocked, write 3 annotated before/after targets for Liam, Spencer and James instead of touching owned files.
- **11:45–12:00:** Check each affected screen at ~360 px and desktop width; keyboard Tab/Enter, visible focus and error feedback; capture a before/after on each touched screen. Record visible provenance/AI contribution for disclosure, not as proof the app AI is on.

**Done means:** One small design slice validated against live states, or three reproducible owner-ready UI tasks with screenshots. No claim of full WCAG conformance or all three design alternatives done.

## 4 · Tue 12:00–1:00 AM — Close auth/MFA and AI switch regressions

**Card:** Staff login, MFA, and roles

- **12:00–12:10:** Break away from the screen.
- **12:10–12:50:** Confirm integrated snapshot; migrate and seed a disposable Postgres DB using synthetic fixtures and run `npm test` if the suite has landed. Test first-device login/TOTP, trusted-device re-entry and sign-out. In separate sessions: field-only sees field but not admin; viewer sees read-only CRM and no finance; editor can draft but publish follows its actual permission; restricted role-admin can't exceed grant scope or reset a Master; preview cannot mutate; MFA reset/sign-out invalidates the target's other session. Validate Master-only AI toggle gates without invoking Bedrock or leaving AI enabled; rules should still route an inquiry. If the suite is absent, label the results manual-only.
- **12:50–1:00:** Post expected/actual results with snapshot identity. Report permission/security regressions as release blockers to Parker and Spencer, not theme issues.

**Done means:** Every matrix row has a passing result or a named blocker, AI remains off, and no shared seed credential is exposed.

## 5 · Tue 1:00–2:00 AM — Prove data crosses the app

**Card:** Set up the Express repo + database connection

- **1:00–1:25:** On integrated local DB, record initial totals and map. Queue one synthetic field entry offline; reopen and reconnect, verify UUID retry creates one row, confirm pending is not public, approve, check expected totals/pin delta. Leave the full 10-entry flight-mode acceptance and version-conflict run with James if time runs out.
- **1:25–1:50:** On the same build, photo: verify private preapproval, publish only a consented synthetic image with alt text, withdraw, confirm photo disappears on refresh and direct endpoint returns 404. CMS: draft unseen → publish seen → rollback. CRM: same normalized email two submissions → one contact/two inquiries, rule owner, dated flag, note, and record an external test reply only if actually sent. Check 5-business-day case with a seeded timestamp, and label SES log-only unless actual authorized delivery is verified.
- **1:50–2:00:** Save compact expected/actual notes keyed to connection map; mark `not run` separately from `fail`. Assign one owner and reproduction context for each break.

**Done means:** At least one complete field-to-public run plus recorded outcomes for the other three data paths, or a clear go/no-go list. No live deployment of an unreviewed branch snapshot just to get a screenshot.

## 6 · Tue 2:00–3:15 AM — Get or diagnose real HTTPS

**Card:** Get a hello-world app live on HTTPS

- **2:00–2:10:** Break before changing public infrastructure.
- **2:10–2:50:** Check ACM, authoritative NS and validation CNAME, EB events, target health and RDS reachability. If ready, confirm external `curl -fsS https://srca.life/` and `curl -sSI http://srca.life/`, redirect host and certificate validity without `-k`. From EB network with approved credentials, run a synthetic DB write/read using a disposable test table or a controlled app workflow. `SELECT 1` is only reachability. If using the real app, deploy only the reviewed bundle with `app/` contents at zip root, including dot directories for hooks; wire required DB vars and `SESSION_SECRET` from approved secret references, then verify migration status and HTTPS cookies. No demo seed on public host.
- **2:50–3:15:** If only sample HTTPS works, mark “HTTPS sample proved; RDS write pending.” If apex validation is blocked, use an authorized, validated fallback hostname only if one exists; no invalid cert, insecure admin exposure, or rushed DNS cutover. If still blocked, time-box diagnosis and leave EB events + dependency, owner and next check at Tuesday handoff.

**Done means:** HTTPS sample 200, HTTP redirect and separately evidenced private DB write/read, **or** a precise partial checkpoint (DNS, cert, ALB, DB, or app boot) with named next owner. Do not claim the Tuesday gate until HTTPS and DB write both pass.

## 7 · Tue 3:15–4:00 AM — Capture proof and hand off

**Card:** Grab working-page proof (URL, UI, DB screenshot)

- **3:15–3:40:** Save timestamp/build/URL, UI screenshot and DB evidence without values identifying clients. Label local vs AWS and sample vs real build. For IS 404 gather sanitized saved config, `describe-vpcs`/`describe-subnets`, and full RDS listing showing identifier, status, role, engine, Region and AZ. If unavailable leave a named placeholder, not a cropped substitute. Save only sanitized proof; no screenshots of secrets, MFA QR codes or customer records.
- **3:40–4:00:** Share `APP_STRUCTURE.md` diagrams with Liam/Spencer for FigJam + IS 404, log remaining work, and stop at 4 AM. Schedule restore on a separate private copy before Thursday freeze; do not merge, zip or call a backup “tested” tonight unless the work actually occurred. Save last known good bundle/version and cleanup owners for billable smoke resources.

**Done means:** A handoff with proof links/status, next owner/time for each blocker, and actual Trello time (breaks excluded). No fabricated deployment, restore, or submission receipt.

**Carry forward, no double-clock:** Architecture + data flow diagrams → refine to actual AZs/listeners and submit to both classes. CloudFormation template + IS 404 handoff PDF → retain deployed stack proof and fill in config/grants, trust statement, USD monthly estimate and runbook. Merge PR to main + test a database restore → after independent verification and team approval; run restore in a separate private DB, verify a few records, then delete the test copy. Comment code, QA, zip the repo, AI disclosure → finish final zip and disclosure after freeze, excluding dependencies, credentials and local DB files. If UI scope needs a dedicated Trello card, ask the SM for one Tuesday; don't silently rename existing cards.

## Hours by Trello card

| MT block | Trello card | Elapsed | Card time |
|---|---|---:|---:|
| Mon 8:30–9:30 PM | Set up the VPC, RDS, and Secrets Manager | 60 min | 60 min |
| Mon 9:30–10:45 PM | Beanstalk across 2 AZs + custom domain + HTTPS redirect | 75 min | 65 min |
| Mon 10:45 PM–Tue 12:00 AM | Comment code, QA, zip the repo, AI disclosure | 75 min | 75 min |
| Tue 12:00–1:00 AM | Staff login, MFA, and roles | 60 min | 50 min |
| Tue 1:00–2:00 AM | Set up the Express repo + database connection | 60 min | 60 min |
| Tue 2:00–3:15 AM | Get a hello-world app live on HTTPS | 75 min | 65 min |
| Tue 3:15–4:00 AM | Grab working-page proof (URL, UI, DB screenshot) | 45 min | 45 min |
| **Total** | **30 min of breaks, unclocked** | **450 min (7.5 h)** | **420 min (7 h)** |
