import { cafe, priceSnapshot } from '@/lib/menu'
import styles from './visit-notes.module.css'

// Render the same useful answers to people, crawlers and assistive technology.
// This is a local café, not a source of live stock, coupons or opening hours.
export function VisitNotes() {
  return (
    <aside id="cafe-guide" className={styles.guide} aria-labelledby="cafe-guide-title">
      <div className={styles.intro}>
        <p className={styles.kicker}>Coffeio · JNV Colony</p>
        <h2 id="cafe-guide-title">Before you visit</h2>
      </div>
      <dl className={styles.notes}>
        <div>
          <dt>Where is Coffeio in Bikaner?</dt>
          <dd>Find the café at {cafe.address}. <a href={cafe.directions}>Open directions</a> or call <a href={cafe.tel}>{cafe.phone}</a>.</dd>
        </div>
        <div>
          <dt>What’s on the menu?</dt>
          <dd>Try a Flat White for hot coffee or a Mango Matcha Latte for a cold drink. For something to eat, there’s the Spicy Paneer Burger or a slice of Biscoff Cheesecake. <a href="#menu">See the menu</a>.</dd>
        </div>
        <div>
          <dt>Can I order for delivery?</dt>
          <dd>Order through the <a href={cafe.order}>Coffeio app</a>, <a href={cafe.menu}>Swiggy</a> or <a href={cafe.zomato}>Zomato</a>. Enter your delivery address to check availability.</dd>
        </div>
        <div>
          <dt>Are these the café’s dine-in prices?</dt>
          <dd>No. The prices shown come from Coffeio’s Swiggy delivery listing, checked on <time dateTime={priceSnapshot.date}>{priceSnapshot.label}</time>. Dine-in prices can differ; delivery fees and eligible offers are shown at checkout.</dd>
        </div>
      </dl>
    </aside>
  )
}
