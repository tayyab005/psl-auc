import {teams} from '../lib/data';
export default function s(){const b=process.env.NEXT_PUBLIC_SITE_URL||'http://localhost:3000';return['','/teams','/players','/retention-tracker','/auction-room',...teams.map(t=>'/team/'+t.slug)].map(u=>({url:b+u}))}
