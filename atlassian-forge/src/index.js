import Resolver from '@forge/resolver';
import api, { route } from '@forge/api';

const resolver = new Resolver();

function assessIssue(issue) {
  const fields = issue.fields || {};
  const summary = (fields.summary || '').toLowerCase();
  const labels = (fields.labels || []).map((label) => String(label).toLowerCase());
  const priority = (fields.priority?.name || '').toLowerCase();
  const status = (fields.status?.name || '').toLowerCase();
  const type = (fields.issuetype?.name || '').toLowerCase();

  let score = 8;
  const evidence = [];

  if (labels.some((x) => ['production', 'prod', 'live'].includes(x)) || /production|prod deploy|live release/.test(summary)) {
    score += 35;
    evidence.push('Production or live-environment context detected (+35).');
  }
  if (labels.some((x) => ['security', 'vulnerability', 'incident'].includes(x)) || /security|vulnerability|incident|credential|secret/.test(summary)) {
    score += 25;
    evidence.push('Security-sensitive context detected (+25).');
  }
  if (/delete|remove|drop|destroy|disable/.test(summary)) {
    score += 25;
    evidence.push('Potentially destructive operation detected (+25).');
  }
  if (['highest', 'blocker', 'critical'].includes(priority)) {
    score += 15;
    evidence.push(`High-priority Jira issue: ${fields.priority.name} (+15).`);
  }
  if (/deploy|release|migration|database/.test(summary) || /deployment|change/.test(type)) {
    score += 10;
    evidence.push('Deployment or infrastructure change detected (+10).');
  }
  if (['done', 'closed', 'resolved'].includes(status)) {
    score -= 5;
    evidence.push('Issue is already in a completed state (-5).');
  }

  score = Math.max(0, Math.min(100, score));
  const decision = score >= 70 ? 'BLOCK' : score >= 35 ? 'REVIEW' : 'ALLOW';

  if (evidence.length === 0) evidence.push('No high-risk keywords or labels found in the Jira issue.');
  return { score, decision, evidence };
}

resolver.define('analyzeIssue', async ({ payload, context }) => {
  const issueKey = payload?.issueKey || context.extension?.issue?.key;
  if (!issueKey) {
    return { ok: false, message: 'Open this panel from a Jira issue to analyze its context.' };
  }

  const response = await api.asApp().requestJira(
    route`/rest/api/3/issue/${issueKey}?fields=summary,issuetype,priority,status,labels,assignee,project`
  );

  if (!response.ok) {
    return { ok: false, message: `Jira returned HTTP ${response.status}. Check app permissions and reinstall after granting access.` };
  }

  const issue = await response.json();
  const assessment = assessIssue(issue);
  return {
    ok: true,
    issue: {
      key: issue.key,
      summary: issue.fields.summary,
      project: issue.fields.project?.name || 'Unknown project',
      type: issue.fields.issuetype?.name || 'Issue',
      priority: issue.fields.priority?.name || 'Unspecified',
      status: issue.fields.status?.name || 'Unknown',
      assignee: issue.fields.assignee?.displayName || 'Unassigned',
      labels: issue.fields.labels || []
    },
    assessment,
    evaluatedAt: new Date().toISOString()
  };
});

export const handler = resolver.getDefinitions();
