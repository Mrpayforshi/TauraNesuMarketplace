'use client';

import { useRouter } from 'next/navigation';
import { useEffect, useTransition, type FormEvent, type FormHTMLAttributes } from 'react';

/**
 * A GET form that navigates inside the app instead of reloading the page.
 *
 * It still renders a normal <form action method="GET">, so it keeps working
 * (as a plain full-page submit) if JavaScript hasn't loaded yet. Once JS is
 * running, submit is intercepted, empty fields are dropped from the URL, and
 * the route changes with router.push so the shell stays put.
 */
export default function SoftForm({
  action,
  children,
  onSubmit,
  ...rest
}: Omit<FormHTMLAttributes<HTMLFormElement>, 'action' | 'method'> & { action: string }) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();

  // When the transition settles, tell the shell the navigation is over.
  useEffect(() => {
    if (!pending) window.dispatchEvent(new Event('tn:nav-end'));
  }, [pending]);

  function handleSubmit(e: FormEvent<HTMLFormElement>) {
    onSubmit?.(e);
    if (e.defaultPrevented) return;
    e.preventDefault();

    const params = new URLSearchParams();
    new FormData(e.currentTarget).forEach((value, key) => {
      if (typeof value === 'string' && value.trim() !== '') params.append(key, value.trim());
    });
    const qs = params.toString();
    const target = qs ? `${action}?${qs}` : action;

    const here = window.location.pathname + window.location.search;
    if (target === here) {
      // Same results requested again: just refresh the data, nothing to animate.
      router.refresh();
      return;
    }

    window.dispatchEvent(new Event('tn:nav-start'));
    startTransition(() => {
      router.push(target);
    });
  }

  return (
    <form action={action} method="GET" onSubmit={handleSubmit} {...rest}>
      {children}
    </form>
  );
}
