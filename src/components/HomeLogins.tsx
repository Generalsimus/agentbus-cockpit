import React, { useState } from 'react';
import { homeLoginOf, homeLoginState, matchesHomeLogin } from '../data/agentHome';
import { reasonWords } from '../data/machines';
import type { RunnerHomeLogin, RunnerInfo, SavedAgent } from '../types';
import { harnessName } from '../words';
import { CopyButton } from './Icons';
import { InfoPart } from './InfoPanel';
import { Notice } from './Notice';

type Props =
  | { agent: SavedAgent; machines?: RunnerInfo[] | null; unconfirmed?: boolean }
  | { machine: RunnerInfo; agents?: SavedAgent[]; unconfirmed?: boolean };

// Whether an agent's own tool is logged in, in the agent's home: on an agent's
// page a line for each machine, on a machine's page a line for each agent. An
// agent can run on a machine that has not probed its home yet. In the other
// direction only the machine's report says which homes are there; one of a tool
// its agent no longer uses is left out.
export const HomeLogins: React.FC<Props> = (props) => {
  const byMachine = 'agent' in props;
  const title = byMachine ? 'Logins' : 'Agent homes';
  const machines = byMachine ? props.machines : undefined;
  const homes = byMachine
    ? []
    : (props.machine.logins ?? []).flatMap((l) => {
        const agent = props.agents?.find((a) => a.id === l.agent);
        return !agent || matchesHomeLogin(agent, l) ? [{ l, name: agent?.name?.trim() }] : [];
      });
  if (!byMachine && !homes.length) return null;
  return (
    <InfoPart title={title}>
      {byMachine && !machines?.length ? (
        <span className="dim">Login not known{machines && ' · no machines reported'}</span>
      ) : (
        <table className="grid home-logins" aria-label={title}>
          <tbody>
            {byMachine ? machines?.map((r) => (
              <tr key={r.id}>
                <td title={r.id}>{r.name || r.id}{!r.online && <span className="dim"> · offline</span>}</td>
                <Login machine={r} agentName={props.agent.name?.trim()} report={homeLoginOf(r, props.agent)} unconfirmed={props.unconfirmed} />
              </tr>
            )) : homes.map(({ l, name }) => (
              <tr key={`${l.agent}:${l.harness}`}>
                {/* One that is not listed: its tool is known from the report alone. */}
                <td title={l.agent}>{name || <><code>{l.agent}</code> <span className="dim">{harnessName(l.harness)}</span></>}</td>
                <Login machine={props.machine} agentName={name} report={l} unconfirmed={props.unconfirmed} />
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </InfoPart>
  );
};

// Yes or no only where the machine said so. unconfirmed: the machines could not
// be read again, so what they last said may be old.
const loginWords = (report: RunnerHomeLogin | undefined, unconfirmed?: boolean): string => {
  if (unconfirmed) return 'Login not known';
  if (!report || report.reason === 'not_reported') return 'Login not reported yet';
  const login = homeLoginState(report);
  if (login !== 'unknown') return `Logged in: ${login}`;
  return ['Login not known', reasonWords(report.reason)].filter(Boolean).join(': ');
};

const Login: React.FC<{ machine: RunnerInfo; agentName?: string; report?: RunnerHomeLogin; unconfirmed?: boolean }> = ({ machine, agentName, report, unconfirmed }) => {
  const login = unconfirmed ? 'unknown' : homeLoginState(report);
  // A login that ran out can still read yes: the tool finds out only as it calls
  // its model, and the turn's error sends the person here. So yes has it too.
  const line = login !== 'unknown' && report?.line?.trim() ? report.line : undefined;
  return (
    <td>
      <span className={login === 'yes' ? 'ok' : login === 'no' ? 'bad' : 'dim'}>{loginWords(report, unconfirmed)}</span>
      {line && <CopyLine key={line} line={line} label={`Copy login command for ${agentName || report!.agent} (${harnessName(report!.harness)}) on ${machine.name || machine.id}`} />}
    </td>
  );
};

// Copies the command, which is shown only when that fails.
const CopyLine: React.FC<{ line: string; label: string }> = ({ line, label }) => {
  const [failed, setFailed] = useState(false);
  return (
    <>
      {' '}
      <CopyButton text={line} label={label} copiedLabel="Copied" onCopy={(ok) => setFailed(!ok)} />
      {failed && (
        <>
          <Notice kind="error" role="alert">Could not copy. Select the command and copy it.</Notice>
          <code className="home-line">{line}</code>
        </>
      )}
    </>
  );
};
