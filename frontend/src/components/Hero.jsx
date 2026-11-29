import Link from "next/link"
import hero from "../assets/hero-images/hero.png"

function Hero() {
    return (
        <section className="hero" id="zeytinyagi">
            <div className="container hero-grid">
                {/* Sol sütun: metin */}
                <div>
                    <h1>
                        Doğal Zeytinyağı ve Badem. <br /> Doğrudan Çiftliğimizden.
                    </h1>
                    <p className="lead">
                        Soğuk sıkım natürel sızma zeytinyağı ve çiğ badem. Manisa’daki aile
                        çiftliğimizden taptaze ve doğal haliyle kapınızda.
                    </p>


                    <div className="hero-actions">
                        <Link href="/urunler" className="btn">Hemen al</Link>
                        <Link href="/zeytinyagi" className="btn outline">Daha fazla bilgi</Link>
                    </div>
                </div>


                {/* Sağ sütun: görsel yerleşimi */}
                <div>
                    <div className="img-large">
                        <img alt="hero" src={hero.src} />
                    </div>
                </div>
            </div>
        </section>
    )
}

export default Hero
