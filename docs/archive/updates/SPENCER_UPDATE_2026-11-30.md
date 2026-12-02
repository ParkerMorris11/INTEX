# Spencer's update: SRCA INTEX, Mon 11/30 (saved as received + director notes)

## What Spencer reported
- **Planning done** (no AWS built yet):
  - offline-first PWA design: IndexedDB/Dexie, outbox, phone-made UUIDs for idempotent sync, version numbers with a 409 response for conflicts plus a side-by-side picker
  - a step-by-step AWS build plan
- **Decisions:**
  - AWS only
  - Sydney `ap-southeast-2` (to confirm)
  - VPC `10.20.0.0/16`
  - **no NAT Gateway**: web servers sit in public subnets but only accept traffic from the load balancer; the database sits in private subnets. Saves about $35–45 a month.
  - photos compressed on the phone (150–300 KB), then sent to **S3 through presigned URLs**
  - AI on **Bedrock**, with redaction and a manual fallback
  - email through **SES** with DKIM/SPF/DMARC
  - domain **`srca.life`** (owned, at a non-AWS registrar)
- **Domain plan:**
  1. Create a Route 53 hosted zone.
  2. Switch the nameservers at the registrar (DNSSEC off).
  3. Request an ACM certificate (`srca.life` + `*.srca.life`).
  4. Point an alias record at the load balancer.
  5. Set up the SES identity.
  - At handoff, the domain moves into SRCA's name.
- **Build order 0–9:**
  - 0: account security (root MFA, IAM users, a $50 budget alert)
  - 1: nameservers
  - 2: VPC through CloudFormation (`srca-vpc.yaml`, stack `srca-network`)
  - 3: SES and production access
  - 4: RDS `db.t4g.micro`, private, password managed by Secrets Manager, 7-day backups
  - 5: IAM roles for Elastic Beanstalk
  - 6: Beanstalk running the sample app (min 1, max 2, load balancer)
  - 7: ACM certificate, HTTPS, redirect, alias record
  - 8: S3 photo bucket
  - 9: GitHub pull request merged into main
- **Cost estimate:** about $55–100 a month without NAT, roughly $2–4 a day for the load balancer, EC2 and RDS combined.

## Answers to Spencer's open questions (from our docs)
1. **Registrar for srca.life:** unknown. Spencer or whoever bought it needs to say. If it's Cloudflare, use DNS-only records and skip the nameserver switch.
2. **Language and framework:** **JavaScript, Node.js and Express.** IS 403 requires it (`docs/rubric/R3_is403.md` 403-01), so the Beanstalk platform is **Node.js**. The PWA can use Dexie plus vanilla JS or a light framework, but it has to stay under 300 KB.
3. **Region:** **Sydney (`ap-southeast-2`)** is already the team plan (`docs/BIG_PICTURE_DIRECTION.md`). It's the closest region to Honiara. Justify it in the IS 404 PDF and confirm the account allows it.
4. **PO and SM:** already decided. **Liam is PO, Spencer is SM.** Each teammate still needs an IAM user.
5. **srca.life for IS 404:** **allowed.** At kickoff the IS 404 professor said "Buying your own domain is also fine. Do NOT use the default AWS domain" (`docs/context/KICKOFF_NOTES_AND_TRANSCRIPT.md`). The extra step: SRCA has to own the domain at handoff.

## How this fits our plan (director notes)
- ✅ Matches the build board: Sydney region, no NAT (the plan already recommended this), CloudFormation VPC (+1 extra credit), Secrets Manager, merged PR, Bedrock-off AI (decision D8), SES.
- ✅ **Settles D2 (photo storage): S3 with presigned uploads.** Compress on the phone and strip EXIF GPS before upload.
- ✅ **Settles the second-AWS-admin risk.** Spencer is clearly up to speed on AWS. Split the IS 404 work between Parker and Spencer to remove the single point of failure.
- ⚠️ **Timing:** Spencer's plan has steps 0–9 on Monday. Our board gates on "hello-world on HTTPS by **Tue 11:59 PM**". Doing infrastructure early is good; just don't let it eat the Monday FigJam items (wireframes, card moves, PNG by 11:30).
- ⚠️ **Overlap with Parker's cards** (VPC/RDS/Secrets, hello-world HTTPS, Beanstalk/domain, CloudFormation/PDF): agree tonight who runs which step so nobody builds the same thing twice. Suggested split: Spencer does 0–5 (account, DNS, VPC, SES, RDS, IAM) and Parker does 6–9 (Beanstalk, HTTPS, S3, PR + PDF), or the other way round.
- ⚠️ **Trello:** none of this has a card. Add one ("AWS account + srca.life DNS + build plan", Spencer) so the work shows. That means raising burndown capacity.
- 📌 **IS 404 evidence list:** good. It matches `docs/rubric/R4_is404.md`. Collect it as each step lands.
- 💵 **Cost:** use Spencer's range (about $55–100 a month, no NAT) in the IS 404 PDF and the handoff notes.
