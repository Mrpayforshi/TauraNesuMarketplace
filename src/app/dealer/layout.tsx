import PortalRail from '@/components/portal/PortalRail';
import styles from '@/components/portal/portal.module.css';

// Phone bars for dealers come from MobileShell; this adds the desktop side rail.
export default function DealerLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className={styles.shell}>
      <PortalRail area="dealer" />
      <div className={`${styles.main} ${styles.dealerMain}`}>{children}</div>
    </div>
  );
}
