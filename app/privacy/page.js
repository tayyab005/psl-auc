import Page from '../../components/Page';
import {email} from '../../lib/contact';
export const metadata={title:'Privacy Policy | PSL Fan Zone',description:'What PSL Fan Zone stores, what it does not collect and how to contact us.',alternates:{canonical:'/privacy'}};
export default function Privacy(){return <Page title="Privacy policy" updated="24 December 2026">
  <p>You do not need an account to use PSL Fan Zone, and we do not ask for your name or other personal details.</p>
  <h2>Saved on your device</h2>
  <p>Your browser stores your auction, playing XI, planner budgets and settings such as sound and 3D, so you can continue later. This stays on your device and is not sent to us. It also keeps copies of pages and game files so the site can open without internet. Clearing your browser data removes it all.</p>
  <h2>Multiplayer rooms</h2>
  <p>To play with others, the name you type, your team, your bids and your chat messages are sent to our server and shown to everyone in your room. A random code saved on your device lets you return to your seat. A waiting room is deleted within a day or two, a started one within four hours, and a finished one after an hour, chat included. Your results are saved on your own device. Do not put personal details in your name or messages.</p>
  <h2>Services that receive technical data</h2>
  <ul><li><b>Hosting (Cloudflare):</b> like any web host, it processes your IP address, browser type and the pages requested to deliver and protect the site.</li><li><b>Google Fonts:</b> your browser loads fonts from Google, which receives your IP address.</li></ul>
  <h2>Analytics and advertising</h2>
  <p>We may use Google Analytics to count visits and see which pages and features are used, and which error messages appear when something breaks. It loads only if you press Accept in the banner, and Google then sets cookies and receives technical data such as your IP address. To withdraw consent, clear this site's data in your browser.</p>
  <p>We do not currently show ads. If we add them, we will update this page first.</p>
  <h2>If you email us</h2>
  <p>We use your address and message only to reply.</p>
  <h2>Children</h2>
  <p>The site is for general audiences and does not knowingly collect personal details from children.</p>
  <h2>Questions</h2>
  <p>Email <a href={`mailto:${email}`}>{email}</a>. We will post any changes to this policy here.</p>
</Page>}
