import PortalBars from '@/components/PortalBars';
import PortalRail from '@/components/portal/PortalRail';
import styles from '@/components/portal/portal.module.css';

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className={styles.shell}>
      <PortalBars area="admin" />
      <PortalRail area="admin" />
      <div className={styles.main}>{children}</div>
    </div>
  );
}
