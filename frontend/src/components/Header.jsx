
import Link from "next/link"
import darkLogo from "../assets/logos/zeydem-logo.png"

function Header() {
    return (
        <header className="site-header">
            <div className="navbar">
                <Link href="/" className="brand" aria-label="Zeydem Ana Sayfa">
                    <img alt="Zeydem" src={darkLogo.src} />
                </Link>


                <nav className="nav" aria-label="Ana gezinme">
                    {/* Another page: Link. A section of this page: a plain anchor. */}
                    <Link href="/urunler">Zeytinyağı</Link>
                    <a href="#features">Hakkımızda</a>
                    <Link href="/urunler" className="btn nav-btn">Satın al</Link>
                </nav>
            </div>
        </header>
    )
}

export default Header
