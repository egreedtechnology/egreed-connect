export function canPurchasePlan(plan: { is_active: boolean; is_demo: boolean }): boolean {
  return plan.is_active && !plan.is_demo;
}