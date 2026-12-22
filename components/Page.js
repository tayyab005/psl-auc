export default function Page({title,updated,children}){
  return <article className="doc"><h1>{title}</h1>{updated&&<p className="doc-date">Last updated: {updated}</p>}{children}</article>;
}
