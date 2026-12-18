import Link from 'next/link';
import styles from './WheelLink.module.css';
import { FinishStudy } from '@/components/site/FinishStudy';
import { BookingPanel } from '@/components/booking/BookingPanel';
import { PathChooser } from '@/components/booking/PathChooser';
import { BusinessBand, DetailCards, MembershipCards, SectionHead, SpecialtyGrid } from '@/components/site/sections';
import { currentUser, visibleTestCode } from '@/lib/auth';
import { panelCustomer } from '@/lib/panel';

export default async function HomePage() {
  const customer = await panelCustomer(await currentUser());

  return (
    <>
      <section className="band" id="top">
        <div className="wrap hero">
          <div className="hero__copy hero__copy--study">
            <span className="rly-label hero__kicker">Mobile detailing · Northern Virginia &amp; DMV</span>
            <h1 className="rly-display hero__title">Detailing that comes to you.</h1>
            <p className="hero__lede">
              We bring the water, power and gear to your driveway or office. Stay clean every month with a membership, or book a one-time detail.{' '}
              <Link className={styles.film} href="/wheel/v3" prefetch={false}>
                <span aria-hidden="true">▶</span> Wheel film
              </Link>
            </p>
            <PathChooser tone="dark" />
            <div className="hero__facts">
              <div className="hero__fact">
                <span className="rly-index">01</span>
                <span>Fully mobile — water &amp; power on board</span>
              </div>
              <div className="hero__fact">
                <span className="rly-index">02</span>
                <span>Open 10AM – 8PM</span>
              </div>
              <div className="hero__fact">
                <span className="rly-index">03</span>
                <span>Pay after service</span>
              </div>
            </div>
          </div>
          <FinishStudy />
        </div>
      </section>

      <section id="memberships" className="wrap section">
        <SectionHead index="01 / MEMBERSHIPS" title="Stay clean on a schedule" aside="One vehicle per membership, on a steady schedule. No contract — cancel anytime." />
        <MembershipCards />
      </section>

      <section id="details" className="wrap section">
        <SectionHead
          index="02 / ONE-TIME"
          title="Or book a single detail"
          aside="SUVs & larger vehicles +$20. Severe stains, heavy pet hair or neglected vehicles may cost more — we confirm before we start."
        />
        <DetailCards />
      </section>

      <section id="specialty" className="wrap section">
        <SectionHead index="03 / SPECIALTY" title="Protect the finish" aside="Starting prices. Final quote depends on vehicle size, condition and materials." />
        <SpecialtyGrid />
      </section>

      <section id="book" className="wrap section">
        <SectionHead index="04 / BOOK" title="Book your time" />
        <BookingPanel customer={customer} testCode={visibleTestCode()} />
      </section>

      <section id="business" className="wrap section">
        <BusinessBand />
      </section>
    </>
  );
}
