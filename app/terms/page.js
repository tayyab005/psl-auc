import Page from '../../components/Page';
import {email} from '../../lib/contact';
export const metadata={title:'Terms of Use | PSL Fan Zone',description:'The terms for using PSL Fan Zone, a free and unofficial fan-made PSL mock auction and information site.',alternates:{canonical:'/terms'}};
export default function Terms(){return <Page title="Terms of use" updated="22 December 2026">
  <p>By using PSL Fan Zone you agree to these terms. If you do not agree, please do not use the site.</p>
  <h2>For entertainment</h2>
  <p>The mock auction is a game. Bids, purses, ratings and results are not real and involve no money, betting or prizes.</p>
  <h2>Information</h2>
  <p>Player, price and team information may be incomplete or out of date. Check official sources before relying on it.</p>
  <h2>Fair use of the site</h2>
  <ul><li>Do not try to break, overload or gain unauthorised access to the site.</li><li>Do not copy large parts of the site or present it as your own or as official.</li></ul>
  <h2>Ownership</h2>
  <p>Team names, player names and related marks belong to their respective owners.</p>
  <h2>No warranty</h2>
  <p>The site is provided as it is. As far as the law allows, we are not liable for loss arising from its use.</p>
  <h2>Changes and contact</h2>
  <p>We may update these terms on this page. Questions: <a href={`mailto:${email}`}>{email}</a>.</p>
</Page>}
