import PlansClient from './PlansClient';
import { getPlanForUser } from '@/lib/billing';
import { getAuthenticatedUser } from '@/lib/auth';

export const dynamic = 'force-dynamic';

export default async function PlansPage() {
  const user = await getAuthenticatedUser();
  let currentPlan: 'free' | 'pro' = 'free';
  let billingError = false;

  if (user) {
    try {
      currentPlan = await getPlanForUser(user.id);
    } catch (error) {
      console.error('Unable to load current plan:', error);
      billingError = true;
    }
  }

  return (
    <PlansClient
      email={user?.email ?? null}
      currentPlan={currentPlan}
      billingError={billingError}
    />
  );
}
