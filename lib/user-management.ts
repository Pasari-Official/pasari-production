export type ManagedUser = {
  id: string;
  name: string;
  email: string;
  role: string;
  branch: string;
  status: string;
  last: string;
};

export const normalizeEmail = (email: string): string => email.trim().toLocaleLowerCase("en-US");
export const isValidWorkEmail = (email: string): boolean => /^\S+@\S+\.\S+$/.test(normalizeEmail(email));
export const hasDuplicateEmail = (users: ManagedUser[], email: string, exceptId?: string): boolean => {
  const normalized = normalizeEmail(email);
  return users.some(user => user.id !== exceptId && normalizeEmail(user.email) === normalized);
};
export const hasDuplicateRoleName = (roles: { name: string }[], name: string): boolean => {
  const normalized = name.trim().toLocaleLowerCase("id-ID");
  return roles.some(role => role.name.trim().toLocaleLowerCase("id-ID") === normalized);
};
export const nextUserId = (users: Pick<ManagedUser, "id">[]): string => {
  const next = users.reduce((max, user) => Math.max(max, Number(user.id.match(/(\d+)$/)?.[1] || 0)), 0) + 1;
  return `USR-${String(next).padStart(3, "0")}`;
};
export const isLastActiveSuperAdmin = (users: ManagedUser[], userId: string): boolean => {
  const target = users.find(user => user.id === userId);
  return Boolean(target && target.role === "Super Admin" && target.status === "Aktif" && users.filter(user => user.role === "Super Admin" && user.status === "Aktif").length <= 1);
};
