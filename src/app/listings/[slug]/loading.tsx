import Navbar from '@/components/Navbar';
import { TrickDotsScreen } from '@/components/TrickDots';

/** Shown instantly when a car card is tapped. */
export default function ListingLoading() {
  return (
    <>
      <Navbar />
      <main aria-busy="true">
        <TrickDotsScreen label="Loading car details" />
      </main>
    </>
  );
}
