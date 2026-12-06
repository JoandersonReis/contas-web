export const money = (cents: number) =>
  (cents / 100).toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
export const today = () => new Date().toLocaleDateString("en-CA");

export function itemLabel(name: string, quantity = 1): string {
  return quantity > 1
    ? `${quantity.toLocaleString("pt-BR", { maximumFractionDigits: 6 })} x ${name}`
    : name;
}
