// Intl.NumberFormat is built into the browser&Node: it knows Turkish number formats.
const priceFormat = new Intl.NumberFormat("tr-TR", {
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

const amountFormat = new Intl.NumberFormat("tr-TR", {
  maximumFractionDigits: 2,
});

// The zone is fixed because the server that draws the page is not in Turkey.
const dateTimeFormat = new Intl.DateTimeFormat("tr-TR", {
  timeZone: "Europe/Istanbul",
  day: "numeric",
  month: "short",
  year: "numeric",
  hour: "2-digit",
  minute: "2-digit",
});

// The price comes as a string. Number() is used only to display, never to calculate.
export function formatPrice(price: string): string {
  return `${priceFormat.format(Number(price))} TL`;
}

export function formatAmount(amount: number, unit: string): string {
  return `${amountFormat.format(amount)} ${unit}`;
}

export function formatDateTime(iso: string): string {
  return dateTimeFormat.format(new Date(iso));
}

export function formatPhone(phone: string): string {
  return phone.replace(/^(\d{4})(\d{3})(\d{2})(\d{2})$/, "$1 $2 $3 $4");
}
