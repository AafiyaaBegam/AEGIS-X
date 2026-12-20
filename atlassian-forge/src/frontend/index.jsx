import React, { useEffect, useState } from 'react';
import ForgeReconciler, {
  Badge,
  Box,
  Button,
  Heading,
  Inline,
  Lozenge,
  SectionMessage,
  Spinner,
  Stack,
  Text
} from '@forge/react';
import { invoke, view } from '@forge/bridge';

const App = () => {
  const [result, setResult] = useState(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);

  const analyze = async () => {
    setLoading(true);
    setError('');
    try {
      const context = await view.getContext();
      const data = await invoke('analyzeIssue', {
        issueKey: context.extension?.issue?.key
      });
      if (!data?.ok) {
        setError(data?.message || 'Unable to evaluate this Jira issue.');
        setResult(null);
      } else {
        setResult(data);
      }
    } catch (e) {
      setError(e?.message || 'Could not connect to the AEGIS-X resolver.');
      setResult(null);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { analyze(); }, []);

  const decisionAppearance = result?.assessment?.decision === 'BLOCK'
    ? 'removed'
    : result?.assessment?.decision === 'REVIEW' ? 'inprogress' : 'success';

  return (
    <Stack space="space.200">
      <Box padding="space.200" background="color.background.neutral" borderRadius="medium">
        <Stack space="space.100">
          <Inline alignBlock="center" spread="space-between">
            <Heading size="large">AEGIS-X Risk Guard</Heading>
            <Badge appearance="discovery">JIRA CONTEXT</Badge>
          </Inline>
          <Text color="color.text.subtle">Evidence-led risk assessment for engineering work.</Text>
        </Stack>
      </Box>

      {loading && <Inline alignBlock="center" space="space.100"><Spinner size="small" /><Text>Reading Jira issue and evaluating risk…</Text></Inline>}

      {error && <SectionMessage appearance="warning" title="Assessment unavailable"><Text>{error}</Text></SectionMessage>}

      {result && (
        <Stack space="space.200">
          <Stack space="space.050">
            <Inline alignBlock="center" space="space.100">
              <Heading size="medium">{result.issue.key}</Heading>
              <Lozenge appearance={decisionAppearance}>{result.assessment.decision}</Lozenge>
            </Inline>
            <Text weight="semibold">{result.issue.summary}</Text>
            <Text color="color.text.subtle">{result.issue.project} · {result.issue.type} · {result.issue.status}</Text>
          </Stack>

          <Box padding="space.200" background="color.background.neutral" borderRadius="medium">
            <Stack space="space.100">
              <Inline alignBlock="center" spread="space-between">
                <Text weight="semibold">Risk score</Text>
                <Heading size="xxlarge">{result.assessment.score}<Text color="color.text.subtle"> / 100</Text></Heading>
              </Inline>
              <Text color="color.text.subtle">Priority: {result.issue.priority} · Assignee: {result.issue.assignee}</Text>
            </Stack>
          </Box>

          <Stack space="space.100">
            <Heading size="small">Decision evidence</Heading>
            {result.assessment.evidence.map((item, index) => (
              <Text key={index}>• {item}</Text>
            ))}
          </Stack>

          <SectionMessage appearance={result.assessment.decision === 'BLOCK' ? 'error' : result.assessment.decision === 'REVIEW' ? 'warning' : 'success'}>
            <Text weight="semibold">
              {result.assessment.decision === 'BLOCK'
                ? 'Stop and escalate: this issue matches a high-risk pattern.'
                : result.assessment.decision === 'REVIEW'
                  ? 'Human review recommended before proceeding.'
                  : 'No elevated risk pattern detected by the current rules.'}
            </Text>
          </SectionMessage>
          <Text color="color.text.subtle">Advisory assessment only. AEGIS-X does not execute or block Jira deployments.</Text>
          <Button appearance="primary" onClick={analyze} isDisabled={loading}>Re-evaluate issue</Button>
        </Stack>
      )}
    </Stack>
  );
};

ForgeReconciler.render(<App />);
