/**
 * Split priced cart lines into per-store shipment groups (Run 3).
 * store_id stays internal — never send to customer clients.
 */

export type PricedLine = {
  productId: number;
  name: string;
  variantLabel: string;
  price: number;
  qty: number;
  ownerStoreId: number;
};

export type StoreGroup = {
  storeId: number;
  shipmentIndex: number;
  lines: PricedLine[];
  merchandiseSubtotal: number;
};

/** Group lines by owner_store_id; assign 1-based shipment_index in stable storeId order. */
export function splitCartByStore(lines: PricedLine[]): StoreGroup[] {
  const map = new Map<number, PricedLine[]>();
  for (const line of lines) {
    const list = map.get(line.ownerStoreId) ?? [];
    list.push(line);
    map.set(line.ownerStoreId, list);
  }
  const storeIds = [...map.keys()].sort((a, b) => a - b);
  return storeIds.map((storeId, i) => {
    const groupLines = map.get(storeId)!;
    const merchandiseSubtotal = groupLines.reduce(
      (s, l) => s + l.price * l.qty,
      0,
    );
    return {
      storeId,
      shipmentIndex: i + 1,
      lines: groupLines,
      merchandiseSubtotal,
    };
  });
}
