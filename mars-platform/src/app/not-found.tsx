import Link from "next/link";
export default function NotFound() {
  return <main className="page"><div className="empty"><h1>الصفحة دي مش موجودة</h1><Link className="btn primary" href="/">الرئيسية</Link></div></main>;
}
