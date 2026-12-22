import Page from '../../components/Page';
import {email} from '../../lib/contact';
export const metadata={title:'Disclaimer | PSL Fan Zone',description:'PSL Fan Zone is an unofficial fan project, not affiliated with the PCB or the PSL.',alternates:{canonical:'/disclaimer'}};
export default function Disclaimer(){return <Page title="Disclaimer">
  <p>PSL Fan Zone is an unofficial, fan-made community project and simulation tool. It is not affiliated with, endorsed by, or connected to the Pakistan Cricket Board (PCB), the Pakistan Super League (PSL), or any PSL franchises.</p>
  <p>All player names, team names and related references belong to their respective owners and are used solely for information and entertainment.</p>
  <p>Team crests and trophy pictures on this site are our own designs, not official logos or replicas. The people in the 3D auction room are generic characters, not real team owners or staff.</p>
  <p>Rights holder with a concern? Email <a href={`mailto:${email}`}>{email}</a>.</p>
</Page>}
