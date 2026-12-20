# AEGIS-X Risk Guard for Jira

A Forge Jira issue panel that reads live issue context and produces an explainable, rule-based risk assessment for engineering work.

## What works in this MVP

- Jira issue panel using Atlassian Forge.
- Reads the current issue through the Jira REST API as the app.
- Evaluates production, security, destructive-operation, priority, and deployment signals.
- Returns an ALLOW / REVIEW / BLOCK advisory with a numeric score and evidence.
- Re-evaluation is available from the panel.
- Read-only: it does not modify Jira issues or execute deployments.

## Requirements

- Node.js supported by the current Forge CLI.
- Atlassian account with a Jira Cloud site.
- Forge CLI installed and authenticated.

## Setup

From this directory:

```powershell
npm install
npx @forge/cli login
npx @forge/cli register
```

The register command creates the Forge app ID and updates the manifest. Then:

```powershell
npx @forge/cli lint
npx @forge/cli deploy
npx @forge/cli install
```

Choose your Jira Cloud site and grant the requested `read:jira-work` permission. If the CLI asks for an environment, use `development`.

After installation, open a Jira issue and open the **AEGIS-X Risk Guard** issue panel.

## Risk rules

| Signal | Score |
|---|---:|
| Production / live context | +35 |
| Security-sensitive context | +25 |
| Destructive operation | +25 |
| Highest / blocker / critical priority | +15 |
| Deployment / infrastructure change | +10 |
| Completed issue status | -5 |

Scores are clamped to 0–100: below 35 = ALLOW, 35–69 = REVIEW, 70+ = BLOCK.

## Limitations

This is an advisory prototype, not an enforcement control. Rules are transparent and deterministic; they are not an AI model. It does not connect to the AEGIS-X external backend yet. A production release should add configurable policies, audit persistence, authorization review, and deployment-system integrations.
