import Navbar from '@/components/Navbar';
import { TrickDotsScreen } from '@/components/TrickDots';

/** Shown instantly while the Browse page loads. */
export default function ListingsLoading() {
  return (
    <>
      <Navbar />
      <main aria-busy="true">
        <TrickDotsScreen label="Loading cars" />
      </main>
    </>
  );
}
