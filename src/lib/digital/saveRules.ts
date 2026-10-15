export function digitalSaveNamed(jobName: string, customer: string): boolean {
  return Boolean(jobName.trim() || customer.trim());
}
