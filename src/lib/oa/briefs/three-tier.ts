/**
 * @file src/lib/oa/briefs/three-tier.ts
 * @desc Take-home brief: infrastructure code that deploys a web, API and database
 *       application to a public cloud account.
 * @author David @dvhsh (https://dvh.sh)
 * @created Sun Dec 6, 2026
 * @modified Sun Dec 6, 2026
 */

import { define } from "../pools";

export const threeTier = define({
  id: "deploy-three-tier",
  title: "Deploy a three-tier app to a cloud account",
  track: "devops",
  level: "mid",
  timeLimit: 2 * 24 * 60,
  timeLabel: "about 2 days (no stated limit)",
  summary:
    "Write infrastructure code that deploys a provided web, API and database application to a public cloud so reviewers can run it in their own account. A written part asks for monitoring and database migration strategies.",
  stack: [
    "Infrastructure as code (Terraform, Ansible or similar)",
    "A major public cloud",
    "Containers",
    "PostgreSQL",
  ],
  sections: [
    {
      heading: "Goal",
      body: "You get a small application with a web tier, an API tier and a database. Produce code that stands the whole thing up in the reviewers' own cloud account with minimal setup.",
    },
    {
      heading: "Requirements",
      items: [
        "Several container instances each for the web and API tiers.",
        "PostgreSQL running in a container.",
        "Docker images are versioned.",
        "All logs, from the operating system and from containers, are shipped to a central syslog service.",
        "The system survives the failure of an instance or a container.",
        "Web and API are reachable from the internet. Document the commands to check them.",
        "It runs on someone else's account with minimal setup.",
      ],
    },
    {
      heading: "Written part",
      items: [
        "How would you monitor this beyond the cloud provider's default tooling?",
        "How would you handle database schema migrations alongside API deployments?",
      ],
    },
  ],
  deliverables: [
    "Public repository or pull request with the infrastructure code",
    "The command to run it and the setup notes",
    "The written answers as a document",
  ],
  criteria: [
    "Functional requirements are met",
    "It reproduces on the reviewers' infrastructure",
    "Quality of the written reasoning",
  ],
  aiPolicy: "Not stated. Ask or disclose. You will be asked why each resource exists.",
  sourcePattern:
    'A devops take-home of the "make it run on our account" kind, with a written design section. Rewritten as a pattern.',
  scopeNote:
    "Reproducibility on an account you have never seen is the test. Running cloud resources also costs money: decide the smallest setup that meets each requirement and tear it down when done.",
  ambiguities: [
    {
      id: "db-container",
      question:
        "PostgreSQL must run in a container. What should happen to its data when the instance under it fails?",
      why: '"Survive instance failure" and "database in a container" pull against each other. Without durable storage, a failed host loses the data.',
      strong:
        "Puts the data on a volume that outlives the instance, states plainly that a single containerised database is still a single point of failure, and describes the managed or replicated alternative in the written part.",
    },
    {
      id: "survive",
      question:
        "What does surviving a failure mean: no downtime, or automatic recovery within minutes?",
      why: "The first needs redundancy and health-checked load balancing. The second only needs restart and replacement.",
      strong:
        "Defines a target per tier and shows the mechanism: health checks, automatic replacement, more than one zone for the stateless tiers.",
    },
    {
      id: "minimal-setup",
      question:
        "What may you assume exists in the reviewers' account: a network, a domain, credentials in the environment, a region?",
      why: "Each assumption is a place where it fails on their side.",
      strong:
        "Assumes only credentials and a region as variables. Creates everything else, hardcodes no account ids, key names or image ids, and lists prerequisites with versions.",
    },
    {
      id: "images",
      question: "Where do the versioned images live, and who builds them?",
      why: "The reviewers' account cannot pull from your private registry.",
      strong:
        "Builds and pushes as part of the run into a registry created in their account, or uses a public registry, with immutable version tags.",
    },
    {
      id: "syslog",
      question: "Is the central syslog service something you deploy, or an existing endpoint?",
      why: "The brief names the protocol, not the destination.",
      strong:
        "Deploys a small syslog receiver as part of the stack, points both host and container logging at it, and shows a command that proves a log line arrives.",
    },
    {
      id: "cost",
      question: "Is there a cost ceiling, and who pays for the run?",
      why: "Several instances, a load balancer and NAT can add up over a few days.",
      strong:
        "Chooses small instance types, documents an estimated hourly cost and gives a destroy command.",
    },
    {
      id: "secrets",
      question: "How does the database password reach the containers?",
      why: "A password in the repository or baked into an image is the most common finding.",
      strong:
        "Generates it at deploy time, stores it in the cloud's secret store or encrypted state, and injects it at runtime.",
    },
  ],
  scope: [
    {
      id: "network",
      feature: "Network, security groups and a load balancer, all parameterised",
      hours: 2,
      tier: "must",
      why: "The base everything else sits on, and where hardcoded values break reproducibility.",
    },
    {
      id: "compute",
      feature:
        "Stateless web and API tiers: several instances, health checks, automatic replacement",
      hours: 2.5,
      tier: "must",
      why: "Covers the multi-instance and failure requirements.",
    },
    {
      id: "db",
      feature: "PostgreSQL container with durable storage and injected credentials",
      hours: 1.5,
      tier: "must",
      why: "Required, and the hardest requirement to reconcile with failure tolerance.",
    },
    {
      id: "images",
      feature: "Image build, version tags and registry",
      hours: 1,
      tier: "must",
      why: "Required.",
    },
    {
      id: "logs",
      feature: "Host and container logs shipped to a syslog receiver, with proof",
      hours: 1.5,
      tier: "must",
      why: "Required and easy to half-do (containers only, or hosts only).",
    },
    {
      id: "run",
      feature: "One command up, one command down, tested from a clean checkout",
      hours: 1,
      tier: "must",
      why: "The reproducibility criterion.",
    },
    {
      id: "docs",
      feature: "Setup notes, check commands, written answers",
      hours: 2,
      tier: "must",
      why: "A third of the stated grading is the written reasoning.",
    },
    {
      id: "second-account",
      feature: "A run in a second, empty account or region",
      hours: 0.5,
      tier: "should",
      why: 'The only real proof of "runs on someone else\'s account".',
    },
    {
      id: "tls",
      feature: "TLS and a domain name",
      hours: 1,
      tier: "should",
      why: "Good practice, but needs a domain the reviewers may not have. Describe it if you skip it.",
    },
    {
      id: "k8s",
      feature: "A managed Kubernetes cluster",
      hours: 5,
      tier: "cut",
      why: "Meets the requirements at several times the cost, time and blast radius. Fine only if it is your daily tool.",
    },
    {
      id: "monitoring-impl",
      feature: "Implementing the monitoring stack",
      hours: 4,
      tier: "cut",
      why: "The brief asks for a proposal in writing.",
    },
    {
      id: "cicd",
      feature: "A full CI/CD pipeline",
      hours: 3,
      tier: "cut",
      why: "Not requested. Mention it in the migration answer.",
    },
  ],
  decisions: [
    {
      id: "runtime",
      question: "What runs the containers?",
      options: [
        {
          id: "managed-containers",
          label: "The cloud's managed container service",
          when: "You want health checks, replacement and rolling deploys without building them.",
          cost: "Provider-specific configuration, and host-level log shipping needs thought if you do not manage the hosts.",
          signals: "You use the platform for the undifferentiated parts.",
          edge: '"OS logs" implies hosts you can configure. A serverless container runtime has no host for you to ship logs from, so check that the requirement can still be met.',
        },
        {
          id: "vms-docker",
          label: "An auto-scaling group of virtual machines running Docker, configured at boot",
          when: "You want full control of hosts, which the log requirement hints at.",
          cost: "You write the bootstrap, health checks and rollout yourself.",
          signals: "Solid fundamentals. More code to keep reproducible.",
          edge: "Boot scripts that pull the latest tag make instances differ. Pin versions.",
        },
        {
          id: "kubernetes",
          label: "Kubernetes",
          when: "It is what you operate daily.",
          cost: "Cluster creation time and cost, and much more surface to explain.",
          signals:
            "Strong skill signal, or over-engineering, depending on how clean and reproducible it is.",
          edge: "Cluster add-ons and permissions are a frequent cause of failure on a fresh account.",
        },
      ],
      followUp:
        "Kill one API container by hand. What notices, how long does it take, and what do users see meanwhile?",
    },
    {
      id: "db-durability",
      question: 'How do you reconcile "database in a container" with "survive instance failure"?',
      options: [
        {
          id: "volume-single",
          label:
            "One database container with data on a network volume that outlives the instance, and automatic restart on a new instance",
          when: "You take the brief literally and keep it simple.",
          cost: "Downtime while the replacement starts. A volume is tied to one zone.",
          signals:
            "Honest engineering: meets the letter, and you state the remaining single point of failure.",
          edge: "Two database containers must never mount the same data directory at once.",
        },
        {
          id: "replica",
          label: "Primary and replica containers with failover",
          when: "You have run PostgreSQL replication before.",
          cost: "Failover tooling, split-brain risk, a day of work.",
          signals: "Impressive if it works and you can explain failure cases. A liability if not.",
          edge: "Automatic failover done wrong loses more data than a restart.",
        },
        {
          id: "ephemeral",
          label: "A container with local storage only",
          when: "Never, given the failure requirement.",
          cost: "Instance loss means data loss.",
          signals: "The requirements were not read together.",
          edge: "It works in every demo until an instance is replaced.",
        },
      ],
      followUp:
        "The instance running the database is terminated. Describe the next five minutes, and how much data is lost.",
    },
    {
      id: "portability",
      question: "How do you make it run on an account you have never seen?",
      options: [
        {
          id: "variables-lookups",
          label:
            "Variables for region and names, data lookups for images and zones, everything else created by the code",
          when: "Always.",
          cost: "Slightly more code than hardcoding.",
          signals: "The reproducibility criterion, met directly.",
          edge: "Globally unique names (storage buckets, registries) need a random suffix or they collide.",
        },
        {
          id: "bootstrap-script",
          label:
            "A wrapper script that checks tool versions and credentials, then runs the infrastructure code",
          when: "In addition to the above.",
          cost: "One more file to maintain.",
          signals: "You thought about the reviewer's first five minutes.",
          edge: "Fail early with a clear message when a prerequisite is missing.",
        },
        {
          id: "documented-manual",
          label: "Manual steps listed in the README",
          when: "Only for what cannot be automated, such as creating credentials.",
          cost: "Every manual step is a chance for the run to fail.",
          signals: 'Each one weakens "minimal setup".',
          edge: "If a step is manual, give the exact command.",
        },
      ],
      followUp:
        "Which values in your code are specific to your own account today? How did you check there are none?",
    },
    {
      id: "migrations",
      question: "Written part: how do schema migrations ship with API deployments?",
      options: [
        {
          id: "expand-contract",
          label:
            "Expand and contract: backwards-compatible schema change first, deploy code, remove the old shape later",
          when: "Rolling deployments where old and new API versions run at the same time.",
          cost: "More steps per change and discipline to finish the contract step.",
          signals: "You know that two versions of the API overlap during a rollout.",
          edge: "Renaming a column in one step breaks whichever version does not know the new name.",
        },
        {
          id: "migrate-on-start",
          label: "Each API container runs migrations at start",
          when: "Small systems with one instance.",
          cost: "Several instances starting together race to migrate.",
          signals: "Common, and reviewers will ask about the race.",
          edge: "Needs a migration lock, and a long migration blocks startup and fails health checks.",
        },
        {
          id: "separate-job",
          label: "A dedicated migration job that runs once before the rollout",
          when: "Combined with compatible changes.",
          cost: "A pipeline step and failure handling.",
          signals: "Clear ownership of when schema changes happen.",
          edge: "Decide what happens to the deploy when the job fails halfway.",
        },
      ],
      followUp:
        "You need to rename a column that the running API reads. List the deployments, in order.",
    },
  ],
  traps: [
    {
      id: "hardcoded-account",
      text: "Account ids, regions, key pair names or image ids from your own account are in the code.",
      fix: "Search the repository for them. Use variables and lookups.",
    },
    {
      id: "db-data-loss",
      text: "The database stores data on the instance's own disk.",
      fix: "Durable volume, and a written note on the remaining risk.",
    },
    {
      id: "secret-in-repo",
      text: "The database password is in the repository, in a variable default, or baked into an image.",
      fix: "Generate it at deploy time and inject it at runtime. Remember that infrastructure state files can hold secrets too.",
    },
    {
      id: "copies-not-health",
      text: "There are several copies of each tier but nothing detects and replaces a failed one.",
      fix: "Health checks on the load balancer and the orchestrator, then test by killing things.",
    },
    {
      id: "half-logs",
      text: "Only container logs or only host logs reach the syslog service.",
      fix: "Configure both and show a check command for each.",
    },
    {
      id: "left-running",
      text: "No destroy command, or resources left running after review at someone's expense.",
      fix: "Document teardown and check the account is empty afterwards.",
    },
    {
      id: "thin-writing",
      text: "The written answers are a list of tool names.",
      fix: "Say what you would measure, what alerts on it and why, and walk through one migration.",
    },
  ],
  poolTraps: ["committed-key", "works-on-my-machine", "missing-deliverable", "no-run-steps"],
  rubric: [
    {
      id: "i-clean-run",
      group: "deliverables",
      text: "From a clean checkout and an empty account, one documented command brings up a working system.",
      weight: 10,
    },
    {
      id: "i-failure",
      group: "correctness",
      text: "You killed a container and an instance in each tier and recorded what happened.",
      weight: 8,
    },
    {
      id: "i-logs",
      group: "correctness",
      text: "A documented command shows both a host log line and a container log line arriving at the syslog service.",
      weight: 6,
    },
    {
      id: "i-no-hardcode",
      group: "security",
      text: "No account-specific identifiers or credentials in the repository or its history.",
      weight: 8,
    },
    {
      id: "i-written",
      group: "readme and setup",
      text: "The written answers name concrete signals, thresholds and a step-by-step migration example.",
      weight: 8,
    },
  ],
  explain: [
    {
      id: "i-request",
      question:
        "Follow one HTTP request from the internet to the database and back, naming every resource it passes.",
      covers:
        "DNS or address, load balancer, listener, target, security groups, container, API to database path, and which of these you created.",
    },
    {
      id: "i-why-each",
      question: "Pick any resource in your code. Why does it exist, and what breaks without it?",
      covers:
        "A specific answer for whichever resource the interviewer points at. Nothing that is there only because a template had it.",
    },
    {
      id: "i-monitor",
      question:
        "It is 03:00 and the API is slow. Which of your proposed signals tells you where to look first?",
      covers:
        "Latency and error rate per tier, saturation of the database, and how logs and metrics tie together.",
    },
  ],
});
