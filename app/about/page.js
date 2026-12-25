import Page from '../../components/Page';
import {owner} from '../../lib/contact';
import {ABOUT} from '../../lib/about';
export const metadata={title:'About PSL Fan Zone',description:'PSL Fan Zone is an unofficial fan website for Pakistan Super League cricket: PSL 12 mock auction, news, teams and players.',alternates:{canonical:'/about'}};
export default function About(){return <Page title="About us">
  <h2>What is PSL Fan Zone?</h2>
  <p>{ABOUT}</p>
  <p>You may also see the name written as PSL Fanzone or PSLFanZone. The address is pslfanzone.online.</p>
  <p>It is run by {owner}.</p>
  <h2>What you can do here</h2>
  <ul>
    <li>Play the <a href="/auction-room">PSL 12 mock auction</a>: pick a team, keep players and bid against seven computer teams.</li>
    <li>Browse <a href="/teams">the eight teams</a> and <a href="/players">the players</a>.</li>
    <li>Follow <a href="/retention-tracker">direct signings by team</a>.</li>
  </ul>
  <h2>Unofficial</h2>
  <p>This is a fan project and simulation. It is not connected to the Pakistan Cricket Board, the Pakistan Super League or any franchise. See the <a href="/disclaimer">disclaimer</a>.</p>
  <p>Found a mistake? <a href="/contact">Tell us</a>.</p>
</Page>}
