import Page from '../../components/Page';
import {owner,email} from '../../lib/contact';
export const metadata={title:'Contact PSL Fan Zone',description:'Contact PSL Fan Zone to send a correction, report a problem with the mock auction, or share feedback and ideas.',alternates:{canonical:'/contact'}};
export default function Contact(){return <Page title="Contact us">
  <p>Questions, corrections or ideas are welcome.</p>
  <p className="doc-mail"><a href={`mailto:${email}`}>{email}</a></p>
  <p>Run by {owner}.</p>
  <h2>Helpful things to include</h2>
  <ul><li><b>Wrong player or price:</b> the player name, the page and a source.</li><li><b>Something broken:</b> your phone or computer, your browser and what happened.</li><li><b>Rights holders:</b> the page address and the material you want us to look at.</li></ul>
</Page>}
