export default function Offline() {
  return <main style={{ fontFamily: "system-ui", padding: "12vh 24px", textAlign: "center", background: "#f8f9fc", minHeight: "100vh", color: "#202338" }}>
    <h1>You’re offline</h1>
    <p style={{ margin: "16px 0" }}>Reconnect to open DropStream again.</p>
    <Link href="/" style={{ color: "#5855d6" }}>Try again</Link>
  </main>;
}
import Link from "next/link";

