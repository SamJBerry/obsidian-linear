const HEX_COLOR = /^#[0-9a-f]{3,8}$/i;

// Linear returns each workflow state's colour as a hex string. Only pass it to
// CSS if it really is one, so API data never lands in a style unchecked.
export function toCssColor(color: string): string | null {
  return HEX_COLOR.test(color) ? color : null;
}

export function truncateTitle(title: string, maxLength: number): string {
  if (title.length <= maxLength) {
    return title;
  }
  return title.substring(0, maxLength - 1) + '…';
}
