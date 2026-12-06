export type User = { id: string; name: string; email: string };
export type EntryItem = {
  name: string;
  amountCents: number;
  quantity?: number;
};
export type Entry = {
  id: string;
  description: string;
  amountCents: number;
  date: string;
  items?: EntryItem[];
};
export type Folder = {
  id: string;
  name: string;
  budgetCents: number;
  date: string;
  spentCents: number;
  entries: Entry[];
};
