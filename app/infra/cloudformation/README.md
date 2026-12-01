# CloudFormation: SR&C network (IS 404 extra credit, `404-31`)

| File | What it is |
|---|---|
| [`srca-vpc.yaml`](srca-vpc.yaml) | **The deployed template.** Body is byte-identical to the live stack `srca-network` (only a comment header added). |
| [`srca-vpc-next.yaml`](srca-vpc-next.yaml) | **Not deployed.** Proposed next revision (S3 gateway endpoint, named SGs, Exports, parameter). Renames logical IDs, so it must never be applied to `srca-network` with `update-stack`. |

## The stack

- **Name:** `srca-network`, region `ap-southeast-2` (Sydney)
- **Status:** `CREATE_COMPLETE`, created 2026-11-30 23:00 UTC (16:00 MST), never updated
- **Parameters:** none. **Capabilities:** none needed (no IAM resources).
- **Deployed with** (equivalent CLI form; the account ID is never needed in the command):

```bash
aws cloudformation create-stack \
  --stack-name srca-network \
  --template-body file://app/infra/cloudformation/srca-vpc.yaml \
  --region ap-southeast-2
```

## What it builds (18 resources)

- **VPC** `srca-vpc` 10.20.0.0/16, DNS support + hostnames on (does not overlap the IS 404 lab range 10.10.0.0/16).
- **2 public subnets:** `srca-public-a` 10.20.1.0/24 (2a), `srca-public-b` 10.20.2.0/24 (2b). Auto public IP; route `0.0.0.0/0` → IGW.
- **2 private subnets:** `srca-db-a` 10.20.11.0/24 (2a), `srca-db-b` 10.20.12.0/24 (2b). Route table has the local route only: no internet route at all.
- **Internet Gateway** `srca-igw` + attachment.
- **3-SG chain:** `AlbSg` (80/443 from anywhere) → `AppSg` (80 from `AlbSg` only, no SSH) → `DbSg` (5432 from `AppSg` only).
- **RDS DB subnet group** over the two private subnets.
- **No NAT Gateway, by design.** App instances sit in the public subnets and reach npm/S3/SES/Secrets Manager through their own public IP; inbound is still closed because `AppSg` only accepts the ALB. RDS sits in the private subnets with no internet route. Saves ~$35+/month (one NAT, before data charges).

## Outputs and who uses them

| Output | Value | Used by |
|---|---|---|
| `VpcId` | `vpc-077ce199d817f3709` | EB `srca-prod` `aws:ec2:vpc VPCId` |
| `PublicSubnets` | `subnet-0bc4dd43f9447baaa`, `subnet-05768f4f818acdc36` | EB `Subnets` (instances) and `ELBSubnets` (ALB) |
| `AlbSgId` | `sg-0a9ee7698337a4d61` | EB `aws:elbv2:loadbalancer SecurityGroups` |
| `AppSgId` | `sg-0c927f707bf655a39` | EB launch config `SecurityGroups` (with EB's own SG) |
| `DbSgId` | `sg-0aea5f6db16840eb8` | RDS `srca-db` VPC security group |
| `DbSubnetGroupName` | `srca-network-dbsubnetgroup-rkr4u3pozcy2` | RDS `srca-db` subnet group |

The outputs have no Exports; EB and RDS were configured with these IDs directly. Beanstalk and RDS themselves are not in the template (the rubric does not require them).

## Drift and validation

- **Drift detection 2026-12-01: `IN_SYNC`**, 13 of 13 supported resources in sync, 0 drifted. The 4 subnet route table associations and the IGW attachment are types drift detection does not check.
- `aws cloudformation validate-template` passes for both files; `cfn-lint` 1.61.0 reports nothing for either.

## Rules

- **Never run `update-stack` on `srca-network` with `srca-vpc-next.yaml`** without a change-set review first (`create-change-set`, then `describe-change-set` and check every `Replacement: True`). Its logical ID changes would replace the VPC, subnets and SGs that production uses.
- Keep `srca-vpc.yaml` equal to the deployed template. If the stack is ever updated, re-export it with `aws cloudformation get-template --stack-name srca-network --template-stage Original`.
